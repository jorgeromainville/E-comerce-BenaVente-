import 'dotenv/config';
import { pathToFileURL } from 'node:url';
import bcrypt from 'bcryptjs';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  CashSessionStatus,
  InventoryMovementType,
  PrismaClient,
  Role,
} from '../src/generated/prisma/client.js';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL ?? '',
});
const prisma = new PrismaClient({ adapter });

interface SeedUser {
  email: string;
  password: string;
  fullName: string;
  role: Role;
  phone: string;
}

interface SeedVariant {
  size: string;
  color: string;
  colorHex: string;
  sku: string;
  stock: number;
  minStock: number;
}

interface SeedProduct {
  sku: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  compareAtPrice?: number;
  cost: number;
  categorySlug: string;
  featured?: boolean;
  image: string;
  variants: SeedVariant[];
}

function variants(
  baseSku: string,
  sizes: string[],
  colors: Array<{ name: string; hex: string; code: string; stock: number[] }>,
  minStock = 3,
): SeedVariant[] {
  const result: SeedVariant[] = [];
  for (const color of colors) {
    sizes.forEach((size, index) => {
      const cleanSize = size.toUpperCase().replace(/[^A-Z0-9]/g, '');
      result.push({
        size,
        color: color.name,
        colorHex: color.hex,
        sku: `${baseSku}-${color.code}-${cleanSize}`,
        stock: color.stock[index] ?? 0,
        minStock,
      });
    });
  }
  return result;
}

const users: SeedUser[] = [
  {
    email: 'admin@benavente.pe',
    password: 'Admin123!',
    fullName: 'Valeria Quispe',
    role: Role.ADMIN,
    phone: '+51999111222',
  },
  {
    email: 'vendedor@benavente.pe',
    password: 'Vendedor123!',
    fullName: 'Diego Salazar',
    role: Role.CASHIER,
    phone: '+51999222333',
  },
  {
    email: 'almacen@benavente.pe',
    password: 'Almacen123!',
    fullName: 'Camila Rojas',
    role: Role.WAREHOUSE,
    phone: '+51999333444',
  },
  {
    email: 'cliente@benavente.pe',
    password: 'Cliente123!',
    fullName: 'Lucía Fernández',
    role: Role.CUSTOMER,
    phone: '+51999444555',
  },
];

const categories = [
  {
    name: 'Polos',
    slug: 'polos',
    description: 'Polos de algodón pima y cortes relajados para todos los días.',
  },
  {
    name: 'Casacas',
    slug: 'casacas',
    description: 'Casacas y hoodies pensados para el clima de la costa y la sierra.',
  },
  {
    name: 'Pantalones',
    slug: 'pantalones',
    description: 'Cargos, joggers y cortes rectos con calce cómodo.',
  },
  {
    name: 'Accesorios',
    slug: 'accesorios',
    description: 'Gorras y totes de lona para completar tu outfit.',
  },
];

