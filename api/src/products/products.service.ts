import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  InventoryMovementType,
  Prisma,
} from '../generated/prisma/client.js';
import { syncProductStock } from '../common/utils/stock.js';
import { slugify } from '../common/utils/slugify.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  CreateProductDto,
  ProductImageDto,
  ProductVariantDto,
} from './dto/create-product.dto.js';
import { ProductSort, QueryProductsDto } from './dto/query-products.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { CreateVariantDto, UpdateVariantDto } from './dto/variant.dto.js';

const PUBLIC_PRODUCT_INCLUDE = {
  category: {
    select: { id: true, name: true, slug: true },
  },
  variants: {
    where: { isActive: true },
    orderBy: [{ color: 'asc' }, { size: 'asc' }],
  },
  images: { orderBy: { position: 'asc' } },
} satisfies Prisma.ProductInclude;

const ADMIN_PRODUCT_INCLUDE = {
  category: {
    select: { id: true, name: true, slug: true },
  },
  variants: {
    orderBy: [{ color: 'asc' }, { size: 'asc' }],
  },
  images: { orderBy: { position: 'asc' } },
} satisfies Prisma.ProductInclude;

function toPublicProduct<T extends { cost: unknown }>(product: T): Omit<T, 'cost'> {
  const { cost: _cost, ...rest } = product;
  return rest;
}

function skuToken(value: string): string {
  const normalized = value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]/g, '')
    .toUpperCase();
  return normalized.slice(0, 4) || 'X';
}

function normalizeImages(
  images: ProductImageDto[] | undefined,
  imageUrl: string | undefined,
  productName: string,
) {
  const source =
    images && images.length > 0
      ? images
      : imageUrl?.trim()
        ? [{ url: imageUrl.trim(), alt: productName }]
        : [];

  return source.map((image, index) => ({
    url: image.url.trim(),
    alt: image.alt?.trim() || productName,
    position: image.position ?? index,
  }));
}

