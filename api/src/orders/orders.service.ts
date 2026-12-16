import { randomInt } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DeliveryType,
  PaymentStatus,
  Prisma,
  Role,
  SaleChannel,
  SaleStatus,
} from '../generated/prisma/client.js';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';
import {
  SALE_DETAIL_INCLUDE,
  SALE_LIST_INCLUDE,
} from '../common/sale-include.js';
import { round2 } from '../common/utils/money.js';
import type { Currency } from '../common/utils/money.js';
import {
  calculateShippingCost,
  priceOrderLine,
  summarizeSaleLines,
} from '../common/utils/order-pricing.js';
import { cancelSaleInTx } from '../common/utils/sale-transitions.js';
import { CartService } from '../cart/cart.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { SettingsService } from '../settings/settings.service.js';
import { formatAddress } from '../addresses/addresses.service.js';
import {
  CancelOrderDto,
  CreateOrderDto,
  QueryOrdersDto,
} from './dto/order.dto.js';

function buildOrderCode(): string {
  const stamp = Date.now().toString(36).toUpperCase();
  return `ORD-${stamp}-${randomInt(100, 1000)}`;
}

interface OrderLine {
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

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cartService: CartService,
    private readonly settingsService: SettingsService,
  ) {}

  async createFromCart(
    dto: CreateOrderDto,
    user: AuthenticatedUser,
    sessionId?: string,
  ) {
    const idempotencyKey = dto.idempotencyKey?.trim() || null;

    if (idempotencyKey) {
      const existing = await this.prisma.sale.findUnique({
        where: { idempotencyKey },
        include: SALE_DETAIL_INCLUDE,
      });

      if (existing) {
        if (existing.customerId !== user.id) {
          throw new ConflictException('La clave de idempotencia ya fue utilizada');
        }
        return existing;
      }
    }

    const cart = await this.cartService.getCart(user, sessionId);

    if (!cart.items.length) {
      throw new BadRequestException('El carrito está vacío');
    }

    const settings = await this.settingsService.getSettings();
    const saleCurrency: Currency = settings.currency;
    const exchangeRate = settings.exchangeRate;

    if (dto.deliveryType === DeliveryType.DELIVERY && !dto.addressId && !dto.deliveryAddress?.trim()) {
      throw new BadRequestException(
        'La dirección de entrega es obligatoria para envío a domicilio',
      );
    }

    let deliveryAddress: string | null = null;
    let deliveryReference: string | null = dto.deliveryReference?.trim() || null;
    let contactPhone: string | undefined = dto.contactPhone?.trim() || undefined;

    if (dto.deliveryType === DeliveryType.DELIVERY) {
      if (dto.addressId) {
        const address = await this.prisma.address.findFirst({
          where: { id: dto.addressId, userId: user.id },
        });

        if (!address) {
          throw new BadRequestException('La dirección seleccionada no existe');
        }

        deliveryAddress = formatAddress(address);
        deliveryReference = deliveryReference ?? address.reference ?? null;
        contactPhone = contactPhone ?? address.phone ?? undefined;
      } else {
        deliveryAddress = dto.deliveryAddress!.trim();
      }
    }

    if (!contactPhone) {
      const account = await this.prisma.user.findUnique({
        where: { id: user.id },
        select: { phone: true },
      });
      contactPhone = account?.phone ?? undefined;
    }

    try {
      return await this.prisma.$transaction(async (tx) => {
        const freshCart = await tx.cart.findUnique({
          where: { id: cart.id },
          include: {
            items: {
              include: {
                variant: {
                  include: {
                    product: true,
                  },
                },
              },
            },
          },
        });

        if (!freshCart || freshCart.items.length === 0) {
          throw new BadRequestException('El carrito está vacío');
        }

        const lines: OrderLine[] = [];

        for (const item of freshCart.items) {
          const { variant } = item;
          const product = variant.product;

          if (!product.isActive || !variant.isActive) {
            throw new BadRequestException(
              `${product.name} (${variant.color}, ${variant.size}) ya no está disponible`,
            );
          }

          const available = Math.max(variant.stock - variant.reservedStock, 0);
          if (item.quantity > available) {
            throw new BadRequestException(
              available > 0
                ? `Stock insuficiente para ${product.name} (${variant.color}, ${variant.size}): quedan ${available}`
                : `${product.name} (${variant.color}, ${variant.size}) está agotado`,
            );
          }

          const taxRate = Number(product.taxRate);
          const priced = priceOrderLine(
            {
              unitPricePen: Number(product.price),
              quantity: item.quantity,
              taxRate,
            },
            saleCurrency,
            exchangeRate,
          );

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

        const totals = summarizeSaleLines(lines);
        const { subtotal, taxTotal, discountTotal } = totals;

        const shippingCost = calculateShippingCost({
          deliveryType: dto.deliveryType,
          subtotal: totals.total,
          currency: saleCurrency,
          exchangeRate,
          shippingCostPen: settings.shippingCost,
          freeShippingThresholdPen: settings.freeShippingThreshold,
        });

        const total = round2(totals.total + shippingCost);

        const sale = await tx.sale.create({
          data: {
            code: buildOrderCode(),
            channel: SaleChannel.ONLINE,
            status: SaleStatus.PENDING_PAYMENT,
            customerId: user.id,
            currency: saleCurrency,
            exchangeRate,
            subtotal,
            taxTotal,
            discountTotal,
            shippingCost,
            total,
            paymentMethod: dto.paymentMethod,
            deliveryType: dto.deliveryType,
            deliveryAddress,
            deliveryReference,
            contactPhone: contactPhone ?? null,
            notes: dto.notes?.trim() || null,
            idempotencyKey,
            items: {
              create: lines.map((line) => ({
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
              })),
            },
            payments: {
              create: {
                method: dto.paymentMethod,
                status: PaymentStatus.PENDING,
                amount: total,
                currency: saleCurrency,
                originalAmount: total,
                originalCurrency: saleCurrency,
                exchangeRate,
              },
            },
            statusEvents: {
              create: {
                fromStatus: null,
                toStatus: SaleStatus.PENDING_PAYMENT,
                userId: user.id,
                note: 'Pedido creado, pendiente de pago',
              },
            },
          },
        });

        await tx.cartItem.deleteMany({ where: { cartId: freshCart.id } });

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
        if (existing) return existing;
      }
      throw error;
    }
  }

  async findAll(query: QueryOrdersDto, user: AuthenticatedUser) {
    return this.findAllWithCustomerFilter(query, user.role === Role.CUSTOMER ? user.id : undefined);
  }

  async findMine(query: QueryOrdersDto, user: AuthenticatedUser) {
    return this.findAllWithCustomerFilter(query, user.id);
  }

  private async findAllWithCustomerFilter(
    query: QueryOrdersDto,
    customerId?: string,
  ) {
    const where: Prisma.SaleWhereInput = {
      channel: SaleChannel.ONLINE,
      ...(customerId ? { customerId } : {}),
    };

    if (query.status) {
      where.status = query.status;
    }
    if (query.deliveryType) {
      where.deliveryType = query.deliveryType;
    }
    if (query.search?.trim()) {
      const search = query.search.trim();
      where.OR = [
        { code: { contains: search, mode: 'insensitive' } },
        {
          customer: {
            is: { fullName: { contains: search, mode: 'insensitive' } },
          },
        },
        {
          customer: {
            is: { email: { contains: search, mode: 'insensitive' } },
          },
        },
      ];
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
        include: SALE_LIST_INCLUDE,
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
    const order = await this.prisma.sale.findUnique({
      where: { id },
      include: SALE_DETAIL_INCLUDE,
    });

    if (!order || order.channel !== SaleChannel.ONLINE) {
      throw new NotFoundException('Pedido no encontrado');
    }

    if (user.role === Role.CUSTOMER && order.customerId !== user.id) {
      throw new ForbiddenException('El pedido pertenece a otro cliente');
    }

    return order;
  }

  async cancel(
    id: string,
    user: AuthenticatedUser,
    dto: CancelOrderDto = {},
  ) {
    await this.findOne(id, user);

    return this.prisma.$transaction(async (tx) => {
      await cancelSaleInTx(
        tx,
        id,
        { id: user.id, role: user.role },
        dto.reason,
        user.role === Role.CUSTOMER
          ? 'Cancelado por el cliente'
          : 'Cancelado por la tienda',
      );

      return tx.sale.findUniqueOrThrow({
        where: { id },
        include: SALE_DETAIL_INCLUDE,
      });
    });
  }
}