export const products: SeedProduct[] = [
  {
    sku: 'POL-001',
    name: 'Polo Pima Hueso',
    slug: 'polo-pima-hueso',
    description:
      'Polo de algodón pima peruano de tejido suave y caída limpia. Cuello redondo reforzado y corte regular.',
    price: 79.9,
    compareAtPrice: 99.9,
    cost: 32,
    categorySlug: 'polos',
    featured: true,
    image: '/images/products/polo-pima-hueso.webp',
    variants: variants('POL-001', ['S', 'M', 'L', 'XL'], [
      { name: 'Hueso', hex: '#EDE6DA', code: 'HU', stock: [12, 18, 14, 8] },
      { name: 'Negro', hex: '#151515', code: 'NE', stock: [8, 14, 10, 4] },
    ]),
  },
  {
    sku: 'POL-002',
    name: 'Polo Pima Cobalto',
    slug: 'polo-pima-cobalto',
    description:
      'El clásico polo de pima en azul cobalto profundo. Talla fiel, ideal para uso diario.',
    price: 79.9,
    cost: 32,
    categorySlug: 'polos',
    image: '/images/products/polo-pima-cobalto.webp',
    variants: variants('POL-002', ['S', 'M', 'L', 'XL'], [
      { name: 'Cobalto', hex: '#1D4ED8', code: 'CO', stock: [10, 16, 12, 6] },
      { name: 'Blanco', hex: '#F7F5EF', code: 'BL', stock: [6, 10, 8, 0] },
    ]),
  },
  {
    sku: 'POL-003',
    name: 'Polo Oversize Tinta',
    slug: 'polo-oversize-tinta',
    description:
      'Polo oversize de algodón pesado con hombros caídos y bastas anchas. Un básico editorial.',
    price: 94.9,
    compareAtPrice: 119.9,
    cost: 38,
    categorySlug: 'polos',
    featured: true,
    image: '/images/products/polo-oversize-tinta.webp',
    variants: variants('POL-003', ['S', 'M', 'L', 'XL'], [
      { name: 'Tinta', hex: '#121826', code: 'TI', stock: [6, 12, 9, 5] },
      { name: 'Arena', hex: '#D8C7B2', code: 'AR', stock: [4, 8, 6, 2] },
    ]),
  },
  {
    sku: 'POL-004',
    name: 'Polo Manga Larga Brisa',
    slug: 'polo-manga-larga-brisa',
    description:
      'Polo de manga larga en algodón ligero, perfecto para las noches de brisa limeña.',
    price: 109.9,
    cost: 44,
    categorySlug: 'polos',
    image: '/images/products/polo-manga-larga-brisa.webp',
    variants: variants('POL-004', ['S', 'M', 'L', 'XL'], [
      { name: 'Arena', hex: '#D8C7B2', code: 'AR', stock: [6, 9, 7, 3] },
      { name: 'Gris', hex: '#8A8F98', code: 'GR', stock: [1, 4, 3, 2] },
    ]),
  },
  {
    sku: 'CAS-001',
    name: 'Casaca Cortaviento Lima',
    slug: 'casaca-cortaviento-lima',
    description:
      'Cortaviento liviano con capucha desmontable, cierres sellados y bolsillos con cierre. Resistente a la lluvia ligera.',
    price: 229.9,
    compareAtPrice: 279.9,
    cost: 98,
    categorySlug: 'casacas',
    featured: true,
    image: '/images/products/casaca-cortaviento-lima.webp',
    variants: variants('CAS-001', ['S', 'M', 'L', 'XL'], [
      { name: 'Tinta', hex: '#121826', code: 'TI', stock: [5, 8, 6, 3] },
      { name: 'Cobalto', hex: '#1D4ED8', code: 'CO', stock: [3, 6, 4, 2] },
    ]),
  },
  {
    sku: 'CAS-002',
    name: 'Casaca Denim Sierra',
    slug: 'casaca-denim-sierra',
    description:
      'Casaca de denim rígido con lavado medio, bolsillos frontales y botones metálicos.',
    price: 249.9,
    cost: 108,
    categorySlug: 'casacas',
    image: '/images/products/casaca-denim-sierra.webp',
    variants: variants('CAS-002', ['S', 'M', 'L'], [
      { name: 'Azul', hex: '#3B5B7E', code: 'AZ', stock: [4, 7, 5] },
      { name: 'Negro', hex: '#151515', code: 'NE', stock: [2, 4, 1] },
    ]),
  },
  {
    sku: 'CAS-003',
    name: 'Hoodie Felpa Bruma',
    slug: 'hoodie-felpa-bruma',
    description:
      'Hoodie de felpa perchada de algodón, con capucha forrada y bolsillo canguro.',
    price: 169.9,
    cost: 72,
    categorySlug: 'casacas',
    image: '/images/products/hoodie-felpa-bruma.webp',
    variants: variants('CAS-003', ['S', 'M', 'L', 'XL'], [
      { name: 'Hueso', hex: '#EDE6DA', code: 'HU', stock: [7, 11, 8, 4] },
      { name: 'Tinta', hex: '#121826', code: 'TI', stock: [5, 8, 6, 2] },
    ]),
  },
  {
    sku: 'PAN-001',
    name: 'Pantalón Cargo Ruta',
    slug: 'pantalon-cargo-ruta',
    description:
      'Pantalón cargo de algodón ripstop con bolsillos laterales amplios y cintura ajustable.',
    price: 149.9,
    compareAtPrice: 179.9,
    cost: 62,
    categorySlug: 'pantalones',
    featured: true,
    image: '/images/products/pantalon-cargo-ruta.webp',
    variants: variants('PAN-001', ['28', '30', '32', '34', '36'], [
      { name: 'Arena', hex: '#D8C7B2', code: 'AR', stock: [4, 8, 10, 7, 3] },
      { name: 'Tinta', hex: '#121826', code: 'TI', stock: [3, 6, 8, 5, 2] },
    ]),
  },
  {
    sku: 'PAN-002',
    name: 'Jogger Técnico Niebla',
    slug: 'jogger-tecnico-niebla',
    description:
      'Jogger de tejido técnico con elasticidad en cuatro direcciones, puños ajustados y bolsillos con cierre.',
    price: 129.9,
    cost: 54,
    categorySlug: 'pantalones',
    image: '/images/products/jogger-tecnico-niebla.webp',
    variants: variants('PAN-002', ['S', 'M', 'L', 'XL'], [
      { name: 'Gris', hex: '#8A8F98', code: 'GR', stock: [6, 10, 8, 3] },
      { name: 'Tinta', hex: '#121826', code: 'TI', stock: [4, 7, 5, 1] },
    ]),
  },
  {
    sku: 'PAN-003',
    name: 'Pantalón Recto Andes',
    slug: 'pantalon-recto-andes',
    description:
      'Pantalón de corte recto en twill de algodón, ideal para looks casuales y formales.',
    price: 159.9,
    cost: 66,
    categorySlug: 'pantalones',
    image: '/images/products/pantalon-recto-andes.webp',
    variants: variants('PAN-003', ['28', '30', '32', '34'], [
      { name: 'Negro', hex: '#151515', code: 'NE', stock: [5, 9, 8, 4] },
      { name: 'Azul', hex: '#3B5B7E', code: 'AZ', stock: [2, 5, 4, 0] },
    ]),
  },
  {
    sku: 'ACC-001',
    name: 'Gorra Cobalto',
    slug: 'gorra-cobalto',
    description:
      'Gorra de algodón con visera curva y bordado frontal de BenaVente. Cierre ajustable.',
    price: 59.9,
    cost: 22,
    categorySlug: 'accesorios',
    image: '/images/products/gorra-cobalto.webp',
    variants: variants('ACC-001', ['Única'], [
      { name: 'Cobalto', hex: '#1D4ED8', code: 'CO', stock: [18] },
      { name: 'Negro', hex: '#151515', code: 'NE', stock: [12] },
    ]),
  },
  {
    sku: 'ACC-002',
    name: 'Tote Lona Hueso',
    slug: 'tote-lona-hueso',
    description:
      'Tote de lona gruesa de algodón con correas reforzadas y bolsillo interior.',
    price: 69.9,
    cost: 26,
    categorySlug: 'accesorios',
    image: '/images/products/tote-lona-hueso.webp',
    variants: variants('ACC-002', ['Única'], [
      { name: 'Hueso', hex: '#EDE6DA', code: 'HU', stock: [5] },
      { name: 'Arena', hex: '#D8C7B2', code: 'AR', stock: [9] },
    ]),
  },
];

