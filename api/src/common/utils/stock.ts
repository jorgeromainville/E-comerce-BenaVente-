import { Prisma } from '../../generated/prisma/client.js';

export interface StockChange {
  stockBefore: number;
  stockAfter: number;
}

/**
 * Descuenta stock de una variante de forma atómica. Devuelve null si no hay
 * stock suficiente o la variante no está activa.
 */
export async function deductVariantStock(
  tx: Prisma.TransactionClient,
  variantId: string,
  quantity: number,
): Promise<StockChange | null> {
  const rows = await tx.$queryRaw<Array<{ stock: number }>>`
    UPDATE "product_variants"
    SET "stock" = "stock" - ${quantity}, "updated_at" = NOW()
    WHERE "id" = ${variantId}
      AND "is_active" = true
      AND "stock" - "reserved_stock" >= ${quantity}
    RETURNING "stock"
  `;

  if (rows.length === 0) return null;
  const stockAfter = rows[0].stock;
  return { stockAfter, stockBefore: stockAfter + quantity };
}

/**
 * Repone stock de una variante de forma atómica (devoluciones/cancelaciones).
 */
export async function restockVariant(
  tx: Prisma.TransactionClient,
  variantId: string,
  quantity: number,
): Promise<StockChange | null> {
  const rows = await tx.$queryRaw<Array<{ stock: number }>>`
    UPDATE "product_variants"
    SET "stock" = "stock" + ${quantity}, "updated_at" = NOW()
    WHERE "id" = ${variantId}
    RETURNING "stock"
  `;

  if (rows.length === 0) return null;
  const stockAfter = rows[0].stock;
  return { stockAfter, stockBefore: stockAfter - quantity };
}

/**
 * Recalcula y persiste el stock total del producto a partir de sus variantes activas.
 */
export async function syncProductStock(
  tx: Prisma.TransactionClient,
  productId: string,
): Promise<number> {
  const aggregate = await tx.productVariant.aggregate({
    where: { productId, isActive: true },
    _sum: { stock: true },
  });
  const stock = aggregate._sum.stock ?? 0;
  await tx.product.update({ where: { id: productId }, data: { stock } });
  return stock;
}
