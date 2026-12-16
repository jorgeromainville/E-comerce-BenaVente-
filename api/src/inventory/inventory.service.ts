import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  InventoryMovementType,
  Prisma,
} from '../generated/prisma/client.js';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';
import { syncProductStock } from '../common/utils/stock.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AdjustInventoryDto } from './dto/adjust-inventory.dto.js';
import { QueryInventoryMovementsDto } from './dto/query-inventory-movements.dto.js';
import { ReleaseStockDto, ReserveStockDto } from './dto/reserve-stock.dto.js';

const MOVEMENT_INCLUDE = {
  product: {
    select: { id: true, sku: true, name: true },
  },
  variant: {
    select: { id: true, size: true, color: true, sku: true },
  },
  user: {
    select: { id: true, fullName: true },
  },
  sale: {
    select: { id: true, code: true },
  },
} satisfies Prisma.InventoryMovementInclude;

const PRODUCT_VARIANTS_INCLUDE = {
  category: { select: { id: true, name: true, slug: true } },
  variants: {
    orderBy: [{ color: 'asc' }, { size: 'asc' }],
  },
  images: { orderBy: { position: 'asc' } },
} satisfies Prisma.ProductInclude;

export interface LowStockVariant {
  variantId: string;
  productId: string;
  sku: string;
  size: string;
  color: string;
  stock: number;
  reservedStock: number;
  minStock: number;
  productName: string;
  productSlug: string;
  imageUrl: string | null;
  categoryName: string;
}

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: QueryInventoryMovementsDto) {
    const where: Prisma.InventoryMovementWhereInput = {};

    if (query.productId) {
      where.productId = query.productId;
    }
    if (query.variantId) {
      where.variantId = query.variantId;
    }
    if (query.type) {
      where.type = query.type;
    }
    if (query.from || query.to) {
      where.createdAt = {
        ...(query.from ? { gte: new Date(query.from) } : {}),
        ...(query.to ? { lte: new Date(query.to) } : {}),
      };
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.inventoryMovement.findMany({
        where,
        include: MOVEMENT_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.inventoryMovement.count({ where }),
    ]);

    return {
      items,
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async getKardex(productId: string, query: QueryInventoryMovementsDto) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      include: PRODUCT_VARIANTS_INCLUDE,
    });

    if (!product) {
      throw new NotFoundException('Producto no encontrado');
    }

    const where: Prisma.InventoryMovementWhereInput = {
      productId,
      ...(query.variantId ? { variantId: query.variantId } : {}),
      ...(query.type ? { type: query.type } : {}),
      ...(query.from || query.to
        ? {
            createdAt: {
              ...(query.from ? { gte: new Date(query.from) } : {}),
              ...(query.to ? { lte: new Date(query.to) } : {}),
            },
          }
        : {}),
    };

    const [movements, total] = await this.prisma.$transaction([
      this.prisma.inventoryMovement.findMany({
        where,
        include: MOVEMENT_INCLUDE,
        orderBy: { createdAt: 'asc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.inventoryMovement.count({ where }),
    ]);

    return {
      product,
      movements,
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async adjust(
    productId: string,
    dto: AdjustInventoryDto,
    user: AuthenticatedUser,
  ) {
    if (
      (dto.type === InventoryMovementType.PURCHASE ||
        dto.type === InventoryMovementType.RETURN) &&
      dto.quantity <= 0
    ) {
      throw new BadRequestException(
        'La cantidad debe ser positiva para compras y devoluciones',
      );
    }

    const idempotencyKey = dto.idempotencyKey?.trim();

    if (idempotencyKey) {
      const existing = await this.prisma.inventoryMovement.findFirst({
        where: { reference: idempotencyKey, variantId: dto.variantId },
        include: MOVEMENT_INCLUDE,
      });

      if (existing) {
        const product = await this.prisma.product.findUniqueOrThrow({
          where: { id: productId },
          include: PRODUCT_VARIANTS_INCLUDE,
        });
        return { product, movement: existing };
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const product = await tx.product.findFirst({
        where: { id: productId, isActive: true },
        select: { id: true, cost: true },
      });

      if (!product) {
        throw new NotFoundException('Producto no encontrado o inactivo');
      }

      const rows = await tx.$queryRaw<
        Array<{ id: string; stock: number; is_active: boolean }>
      >`
        SELECT "id", "stock", "is_active"
        FROM "product_variants"
        WHERE "id" = ${dto.variantId} AND "product_id" = ${productId}
        FOR UPDATE
      `;

      if (rows.length === 0) {
        throw new NotFoundException(
          'Variante no encontrada para el producto indicado',
        );
      }

      const variant = rows[0];

      if (!variant.is_active) {
        throw new BadRequestException('La variante está inactiva');
      }

      const stockBefore = Number(variant.stock);
      const stockAfter = stockBefore + dto.quantity;

      if (stockAfter < 0) {
        throw new BadRequestException('El stock no puede ser negativo');
      }

      const unitCost = dto.unitCost ?? Number(product.cost);

      await tx.productVariant.update({
        where: { id: dto.variantId },
        data: { stock: stockAfter },
      });

      if (dto.unitCost !== undefined) {
        await tx.product.update({
          where: { id: productId },
          data: { cost: dto.unitCost },
        });
      }

      await syncProductStock(tx, productId);

      const movement = await tx.inventoryMovement.create({
        data: {
          productId,
          variantId: dto.variantId,
          userId: user.id,
          type: dto.type,
          quantity: dto.quantity,
          stockBefore,
          stockAfter,
          unitCost,
          reference: idempotencyKey ?? null,
          note: dto.note?.trim() || null,
        },
        include: MOVEMENT_INCLUDE,
      });

      const updatedProduct = await tx.product.findUniqueOrThrow({
        where: { id: productId },
        include: PRODUCT_VARIANTS_INCLUDE,
      });

      return { product: updatedProduct, movement };
    });
  }

  async reserve(dto: ReserveStockDto, user: AuthenticatedUser) {
    const idempotencyKey = dto.idempotencyKey?.trim();

    if (idempotencyKey) {
      const existing = await this.prisma.inventoryMovement.findFirst({
        where: {
          reference: idempotencyKey,
          type: InventoryMovementType.RESERVATION,
        },
        include: MOVEMENT_INCLUDE,
      });

      if (existing) {
        return existing;
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<
        Array<{
          reserved_stock: number;
          stock: number;
          product_id: string;
        }>
      >`
        UPDATE "product_variants" v
        SET "reserved_stock" = v."reserved_stock" + ${dto.quantity},
            "updated_at" = NOW()
        FROM "products" p
        WHERE v."id" = ${dto.variantId}
          AND p."id" = v."product_id"
          AND v."is_active" = true
          AND p."is_active" = true
          AND v."stock" - v."reserved_stock" >= ${dto.quantity}
        RETURNING v."reserved_stock", v."stock", v."product_id"
      `;

      if (rows.length === 0) {
        throw new BadRequestException(
          'Stock disponible insuficiente para reservar',
        );
      }

      const row = rows[0];
      const product = await tx.product.findUniqueOrThrow({
        where: { id: row.product_id },
        select: { cost: true },
      });

      const movement = await tx.inventoryMovement.create({
        data: {
          productId: row.product_id,
          variantId: dto.variantId,
          userId: user.id,
          type: InventoryMovementType.RESERVATION,
          quantity: dto.quantity,
          stockBefore: Number(row.stock),
          stockAfter: Number(row.stock),
          unitCost: product.cost,
          reference: idempotencyKey ?? null,
          note: 'Reserva de stock',
        },
        include: MOVEMENT_INCLUDE,
      });

      return {
        variantId: dto.variantId,
        productId: row.product_id,
        stock: Number(row.stock),
        reservedStock: Number(row.reserved_stock),
        available: Number(row.stock) - Number(row.reserved_stock),
        movement,
      };
    });
  }

  async release(
    variantId: string,
    dto: ReleaseStockDto,
    user: AuthenticatedUser,
  ) {
    const idempotencyKey = dto.idempotencyKey?.trim();

    if (idempotencyKey) {
      const existing = await this.prisma.inventoryMovement.findFirst({
        where: {
          reference: idempotencyKey,
          type: InventoryMovementType.RELEASE,
        },
        include: MOVEMENT_INCLUDE,
      });

      if (existing) {
        return existing;
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const rows = await tx.$queryRaw<
        Array<{
          reserved_stock: number;
          stock: number;
          product_id: string;
        }>
      >`
        UPDATE "product_variants"
        SET "reserved_stock" = "reserved_stock" - ${dto.quantity},
            "updated_at" = NOW()
        WHERE "id" = ${variantId}
          AND "reserved_stock" >= ${dto.quantity}
        RETURNING "reserved_stock", "stock", "product_id"
      `;

      if (rows.length === 0) {
        throw new BadRequestException(
          'No hay stock reservado suficiente para liberar',
        );
      }

      const row = rows[0];
      const product = await tx.product.findUniqueOrThrow({
        where: { id: row.product_id },
        select: { cost: true },
      });

      const movement = await tx.inventoryMovement.create({
        data: {
          productId: row.product_id,
          variantId,
          userId: user.id,
          type: InventoryMovementType.RELEASE,
          quantity: -dto.quantity,
          stockBefore: Number(row.stock),
          stockAfter: Number(row.stock),
          unitCost: product.cost,
          reference: idempotencyKey ?? null,
          note: 'Liberación de reserva',
        },
        include: MOVEMENT_INCLUDE,
      });

      return {
        variantId,
        productId: row.product_id,
        stock: Number(row.stock),
        reservedStock: Number(row.reserved_stock),
        available: Number(row.stock) - Number(row.reserved_stock),
        movement,
      };
    });
  }

  async getLowStock(): Promise<LowStockVariant[]> {
    return this.prisma.$queryRaw<LowStockVariant[]>`
      SELECT v."id" AS "variantId",
             v."product_id" AS "productId",
             v."sku" AS "sku",
             v."size" AS "size",
             v."color" AS "color",
             v."stock" AS "stock",
             v."reserved_stock" AS "reservedStock",
             v."min_stock" AS "minStock",
             p."name" AS "productName",
             p."slug" AS "productSlug",
             p."image_url" AS "imageUrl",
             c."name" AS "categoryName"
      FROM "product_variants" v
      JOIN "products" p ON p."id" = v."product_id"
      JOIN "categories" c ON c."id" = p."category_id"
      WHERE v."is_active" = true
        AND p."is_active" = true
        AND (v."stock" <= v."min_stock" OR v."stock" = 0)
      ORDER BY v."stock" ASC, p."name" ASC
    `;
  }
}