const settings = [
  {
    key: 'store_name',
    value: 'BenaVente',
    description: 'Nombre comercial de la tienda',
  },
  {
    key: 'currency',
    value: 'PEN',
    description: 'Moneda base de la tienda',
  },
  {
    key: 'exchange_rate',
    value: 3.75,
    description: 'Soles por dólar usado para mostrar y cobrar en USD',
  },
  {
    key: 'tax_rate',
    value: 18,
    description: 'IGV incluido en los precios de tienda (%)',
  },
  {
    key: 'shipping_cost',
    value: 12,
    description: 'Costo de envío a domicilio en soles',
  },
  {
    key: 'free_shipping_threshold',
    value: 150,
    description: 'Monto mínimo en soles para envío gratis',
  },
  {
    key: 'low_stock_threshold',
    value: 3,
    description: 'Umbral por defecto de stock bajo por variante',
  },
  {
    key: 'store_email',
    value: 'hola@benavente.pe',
    description: 'Correo público de atención',
  },
  {
    key: 'store_phone',
    value: '+51 999 888 777',
    description: 'Teléfono público de atención',
  },
  {
    key: 'pickup_address',
    value: 'Av. Larco 345, Miraflores, Lima',
    description: 'Dirección de recojo en tienda',
  },
  {
    key: 'instagram',
    value: '@benavente.pe',
    description: 'Usuario público de Instagram',
  },
];

