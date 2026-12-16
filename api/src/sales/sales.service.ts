import { randomInt } from 'node:crypto';
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  CashMovementType,
  CashSessionStatus,
  DeliveryType,
  InventoryMovementType,
  PaymentMethod,
  PaymentStatus,
  Prisma,
  Role,
  SaleChannel,
  SaleStatus,
} from '../generated/prisma/client.js';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';
import { SALE_DETAIL_INCLUDE } from '../common/sale-include.js';
import { round2 } from '../common/utils/money.js';
import type { Currency } from '../common/utils/money.js';
import {
  priceOrderLine,
  summarizeSaleLines,
} from '../common/utils/order-pricing.js';
import {
  deductVariantStock,
  syncProductStock,
} from '../common/utils/stock.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { SettingsService } from '../settings/settings.service.js';
import { CreateSaleDto } from './dto/create-sale.dto.js';
import { QuerySalesDto } from './dto/query-sales.dto.js';

interface SaleLine {
  productId: string;
  variantId: string;
  productName: string;
  sku: string;
  size: string;
  color: string;
  quantity: number;
  unitPrice: number;
  unitCost: number;
  taxRate: number;
  discount: number;
  lineTotal: number;
  taxAmount: number;
}

function buildSaleCode(): string {
  const stamp = Date.now().toString(36).toUpperCase();
  return `POS-${stamp}-${randomInt(100, 1000)}`;
}