function assertUniqueVariantPairs(variants: ProductVariantDto[]): void {
  const seen = new Set<string>();
  for (const variant of variants) {
    const key = `${variant.size.trim().toLowerCase()}|${variant.color.trim().toLowerCase()}`;
    if (seen.has(key)) {
      throw new BadRequestException(
        `No se puede repetir la combinación talla/color ${variant.size.trim()} / ${variant.color.trim()}`,
      );
    }
    seen.add(key);
  }
}

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateProductDto, userId: string) {
    await this.assertCategory(dto.categoryId);
    assertUniqueVariantPairs(dto.variants);

    const baseSku = dto.sku.trim().toUpperCase();
    const name = dto.name.trim();
    const slug = await this.buildUniqueSlug(name);
    const totalStock = dto.variants.reduce((sum, v) => sum + (v.stock ?? 0), 0);
    const totalMinStock = dto.variants.reduce(
      (sum, v) => sum + (v.minStock ?? 0),
      0,
    );
    const images = normalizeImages(dto.images, dto.imageUrl, name);
    const cost = dto.cost ?? 0;

    return this.prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          sku: baseSku,
          barcode: dto.barcode?.trim() || null,
          name,
          slug,
          description: dto.description?.trim() || null,
          price: dto.price,
          compareAtPrice: dto.compareAtPrice ?? null,
          cost,
          taxRate: dto.taxRate ?? 18,
          stock: totalStock,
          minStock: dto.minStock ?? totalMinStock,
          unit: dto.unit ?? 'UNIT',
          imageUrl: dto.imageUrl?.trim() || images[0]?.url || null,
          featured: dto.featured ?? false,
          isActive: dto.isActive ?? true,
          categoryId: dto.categoryId,
        },
      });

      if (images.length > 0) {
        await tx.productImage.createMany({
          data: images.map((image) => ({ productId: product.id, ...image })),
        });
      }

      for (const variant of dto.variants) {
        const size = variant.size.trim();
        const color = variant.color.trim();
        const variantSku = await this.resolveVariantSku(
          tx,
          variant.sku,
          baseSku,
          color,
          size,
        );

        const createdVariant = await tx.productVariant.create({
          data: {
            productId: product.id,
            size,
            color,
            colorHex: variant.colorHex?.trim() || null,
            sku: variantSku,
            stock: variant.stock ?? 0,
            minStock: variant.minStock ?? 0,
            isActive: true,
          },
        });

        if ((variant.stock ?? 0) > 0) {
          await tx.inventoryMovement.create({
            data: {
              productId: product.id,
              variantId: createdVariant.id,
              userId,
              type: InventoryMovementType.ADJUSTMENT,
              quantity: variant.stock ?? 0,
              stockBefore: 0,
              stockAfter: variant.stock ?? 0,
              unitCost: cost,
              reference: 'INITIAL_STOCK',
              note: 'Carga inicial de stock al crear el producto',
            },
          });
        }
      }

      return tx.product.findUniqueOrThrow({
        where: { id: product.id },
        include: ADMIN_PRODUCT_INCLUDE,
      });
    });
  }

  async findAll(query: QueryProductsDto, includeInactive = false) {
    const where: Prisma.ProductWhereInput = {};

    if (!includeInactive) {
      where.isActive = true;
    }

    if (query.search?.trim()) {
      const search = query.search.trim();
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } },
        { barcode: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        {
          variants: {
            some: { sku: { contains: search, mode: 'insensitive' } },
          },
        },
      ];
    }

    if (query.categoryId) {
      where.categoryId = query.categoryId;
    }
    if (query.categorySlug) {
      where.category = { slug: query.categorySlug };
    }
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      where.price = {
        ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
        ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
      };
    }
    if (query.featured !== undefined) {
      where.featured = query.featured;
    }

    const variantFilter: Prisma.ProductVariantWhereInput = { isActive: true };
    let hasVariantFilter = false;

    if (query.size?.trim()) {
      variantFilter.size = { equals: query.size.trim(), mode: 'insensitive' };
      hasVariantFilter = true;
    }
    if (query.color?.trim()) {
      variantFilter.color = { equals: query.color.trim(), mode: 'insensitive' };
      hasVariantFilter = true;
    }
    if (query.inStock || hasVariantFilter) {
      variantFilter.stock = { gt: 0 };
      hasVariantFilter = true;
    }
    if (hasVariantFilter) {
      where.variants = { some: variantFilter };
    }

    const include = includeInactive
      ? ADMIN_PRODUCT_INCLUDE
      : PUBLIC_PRODUCT_INCLUDE;

    const [items, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        include,
        orderBy: this.buildOrderBy(query.sort),
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      items: includeInactive ? items : items.map((item) => toPublicProduct(item)),
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async findOne(idOrSlug: string, includeInactive = false) {
    const product = await this.prisma.product.findFirst({
      where: {
        OR: [{ id: idOrSlug }, { slug: idOrSlug }],
        ...(includeInactive ? {} : { isActive: true }),
      },
      include: PUBLIC_PRODUCT_INCLUDE,
    });

    if (!product) {
      throw new NotFoundException('Producto no encontrado');
    }

    const related = await this.prisma.product.findMany({
      where: {
        categoryId: product.categoryId,
        isActive: true,
        id: { not: product.id },
      },
      include: PUBLIC_PRODUCT_INCLUDE,
      orderBy: [{ featured: 'desc' }, { createdAt: 'desc' }],
      take: 4,
    });

    return {
      ...toPublicProduct(product),
      related: related.map((item) => toPublicProduct(item)),
    };
  }

  async findOneForAdmin(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: ADMIN_PRODUCT_INCLUDE,
    });

    if (!product) {
      throw new NotFoundException('Producto no encontrado');
    }

    return product;
  }

  async findLowStock() {
    const variants = await this.prisma.productVariant.findMany({
      where: { isActive: true, product: { isActive: true } },
      include: {
        product: {
          select: {
            id: true,
            sku: true,
            name: true,
            slug: true,
            imageUrl: true,
            category: { select: { name: true } },
          },
        },
      },
      orderBy: { stock: 'asc' },
    });

    return variants
      .filter((variant) => variant.stock <= variant.minStock || variant.stock === 0)
      .map((variant) => ({
        variantId: variant.id,
        productId: variant.productId,
        sku: variant.sku,
        size: variant.size,
        color: variant.color,
        stock: variant.stock,
        reservedStock: variant.reservedStock,
        minStock: variant.minStock,
        productName: variant.product.name,
        productSlug: variant.product.slug,
        imageUrl: variant.product.imageUrl,
        categoryName: variant.product.category.name,
      }));
  }

  async update(id: string, dto: UpdateProductDto) {
    const current = await this.findOneForAdmin(id);

    if (dto.categoryId && dto.categoryId !== current.categoryId) {
      await this.assertCategory(dto.categoryId);
    }

    const data: Prisma.ProductUpdateInput = {
      ...(dto.sku !== undefined ? { sku: dto.sku.trim().toUpperCase() } : {}),
      ...(dto.barcode !== undefined ? { barcode: dto.barcode?.trim() || null } : {}),
      ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
      ...(dto.description !== undefined
        ? { description: dto.description?.trim() || null }
        : {}),
      ...(dto.price !== undefined ? { price: dto.price } : {}),
      ...(dto.compareAtPrice !== undefined
        ? { compareAtPrice: dto.compareAtPrice }
        : {}),
      ...(dto.cost !== undefined ? { cost: dto.cost } : {}),
      ...(dto.taxRate !== undefined ? { taxRate: dto.taxRate } : {}),
      ...(dto.minStock !== undefined ? { minStock: dto.minStock } : {}),
      ...(dto.unit !== undefined ? { unit: dto.unit } : {}),
      ...(dto.imageUrl !== undefined
        ? { imageUrl: dto.imageUrl?.trim() || null }
        : {}),
      ...(dto.featured !== undefined ? { featured: dto.featured } : {}),
      ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      ...(dto.categoryId
        ? { category: { connect: { id: dto.categoryId } } }
        : {}),
    };

    if (dto.name && dto.name.trim() !== current.name) {
      data.slug = await this.buildUniqueSlug(dto.name, id);
    }

    return this.prisma.$transaction(async (tx) => {
      if (dto.images !== undefined) {
        await tx.productImage.deleteMany({ where: { productId: id } });
        if (dto.images.length > 0) {
          await tx.productImage.createMany({
            data: dto.images.map((image, index) => ({
              productId: id,
              url: image.url.trim(),
              alt: image.alt?.trim() || dto.name?.trim() || current.name,
              position: image.position ?? index,
            })),
          });
        }
      }

      return tx.product.update({
        where: { id },
        data,
        include: ADMIN_PRODUCT_INCLUDE,
      });
    });
  }

  async remove(id: string) {
    await this.findOneForAdmin(id);

    return this.prisma.product.update({
      where: { id },
      data: { isActive: false },
      include: ADMIN_PRODUCT_INCLUDE,
    });
  }

  async addVariant(productId: string, dto: CreateVariantDto, userId: string) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, sku: true, cost: true },
    });

    if (!product) {
      throw new NotFoundException('Producto no encontrado');
    }

    const size = dto.size.trim();
    const color = dto.color.trim();

    const duplicate = await this.prisma.productVariant.findFirst({
      where: { productId, size, color },
      select: { id: true },
    });
    if (duplicate) {
      throw new ConflictException(
        `Ya existe una variante ${size} / ${color} en este producto`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const sku = await this.resolveVariantSku(
        tx,
        dto.sku,
        product.sku,
        color,
        size,
      );
      const stock = dto.stock ?? 0;

      const variant = await tx.productVariant.create({
        data: {
          productId,
          size,
          color,
          colorHex: dto.colorHex?.trim() || null,
          sku,
          stock,
          minStock: dto.minStock ?? 0,
          isActive: true,
        },
      });

      if (stock > 0) {
        await tx.inventoryMovement.create({
          data: {
            productId,
            variantId: variant.id,
            userId,
            type: InventoryMovementType.ADJUSTMENT,
            quantity: stock,
            stockBefore: 0,
            stockAfter: stock,
            unitCost: product.cost,
            reference: 'INITIAL_STOCK',
            note: 'Carga inicial de stock al crear la variante',
          },
        });
      }

      await syncProductStock(tx, productId);

      return tx.product.findUniqueOrThrow({
        where: { id: productId },
        include: ADMIN_PRODUCT_INCLUDE,
      });
    });
  }

  async updateVariant(
    productId: string,
    variantId: string,
    dto: UpdateVariantDto,
  ) {
    const variant = await this.prisma.productVariant.findFirst({
      where: { id: variantId, productId },
    });

    if (!variant) {
      throw new NotFoundException('Variante no encontrada');
    }

    const size = dto.size?.trim() ?? variant.size;
    const color = dto.color?.trim() ?? variant.color;

    if (size !== variant.size || color !== variant.color) {
      const duplicate = await this.prisma.productVariant.findFirst({
        where: {
          productId,
          size,
          color,
          id: { not: variantId },
        },
        select: { id: true },
      });
      if (duplicate) {
        throw new ConflictException(
          `Ya existe una variante ${size} / ${color} en este producto`,
        );
      }
    }

    if (dto.sku && dto.sku.trim().toUpperCase() !== variant.sku) {
      const duplicateSku = await this.prisma.productVariant.findUnique({
        where: { sku: dto.sku.trim().toUpperCase() },
        select: { id: true },
      });
      if (duplicateSku) {
        throw new ConflictException(`El SKU ${dto.sku.trim().toUpperCase()} ya existe`);
      }
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.productVariant.update({
        where: { id: variantId },
        data: {
          size,
          color,
          ...(dto.colorHex !== undefined
            ? { colorHex: dto.colorHex?.trim() || null }
            : {}),
          ...(dto.sku !== undefined ? { sku: dto.sku.trim().toUpperCase() } : {}),
          ...(dto.minStock !== undefined ? { minStock: dto.minStock } : {}),
          ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
        },
      });

      if (dto.isActive !== undefined && dto.isActive !== variant.isActive) {
        await syncProductStock(tx, productId);
      }

      return tx.product.findUniqueOrThrow({
        where: { id: productId },
        include: ADMIN_PRODUCT_INCLUDE,
      });
    });
  }

  async deactivateVariant(productId: string, variantId: string) {
    const variant = await this.prisma.productVariant.findFirst({
      where: { id: variantId, productId },
      select: { id: true },
    });

    if (!variant) {
      throw new NotFoundException('Variante no encontrada');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.productVariant.update({
        where: { id: variantId },
        data: { isActive: false },
      });
      await syncProductStock(tx, productId);

      return tx.product.findUniqueOrThrow({
        where: { id: productId },
        include: ADMIN_PRODUCT_INCLUDE,
      });
    });
  }

  private async assertCategory(categoryId: string): Promise<void> {
    const category = await this.prisma.category.findFirst({
      where: { id: categoryId, isActive: true },
      select: { id: true },
    });

    if (!category) {
      throw new BadRequestException('La categoría no existe o está inactiva');
    }
  }

  private async resolveVariantSku(
    tx: Prisma.TransactionClient,
    requestedSku: string | undefined,
    baseSku: string,
    color: string,
    size: string,
  ): Promise<string> {
    if (requestedSku?.trim()) {
      const sku = requestedSku.trim().toUpperCase();
      const existing = await tx.productVariant.findUnique({
        where: { sku },
        select: { id: true },
      });
      if (existing) {
        throw new ConflictException(`El SKU de variante ${sku} ya existe`);
      }
      return sku;
    }

    const root = `${baseSku}-${skuToken(color).slice(0, 3)}-${skuToken(size)}`;
    let candidate = root;
    let counter = 2;

    while (
      await tx.productVariant.findUnique({
        where: { sku: candidate },
        select: { id: true },
      })
    ) {
      candidate = `${root}-${counter}`;
      counter += 1;
    }

    return candidate;
  }

  private buildOrderBy(sort: ProductSort): Prisma.ProductOrderByWithRelationInput {
    switch (sort) {
      case 'name_asc':
        return { name: 'asc' };
      case 'price_asc':
        return { price: 'asc' };
      case 'price_desc':
        return { price: 'desc' };
      case 'newest':
      default:
        return { createdAt: 'desc' };
    }
  }

  private async buildUniqueSlug(
    name: string,
    excludeId?: string,
  ): Promise<string> {
    const base = slugify(name) || 'producto';
    let candidate = base;
    let counter = 2;

    while (
      await this.prisma.product.findFirst({
        where: {
          slug: candidate,
          ...(excludeId ? { id: { not: excludeId } } : {}),
        },
        select: { id: true },
      })
    ) {
      candidate = `${base}-${counter}`;
      counter += 1;
    }

    return candidate;
  }
}