async function seedUsers() {
  const result = new Map<string, string>();

  for (const user of users) {
    const passwordHash = await bcrypt.hash(user.password, 12);
    const record = await prisma.user.upsert({
      where: { email: user.email },
      update: {
        passwordHash,
        fullName: user.fullName,
        phone: user.phone,
        role: user.role,
        isActive: true,
      },
      create: {
        email: user.email,
        passwordHash,
        fullName: user.fullName,
        phone: user.phone,
        role: user.role,
        isActive: true,
      },
    });
    result.set(user.email, record.id);
  }

  return result;
}

async function seedCategories() {
  const result = new Map<string, string>();

  for (const category of categories) {
    const record = await prisma.category.upsert({
      where: { slug: category.slug },
      update: {
        name: category.name,
        description: category.description,
        isActive: true,
      },
      create: { ...category, isActive: true },
    });
    result.set(category.slug, record.id);
  }

  return result;
}

async function seedProducts(
  categoryIds: Map<string, string>,
  adminId: string,
) {
  let created = 0;
  let updated = 0;

  for (const product of products) {
    const categoryId = categoryIds.get(product.categorySlug);
    if (!categoryId) {
      throw new Error(`Categoría no encontrada: ${product.categorySlug}`);
    }

    const totalStock = product.variants.reduce((sum, v) => sum + v.stock, 0);
    const minStock = product.variants.reduce((sum, v) => sum + v.minStock, 0);
    const existing = await prisma.product.findUnique({
      where: { sku: product.sku },
      include: { variants: true },
    });

    const data = {
      barcode: null,
      name: product.name,
      slug: product.slug,
      description: product.description,
      price: product.price,
      compareAtPrice: product.compareAtPrice ?? null,
      cost: product.cost,
      taxRate: 18,
      minStock,
      reservedStock: 0,
      unit: 'UNIT',
      imageUrl: product.image,
      featured: product.featured ?? false,
      isActive: true,
      categoryId,
    };

    if (existing) {
      await prisma.$transaction(async (tx) => {
        await tx.product.update({ where: { id: existing.id }, data });

        await tx.productImage.deleteMany({ where: { productId: existing.id } });
        await tx.productImage.create({
          data: {
            productId: existing.id,
            url: product.image,
            alt: product.name,
            position: 0,
          },
        });

        for (const variant of product.variants) {
          const existingVariant = existing.variants.find(
            (item) => item.sku === variant.sku,
          );
          if (existingVariant) {
            await tx.productVariant.update({
              where: { id: existingVariant.id },
              data: {
                size: variant.size,
                color: variant.color,
                colorHex: variant.colorHex,
                minStock: variant.minStock,
                stock: variant.stock,
                reservedStock: 0,
                isActive: true,
              },
            });
          } else {
            await tx.productVariant.create({
              data: {
                productId: existing.id,
                sku: variant.sku,
                size: variant.size,
                color: variant.color,
                colorHex: variant.colorHex,
                stock: variant.stock,
                minStock: variant.minStock,
                isActive: true,
              },
            });
            if (variant.stock > 0) {
              await tx.inventoryMovement.create({
                data: {
                  productId: existing.id,
                  variantId: (
                    await tx.productVariant.findUniqueOrThrow({
                      where: { sku: variant.sku },
                      select: { id: true },
                    })
                  ).id,
                  userId: adminId,
                  type: InventoryMovementType.ADJUSTMENT,
                  quantity: variant.stock,
                  stockBefore: 0,
                  stockAfter: variant.stock,
                  unitCost: product.cost,
                  reference: 'SEED_INITIAL_STOCK',
                  note: 'Carga inicial de stock del seed',
                },
              });
            }
          }
        }

        const allVariants = await tx.productVariant.findMany({
          where: { productId: existing.id, isActive: true },
          select: { stock: true },
        });
        await tx.product.update({
          where: { id: existing.id },
          data: {
            stock: allVariants.reduce((sum, v) => sum + v.stock, 0),
          },
        });
      });
      updated += 1;
      continue;
    }

    await prisma.$transaction(async (tx) => {
      const record = await tx.product.create({
        data: {
          sku: product.sku,
          ...data,
          stock: totalStock,
        },
      });

      await tx.productImage.create({
        data: {
          productId: record.id,
          url: product.image,
          alt: product.name,
          position: 0,
        },
      });

      for (const variant of product.variants) {
        const createdVariant = await tx.productVariant.create({
          data: {
            productId: record.id,
            sku: variant.sku,
            size: variant.size,
            color: variant.color,
            colorHex: variant.colorHex,
            stock: variant.stock,
            minStock: variant.minStock,
            isActive: true,
          },
        });

        if (variant.stock > 0) {
          await tx.inventoryMovement.create({
            data: {
              productId: record.id,
              variantId: createdVariant.id,
              userId: adminId,
              type: InventoryMovementType.ADJUSTMENT,
              quantity: variant.stock,
              stockBefore: 0,
              stockAfter: variant.stock,
              unitCost: product.cost,
              reference: 'SEED_INITIAL_STOCK',
              note: 'Carga inicial de stock del seed',
            },
          });
        }
      }
    });

    created += 1;
  }

  return { created, updated };
}