@Injectable()
export class SalesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly settingsService: SettingsService,
  ) {}

  async createPos(dto: CreateSaleDto, user: AuthenticatedUser) {
    const idempotencyKey = dto.idempotencyKey?.trim() || null;

    if (idempotencyKey) {
      const existing = await this.prisma.sale.findUnique({
        where: { idempotencyKey },
        include: SALE_DETAIL_INCLUDE,
      });

      if (existing) {
        return existing;
      }
    }

    const terminalId = dto.terminalId?.trim() || 'POS-01';

    try {
      return await this.prisma.$transaction(async (tx) => {
        const cashSession = await tx.cashSession.findFirst({
          where: { terminalId, status: CashSessionStatus.OPEN },
        });

        if (!cashSession) {
          throw new BadRequestException(
            `No hay una caja abierta en el terminal ${terminalId}`,
          );
        }

        if (user.role !== Role.ADMIN && cashSession.userId !== user.id) {
          throw new ForbiddenException(
            'La caja abierta pertenece a otro usuario',
          );
        }

        if (dto.customerId) {
          const customer = await tx.user.findFirst({
            where: {
              id: dto.customerId,
              isActive: true,
              role: Role.CUSTOMER,
            },
            select: { id: true },
          });

          if (!customer) {
            throw new BadRequestException(
              'El cliente no existe o está inactivo',
            );
          }
        }

        const settings = await this.settingsService.getSettings(tx);
        const saleCurrency: Currency = dto.currency ?? settings.currency;
        const exchangeRate = settings.exchangeRate;

        const seenVariants = new Set<string>();
        const lines: SaleLine[] = [];

        for (const item of dto.items) {
          if (seenVariants.has(item.variantId)) {
            throw new BadRequestException(
              'No se puede repetir la misma variante en una venta',
            );
          }
          seenVariants.add(item.variantId);

          const variant = await tx.productVariant.findFirst({
            where: {
              id: item.variantId,
              isActive: true,
              product: { isActive: true },
            },
            include: { product: true },
          });

          if (!variant) {
            throw new BadRequestException(
              `La variante ${item.variantId} no existe o no está disponible`,
            );
          }

          const product = variant.product;
          const available = Math.max(
            variant.stock - variant.reservedStock,
            0,
          );

          if (item.quantity > available) {
            throw new BadRequestException(
              `Stock insuficiente para ${product.name} (${variant.color}, ${variant.size}): disponibles ${available}`,
            );
          }

          const taxRate = Number(product.taxRate);
          const priced = priceOrderLine(
            {
              unitPricePen: Number(product.price),
              quantity: item.quantity,
              taxRate,
              discount: item.discount ?? 0,
            },
            saleCurrency,
            exchangeRate,
          );
          const gross = round2(priced.unitPrice * item.quantity);

          if (priced.discount > gross) {
            throw new BadRequestException(
              `El descuento supera el importe de ${product.name}`,
            );
          }

          lines.push({
            productId: product.id,
            variantId: variant.id,
            productName: product.name,
            sku: variant.sku,
            size: variant.size,
            color: variant.color,
            quantity: item.quantity,
            unitPrice: priced.unitPrice,
            unitCost: Number(product.cost),
            taxRate,
            discount: priced.discount,
            lineTotal: priced.lineTotal,
            taxAmount: priced.taxAmount,
          });
        }

        const { subtotal, discountTotal, taxTotal, total } =
          summarizeSaleLines(lines);

        let amountReceived = round2(dto.amountReceived ?? total);
        let changeGiven: number | null = null;

        if (dto.paymentMethod === PaymentMethod.CASH) {
          if (dto.amountReceived === undefined) {
            throw new BadRequestException(
              'Debes indicar el efectivo recibido para el pago en caja',
            );
          }
          if (amountReceived < total) {
            throw new BadRequestException(
              'El efectivo recibido es menor al total de la venta',
            );
          }
          changeGiven = round2(amountReceived - total);
        } else {
          amountReceived = total;
        }

        const code = buildSaleCode();

        const sale = await tx.sale.create({
          data: {
            code,
            channel: SaleChannel.POS,
            status: SaleStatus.COMPLETED,
            customerId: dto.customerId ?? null,
            cashierId: user.id,
            cashSessionId: cashSession.id,
            currency: saleCurrency,
            exchangeRate,
            subtotal,
            taxTotal,
            discountTotal,
            shippingCost: 0,
            total,
            paymentMethod: dto.paymentMethod,
            amountReceived,
            changeGiven,
            deliveryType: DeliveryType.PICKUP,
            notes: dto.notes?.trim() || null,
            idempotencyKey,
            statusEvents: {
              create: {
                fromStatus: null,
                toStatus: SaleStatus.COMPLETED,
                userId: user.id,
                note: 'Venta POS',
              },
            },
          },
        });

        const productIds = new Set<string>();

        for (const line of lines) {
          const change = await deductVariantStock(
            tx,
            line.variantId,
            line.quantity,
          );

          if (!change) {
            throw new BadRequestException(
              `Stock insuficiente para ${line.productName}`,
            );
          }

          productIds.add(line.productId);

          await tx.saleItem.create({
            data: {
              saleId: sale.id,
              productId: line.productId,
              variantId: line.variantId,
              productName: line.productName,
              sku: line.sku,
              size: line.size,
              color: line.color,
              quantity: line.quantity,
              unitPrice: line.unitPrice,
              unitCost: line.unitCost,
              taxRate: line.taxRate,
              discount: line.discount,
              lineTotal: line.lineTotal,
            },
          });

          await tx.inventoryMovement.create({
            data: {
              productId: line.productId,
              variantId: line.variantId,
              userId: user.id,
              saleId: sale.id,
              type: InventoryMovementType.SALE,
              quantity: -line.quantity,
              stockBefore: change.stockBefore,
              stockAfter: change.stockAfter,
              unitCost: line.unitCost,
              reference: code,
              note: 'Venta POS',
            },
          });
        }

        for (const productId of productIds) {
          await syncProductStock(tx, productId);
        }

        await tx.payment.create({
          data: {
            saleId: sale.id,
            method: dto.paymentMethod,
            status: PaymentStatus.APPROVED,
            amount: total,
            currency: saleCurrency,
            originalAmount: total,
            originalCurrency: saleCurrency,
            exchangeRate,
            provider: 'POS',
            paidAt: new Date(),
          },
        });

        if (dto.paymentMethod === PaymentMethod.CASH) {
          await tx.cashMovement.create({
            data: {
              cashSessionId: cashSession.id,
              userId: user.id,
              saleId: sale.id,
              type: CashMovementType.SALE,
              amount: total,
              description: `Venta ${code} (${saleCurrency})`,
            },
          });
        }

        return tx.sale.findUniqueOrThrow({
          where: { id: sale.id },
          include: SALE_DETAIL_INCLUDE,
        });
      });
    } catch (error) {
      if (
        idempotencyKey &&
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const existing = await this.prisma.sale.findUnique({
          where: { idempotencyKey },
          include: SALE_DETAIL_INCLUDE,
        });

        if (existing) {
          return existing;
        }
      }

      throw error;
    }
  }

  async findAll(query: QuerySalesDto, user: AuthenticatedUser) {
    const where: Prisma.SaleWhereInput = {};

    if (user.role === Role.CASHIER) {
      where.cashierId = user.id;
    }

    if (query.channel) {
      where.channel = query.channel;
    }
    if (query.status) {
      where.status = query.status;
    }
    if (query.currency) {
      where.currency = query.currency;
    }
    if (query.search?.trim()) {
      where.code = { contains: query.search.trim(), mode: 'insensitive' };
    }
    if (query.from || query.to) {
      where.createdAt = {
        ...(query.from ? { gte: new Date(query.from) } : {}),
        ...(query.to ? { lte: new Date(query.to) } : {}),
      };
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.sale.findMany({
        where,
        include: SALE_DETAIL_INCLUDE,
        orderBy: { createdAt: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.sale.count({ where }),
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

  async findOne(id: string, user: AuthenticatedUser) {
    const sale = await this.prisma.sale.findUnique({
      where: { id },
      include: SALE_DETAIL_INCLUDE,
    });

    if (!sale) {
      throw new NotFoundException('Venta no encontrada');
    }

    if (user.role === Role.CASHIER && sale.cashierId !== user.id) {
      throw new ForbiddenException('La venta pertenece a otro cajero');
    }

    return sale;
  }
}
