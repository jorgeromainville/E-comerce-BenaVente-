import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  CashSessionStatus,
  PrismaClient,
} from '../src/generated/prisma/client.js';
import { products as demoProducts } from './seed.js';

const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL ?? '';
const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

const CONFIRM_VALUE = 'RESET_BENAVENTE';

function isConfirmed(): boolean {
  return (
    process.argv.includes('--yes') ||
    process.env.RESET_CONFIRM === CONFIRM_VALUE
  );
}

function describeTarget(): string {
  try {
    const url = new URL(connectionString);
    return `${url.hostname}${url.pathname}`;
  } catch {
    return 'destino desconocido';
  }
}

function demoInitialStock(): Map<string, number> {
  const stock = new Map<string, number>();
  for (const product of demoProducts) {
    for (const variant of product.variants) {
      stock.set(variant.sku, variant.stock);
    }
  }
  return stock;
}

async function main() {
  if (!isConfirmed()) {
    console.error(
      'Reset cancelado: borra ventas, pedidos, pagos, movimientos, cajas, carritos y sesiones, y restaura el stock demo.',
    );
    console.error(
      'Para confirmar usa --yes o define RESET_CONFIRM=RESET_BENAVENTE.',
    );
    process.exit(1);
  }

  if (!connectionString) {
    throw new Error('Falta DATABASE_URL o DIRECT_URL');
  }

  const initialStock = demoInitialStock();
  console.log(`Reset de datos transaccionales en ${describeTarget()}`);

  const result = await prisma.$transaction(
    async (tx) => {
      const counts = {
        payments: (await tx.payment.deleteMany()).count,
        saleStatusEvents: (await tx.saleStatusEvent.deleteMany()).count,
        saleItems: (await tx.saleItem.deleteMany()).count,
        cashMovements: (await tx.cashMovement.deleteMany()).count,
        inventoryMovements: (await tx.inventoryMovement.deleteMany()).count,
        sales: (await tx.sale.deleteMany()).count,
        cashSessions: (await tx.cashSession.deleteMany()).count,
        cartItems: (await tx.cartItem.deleteMany()).count,
        carts: (await tx.cart.deleteMany()).count,
        auditLogs: (await tx.auditLog.deleteMany()).count,
        refreshTokens: (await tx.refreshToken.deleteMany()).count,
      };

      let variantsReset = 0;
      const variants = await tx.productVariant.findMany({
        select: { id: true, sku: true, reservedStock: true },
      });
      for (const variant of variants) {
        const stock = initialStock.get(variant.sku);
        if (stock === undefined && variant.reservedStock === 0) continue;
        await tx.productVariant.update({
          where: { id: variant.id },
          data:
            stock === undefined
              ? { reservedStock: 0 }
              : { stock, reservedStock: 0 },
        });
        if (stock !== undefined) variantsReset += 1;
      }

      const products = await tx.product.findMany({
        select: {
          id: true,
          reservedStock: true,
          variants: {
            where: { isActive: true },
            select: { stock: true },
          },
        },
      });
      for (const product of products) {
        const stock = product.variants.reduce((sum, v) => sum + v.stock, 0);
        await tx.product.update({
          where: { id: product.id },
          data: { stock, reservedStock: 0 },
        });
      }

      let cashSessionOpened = false;
      const cashier = await tx.user.findUnique({
        where: { email: 'vendedor@benavente.pe' },
        select: { id: true },
      });
      if (cashier) {
        await tx.cashSession.create({
          data: {
            userId: cashier.id,
            terminalId: 'POS-01',
            status: CashSessionStatus.OPEN,
            openingAmount: 150,
            openingNotes: 'Sesión de caja abierta por el reset demo',
          },
        });
        cashSessionOpened = true;
      }

      return { counts, variantsReset, products: products.length, cashSessionOpened };
    },
    { maxWait: 20000, timeout: 120000 },
  );

  console.log('Reset completado');
  console.log(JSON.stringify(result, null, 2));
}

main()
  .catch((error) => {
    console.error('Error al ejecutar el reset');
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