async function seedSettings() {
  for (const setting of settings) {
    await prisma.storeSetting.upsert({
      where: { key: setting.key },
      update: { value: setting.value, description: setting.description },
      create: setting,
    });
  }
  return settings.length;
}

async function seedAddress(customerId: string) {
  const existing = await prisma.address.findFirst({
    where: { userId: customerId, line1: 'Av. José Pardo 410, dpto. 502' },
  });
  if (existing) return false;

  await prisma.address.create({
    data: {
      userId: customerId,
      label: 'Casa',
      recipientName: 'Lucía Fernández',
      phone: '+51999444555',
      line1: 'Av. José Pardo 410, dpto. 502',
      district: 'Miraflores',
      city: 'Lima',
      region: 'Lima',
      reference: 'Frente al parque central',
      isDefault: true,
    },
  });
  return true;
}

async function seedCashSession(cashierId: string) {
  const openSession = await prisma.cashSession.findFirst({
    where: { terminalId: 'POS-01', status: CashSessionStatus.OPEN },
  });
  if (openSession) return false;

  await prisma.cashSession.create({
    data: {
      userId: cashierId,
      terminalId: 'POS-01',
      status: CashSessionStatus.OPEN,
      openingAmount: 150,
      openingNotes: 'Sesión de caja abierta por el seed',
    },
  });
  return true;
}

async function main() {
  const userIds = await seedUsers();
  const categoryIds = await seedCategories();

  const adminId = userIds.get('admin@benavente.pe');
  const cashierId = userIds.get('vendedor@benavente.pe');
  const customerId = userIds.get('cliente@benavente.pe');

  if (!adminId || !cashierId || !customerId) {
    throw new Error('No se pudieron crear los usuarios base');
  }

  const productResult = await seedProducts(categoryIds, adminId);
  const settingsCount = await seedSettings();
  const addressCreated = await seedAddress(customerId);
  const cashSessionCreated = await seedCashSession(cashierId);

  console.log('Seed BenaVente completado');
  console.log(`  Usuarios: ${userIds.size}`);
  console.log(`  Categorías: ${categoryIds.size}`);
  console.log(
    `  Productos: ${productResult.created} creados, ${productResult.updated} actualizados`,
  );
  console.log(`  Configuraciones: ${settingsCount}`);
  console.log(`  Dirección demo: ${addressCreated ? 'creada' : 'ya existía'}`);
  console.log(
    `  Sesión de caja: ${cashSessionCreated ? 'abierta' : 'ya existía'}`,
  );
  console.log('');
  console.log('Accesos de prueba');
  console.log('  cliente@benavente.pe / Cliente123!');
  console.log('  vendedor@benavente.pe / Vendedor123!');
  console.log('  almacen@benavente.pe / Almacen123!');
  console.log('  admin@benavente.pe / Admin123!');
}

const isMainModule =
  !!process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isMainModule) {
  main()
    .catch((error) => {
      console.error('Error al ejecutar el seed');
      console.error(error);
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
