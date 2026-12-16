import {
  BadGatewayException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  InventoryMovementType,
  PaymentStatus,
  Prisma,
  Role,
  SaleChannel,
  SaleStatus,
} from '../generated/prisma/client.js';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';
import { EnvVars } from '../config/env.validation.js';
import {
  Currency,
  convertMoney,
} from '../common/utils/money.js';
import {
  lockSale,
  recordStatusEvent,
} from '../common/utils/sale-transitions.js';
import {
  deductVariantStock,
  syncProductStock,
} from '../common/utils/stock.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { MockpayWebhookDto } from './dto/mockpay.dto.js';
import { QueryPaymentsDto } from './dto/payment.dto.js';

const MOCKPAY_PROVIDER = 'MOCKPAY';

export interface MockpayEventResult {
  received: boolean;
  duplicated: boolean;
  ignored: boolean;
  orderCode: string;
  paymentStatus: PaymentStatus;
  saleStatus: SaleStatus;
}

@Injectable()
export class PaymentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService<EnvVars, true>,
  ) {}

  async createMockpayIntent(saleId: string, user: AuthenticatedUser) {
    const sale = await this.prisma.sale.findUnique({
      where: { id: saleId },
      include: { payments: true },
    });

    if (!sale || sale.channel !== SaleChannel.ONLINE) {
      throw new NotFoundException('Pedido no encontrado');
    }

    if (user.role === Role.CUSTOMER && sale.customerId !== user.id) {
      throw new ForbiddenException('El pedido pertenece a otro cliente');
    }

    if (sale.status === SaleStatus.PAID) {
      throw new BadRequestException('El pedido ya está pagado');
    }

    if (sale.status !== SaleStatus.PENDING_PAYMENT) {
      throw new BadRequestException('El pedido no admite un nuevo pago');
    }

    const secretKey = this.config.get('MOCKPAY_SECRET_KEY', { infer: true });

    if (!secretKey) {
      throw new ServiceUnavailableException(
        'MockPay no está configurado: falta MOCKPAY_SECRET_KEY',
      );
    }

    const apiUrl = this.config
      .get('MOCKPAY_API_URL', { infer: true })
      .replace(/\/$/, '');

    const saleCurrency: Currency = sale.currency === 'USD' ? 'USD' : 'PEN';
    const exchangeRate = Number(sale.exchangeRate) || 1;
    const chargeAmount = convertMoney(
      Number(sale.total),
      saleCurrency,
      'USD',
      exchangeRate,
    );

    if (chargeAmount <= 0) {
      throw new BadRequestException('El importe a cobrar debe ser mayor a cero');
    }

    const intent = await this.requestMockpayIntent(
      apiUrl,
      secretKey,
      chargeAmount,
      sale.code,
    );

    const existing =
      sale.payments.find((payment) => payment.provider === MOCKPAY_PROVIDER) ??
      sale.payments[0];

    const data = {
      method: sale.paymentMethod,
      status: PaymentStatus.PENDING,
      amount: chargeAmount,
      currency: 'USD',
      originalAmount: sale.total,
      originalCurrency: saleCurrency,
      exchangeRate,
      provider: MOCKPAY_PROVIDER,
      reference: intent.transactionId,
      rawPayload: intent.raw,
      paidAt: null,
    };

    if (existing) {
      await this.prisma.payment.update({
        where: { id: existing.id },
        data,
      });
    } else {
      await this.prisma.payment.create({
        data: { saleId: sale.id, ...data },
      });
    }

    return {
      saleId: sale.id,
      orderCode: sale.code,
      amount: chargeAmount,
      currency: 'USD',
      originalAmount: Number(sale.total),
      originalCurrency: saleCurrency,
      exchangeRate,
      transactionId: intent.transactionId,
      checkoutUrl: intent.checkoutUrl,
    };
  }

  async handleMockpayWebhook(dto: MockpayWebhookDto): Promise<MockpayEventResult> {
    const raw = (dto ?? {}) as Partial<MockpayWebhookDto>;
    const transactionId = typeof raw.id === 'string' ? raw.id.trim() : '';
    const status = typeof raw.status === 'string' ? raw.status.toUpperCase() : '';
    const event = typeof raw.event === 'string' ? raw.event : '';
    const metadata = raw.metadata ?? {};
    const orderCode =
      typeof metadata.order_id === 'string' ? metadata.order_id.trim() : '';

    if (!transactionId) {
      throw new BadRequestException(
        'El webhook no incluye el id de la transacción',
      );
    }

    if (!orderCode) {
      throw new BadRequestException('El webhook no incluye metadata.order_id');
    }

    if (!status && !event) {
      throw new BadRequestException(
        'El webhook no incluye el estado del pago',
      );
    }

    const approved = status === 'SUCCEEDED' || event === 'payment.succeeded';

    return this.processMockpayEvent({
      transactionId,
      orderCode,
      approved,
      raw,
    });
  }

  /**
   * Confirma manualmente un pago en sandbox (botón "Confirmar pago").
   * Usa el mismo flujo idempotente y transaccional que el webhook.
   */
  async confirmSandboxPayment(
    saleId: string,
    user: AuthenticatedUser,
  ): Promise<MockpayEventResult> {
    const sale = await this.prisma.sale.findUnique({
      where: { id: saleId },
      include: { payments: true },
    });

    if (!sale || sale.channel !== SaleChannel.ONLINE) {
      throw new NotFoundException('Pedido no encontrado');
    }

    if (user.role === Role.CUSTOMER && sale.customerId !== user.id) {
      throw new ForbiddenException('El pedido pertenece a otro cliente');
    }

    const payment = sale.payments[0];
    const transactionId = payment?.reference ?? `sandbox-${sale.code}`;

    const raw = {
      event: 'payment.succeeded',
      id: transactionId,
      amount: payment ? Number(payment.amount) : Number(sale.total),
      currency: 'USD',
      status: 'SUCCEEDED',
      metadata: { order_id: sale.code },
      created_at: new Date().toISOString(),
      sandbox_confirmation: true,
    };

    return this.processMockpayEvent({
      transactionId,
      orderCode: sale.code,
      approved: true,
      raw,
    });
  }

  private async processMockpayEvent(input: {
    transactionId: string;
    orderCode: string;
    approved: boolean;
    raw: unknown;
  }): Promise<MockpayEventResult> {
    const sale = await this.prisma.sale.findUnique({
      where: { code: input.orderCode },
      include: { payments: true },
    });

    if (!sale || sale.channel !== SaleChannel.ONLINE) {
      throw new NotFoundException(
        'Pedido no encontrado para el webhook de MockPay',
      );
    }

    const payment =
      sale.payments.find((item) => item.reference === input.transactionId) ??
      sale.payments.find((item) => item.provider === MOCKPAY_PROVIDER) ??
      sale.payments[0];

    if (!payment) {
      throw new NotFoundException(
        'Pago no encontrado para el pedido del webhook',
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const locked = await lockSale(tx, sale.id);
      if (!locked) {
        throw new NotFoundException('Pedido no encontrado');
      }

      const current = await tx.sale.findUniqueOrThrow({
        where: { id: sale.id },
        include: { items: true, payments: true },
      });

      const currentPayment =
        current.payments.find((item) => item.id === payment.id) ??
        current.payments[0];

      if (!currentPayment) {
        throw new NotFoundException(
          'Pago no encontrado para el pedido del webhook',
        );
      }

      if (current.status !== SaleStatus.PENDING_PAYMENT) {
        return {
          received: true,
          duplicated:
            current.status === SaleStatus.PAID &&
            currentPayment.status === PaymentStatus.APPROVED,
          ignored: current.status !== SaleStatus.PAID,
          orderCode: current.code,
          paymentStatus: currentPayment.status,
          saleStatus: current.status,
        };
      }

      const nextPaymentStatus = input.approved
        ? PaymentStatus.APPROVED
        : PaymentStatus.REJECTED;

      if (input.approved) {
        const productIds = new Set<string>();

        for (const item of current.items) {
          const change = await deductVariantStock(
            tx,
            item.variantId,
            item.quantity,
          );

          if (!change) {
            throw new ConflictException(
              `Stock insuficiente para ${item.productName}${
                item.size || item.color
                  ? ` (${[item.color, item.size].filter(Boolean).join(', ')})`
                  : ''
              } al confirmar el pago`,
            );
          }

          productIds.add(item.productId);

          await tx.inventoryMovement.create({
            data: {
              productId: item.productId,
              variantId: item.variantId,
              userId: current.customerId,
              saleId: current.id,
              type: InventoryMovementType.SALE,
              quantity: -item.quantity,
              stockBefore: change.stockBefore,
              stockAfter: change.stockAfter,
              unitCost: item.unitCost,
              reference: current.code,
              note: 'Venta online pagada con MockPay (sandbox)',
            },
          });
        }

        for (const productId of productIds) {
          await syncProductStock(tx, productId);
        }
      }

      await tx.payment.update({
        where: { id: currentPayment.id },
        data: {
          status: nextPaymentStatus,
          provider: MOCKPAY_PROVIDER,
          reference: input.transactionId,
          currency: 'USD',
          originalAmount: current.total,
          originalCurrency: current.currency,
          exchangeRate: current.exchangeRate,
          rawPayload: input.raw as Prisma.InputJsonValue,
          paidAt: input.approved ? new Date() : null,
        },
      });

      if (input.approved) {
        await tx.sale.update({
          where: { id: current.id },
          data: { status: SaleStatus.PAID },
        });

        await recordStatusEvent(tx, {
          saleId: current.id,
          fromStatus: SaleStatus.PENDING_PAYMENT,
          toStatus: SaleStatus.PAID,
          userId: current.customerId,
          note: 'Pago confirmado con MockPay (sandbox)',
        });
      }

      return {
        received: true,
        duplicated: false,
        ignored: false,
        orderCode: current.code,
        paymentStatus: nextPaymentStatus,
        saleStatus: input.approved
          ? SaleStatus.PAID
          : SaleStatus.PENDING_PAYMENT,
      };
    });
  }

  private async requestMockpayIntent(
    apiUrl: string,
    secretKey: string,
    amount: number,
    orderCode: string,
  ) {
    let response: Response;

    try {
      response = await fetch(`${apiUrl}/api/v1/payments`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount,
          currency: 'USD',
          metadata: { order_id: orderCode },
        }),
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      throw new BadGatewayException('No se pudo contactar la pasarela MockPay');
    }

    const payload = (await response.json().catch(() => null)) as {
      id_transaccion?: string;
      checkout_url?: string;
    } | null;

    if (!response.ok || !payload?.id_transaccion || !payload?.checkout_url) {
      throw new BadGatewayException(
        `MockPay rechazó la creación del pago (HTTP ${response.status})`,
      );
    }

    return {
      transactionId: payload.id_transaccion,
      checkoutUrl: payload.checkout_url,
      raw: payload as unknown as Prisma.InputJsonValue,
    };
  }

  async findAll(query: QueryPaymentsDto) {
    const where: Prisma.PaymentWhereInput = {};

    if (query.status) {
      where.status = query.status;
    }
    if (query.method) {
      where.method = query.method;
    }
    if (query.from || query.to) {
      where.createdAt = {
        ...(query.from ? { gte: new Date(query.from) } : {}),
        ...(query.to ? { lte: new Date(query.to) } : {}),
      };
    }

    const [items, total] = await this.prisma.$transaction([
      this.prisma.payment.findMany({
        where,
        include: {
          sale: {
            select: {
              id: true,
              code: true,
              total: true,
              currency: true,
              channel: true,
              status: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: query.skip,
        take: query.limit,
      }),
      this.prisma.payment.count({ where }),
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

  async findBySale(saleId: string, user: AuthenticatedUser) {
    const sale = await this.prisma.sale.findUnique({
      where: { id: saleId },
      select: { id: true, customerId: true },
    });

    if (!sale) {
      throw new NotFoundException('Venta no encontrada');
    }

    if (user.role === Role.CUSTOMER && sale.customerId !== user.id) {
      throw new ForbiddenException('El pedido pertenece a otro cliente');
    }

    return this.prisma.payment.findMany({
      where: { saleId },
      orderBy: { createdAt: 'desc' },
    });
  }
}
