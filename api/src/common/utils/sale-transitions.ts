import {
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import {
  InventoryMovementType,
  PaymentStatus,
  Prisma,
  SaleStatus,
} from '../../generated/prisma/client.js';
import { AuthenticatedUser } from '../../auth/interfaces/authenticated-user.interface.js';
import {
  canCancelOrder,
  canTransitionOrder,
  stockWasDeducted,
} from './order-status.js';
import { restockVariant, syncProductStock } from './stock.js';

export interface SaleActor {
  id: string;
  role: AuthenticatedUser['role'];
}

/**
 * Bloquea la fila de la venta dentro de la transacción para serializar
 * webhooks, cancelaciones y cambios de estado concurrentes.
 */
export async function lockSale(
  tx: Prisma.TransactionClient,
  saleId: string,
): Promise<{ id: string; status: SaleStatus } | null> {
  const rows = await tx.$queryRaw<Array<{ id: string; status: SaleStatus }>>`
    SELECT "id", "status" FROM "sales" WHERE "id" = ${saleId} FOR UPDATE
  `;
  return rows[0] ?? null;
}

export async function recordStatusEvent(
  tx: Prisma.TransactionClient,
  input: {
    saleId: string;
    fromStatus: SaleStatus | null;
    toStatus: SaleStatus;
    userId?: string | null;
    note?: string | null;
  },
): Promise<void> {
  await tx.saleStatusEvent.create({
    data: {
      saleId: input.saleId,
      fromStatus: input.fromStatus,
      toStatus: input.toStatus,
      userId: input.userId ?? null,
      note: input.note?.trim() || null,
    },
  });
}

/**
 * Repone stock de todas las líneas de una venta usando movimientos RETURN
 * reales (stockBefore/stockAfter calculados) y resincroniza el stock del producto.
 */
export async function restockSaleItems(
  tx: Prisma.TransactionClient,
  sale: {
    id: string;
    code: string;
    items: Array<{
      productId: string;
      variantId: string;
      quantity: number;
      unitCost: Prisma.Decimal | number;
      productName: string;
    }>;
  },
  userId: string | null,
  note: string,
): Promise<void> {
  const productIds = new Set<string>();

  for (const item of sale.items) {
    const change = await restockVariant(tx, item.variantId, item.quantity);
    if (!change) {
      throw new NotFoundException(
        `No se encontró la variante de ${item.productName} para reponer stock`,
      );
    }

    productIds.add(item.productId);

    await tx.inventoryMovement.create({
      data: {
        productId: item.productId,
        variantId: item.variantId,
        saleId: sale.id,
        userId,
        type: InventoryMovementType.RETURN,
        quantity: item.quantity,
        stockBefore: change.stockBefore,
        stockAfter: change.stockAfter,
        unitCost: item.unitCost,
        reference: sale.code,
        note,
      },
    });
  }

  for (const productId of productIds) {
    await syncProductStock(tx, productId);
  }
}

/**
 * Cancela una venta online dentro de una transacción ya abierta.
 * Repone stock si la venta ya lo había descontado, marca pagos como
 * reembolsados y registra el evento de estado.
 */
export async function cancelSaleInTx(
  tx: Prisma.TransactionClient,
  saleId: string,
  actor: SaleActor,
  reason?: string,
  defaultReason = 'Cancelado',
): Promise<void> {
  const locked = await lockSale(tx, saleId);

  if (!locked) {
    throw new NotFoundException('Pedido no encontrado');
  }

  const sale = await tx.sale.findUnique({
    where: { id: saleId },
    include: { items: true },
  });

  if (!sale) {
    throw new NotFoundException('Pedido no encontrado');
  }

  const fromStatus = sale.status;

  if (fromStatus === SaleStatus.CANCELLED) {
    throw new BadRequestException('El pedido ya estaba cancelado');
  }

  if (!canCancelOrder(fromStatus, actor.role)) {
    throw new BadRequestException(
      `No se puede cancelar un pedido en estado ${fromStatus}`,
    );
  }

  const finalReason = reason?.trim() || defaultReason;
  const deducted = stockWasDeducted(fromStatus);

  if (deducted) {
    await restockSaleItems(
      tx,
      sale,
      actor.id,
      `Reposición de stock por cancelación: ${finalReason}`,
    );

    await tx.payment.updateMany({
      where: { saleId, status: PaymentStatus.APPROVED },
      data: { status: PaymentStatus.REFUNDED },
    });
  }

  await tx.payment.updateMany({
    where: { saleId, status: PaymentStatus.PENDING },
    data: { status: PaymentStatus.REJECTED },
  });

  await tx.sale.update({
    where: { id: saleId },
    data: {
      status: SaleStatus.CANCELLED,
      cancelledAt: new Date(),
      cancelReason: finalReason,
    },
  });

  await recordStatusEvent(tx, {
    saleId,
    fromStatus,
    toStatus: SaleStatus.CANCELLED,
    userId: actor.id,
    note: finalReason,
  });
}

/**
 * Avanza el estado de cumplimiento de un pedido online dentro de una
 * transacción. No usar para CANCELLED (usar cancelSaleInTx).
 */
export async function advanceSaleInTx(
  tx: Prisma.TransactionClient,
  saleId: string,
  targetStatus: SaleStatus,
  actor: SaleActor,
  options: { note?: string; trackingCode?: string } = {},
): Promise<void> {
  const locked = await lockSale(tx, saleId);

  if (!locked) {
    throw new NotFoundException('Pedido no encontrado');
  }

  const sale = await tx.sale.findUnique({
    where: { id: saleId },
    select: { id: true, status: true, trackingCode: true },
  });

  if (!sale) {
    throw new NotFoundException('Pedido no encontrado');
  }

  if (!canTransitionOrder(sale.status, targetStatus)) {
    throw new BadRequestException(
      `Transición inválida: ${sale.status} -> ${targetStatus}`,
    );
  }

  const trackingCode = options.trackingCode?.trim() || sale.trackingCode;

  if (targetStatus === SaleStatus.SHIPPED && !trackingCode) {
    throw new BadRequestException(
      'El código de seguimiento es obligatorio al marcar como enviado',
    );
  }

  const now = new Date();

  await tx.sale.update({
    where: { id: saleId },
    data: {
      status: targetStatus,
      ...(options.trackingCode?.trim()
        ? { trackingCode: options.trackingCode.trim() }
        : {}),
      ...(targetStatus === SaleStatus.SHIPPED ? { shippedAt: now } : {}),
      ...(targetStatus === SaleStatus.DELIVERED ? { deliveredAt: now } : {}),
    },
  });

  await recordStatusEvent(tx, {
    saleId,
    fromStatus: sale.status,
    toStatus: targetStatus,
    userId: actor.id,
    note: options.note,
  });
}
