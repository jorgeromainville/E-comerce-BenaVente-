import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  DeliveryType,
  Prisma,
  Role,
  SaleChannel,
  SaleStatus,
} from '../generated/prisma/client.js';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';
import { SALE_DETAIL_INCLUDE } from '../common/sale-include.js';
import {
  advanceSaleInTx,
  cancelSaleInTx,
} from '../common/utils/sale-transitions.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { QueryShipmentsDto, UpdateDeliveryDto } from './dto/shipment.dto.js';

@Injectable()
export class ShipmentsService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(query: QueryShipmentsDto) {
    const where: Prisma.SaleWhereInput = {
      channel: SaleChannel.ONLINE,
      deliveryType: query.deliveryType ?? { not: DeliveryType.PICKUP },
    };

    if (query.status) {
      where.status = query.status;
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
      ];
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

  async findByOrder(orderId: string, user: AuthenticatedUser) {
    const order = await this.prisma.sale.findUnique({
      where: { id: orderId },
      include: SALE_DETAIL_INCLUDE,
    });

    if (!order || order.channel !== SaleChannel.ONLINE) {
      throw new NotFoundException('Pedido online no encontrado');
    }

    if (user.role === Role.CUSTOMER && order.customerId !== user.id) {
      throw new ForbiddenException('El pedido pertenece a otro cliente');
    }

    return order;
  }

  async updateStatus(
    orderId: string,
    dto: UpdateDeliveryDto,
    user: AuthenticatedUser,
  ) {
    const order = await this.prisma.sale.findUnique({
      where: { id: orderId },
      select: { id: true, channel: true },
    });

    if (!order || order.channel !== SaleChannel.ONLINE) {
      throw new NotFoundException('Pedido online no encontrado');
    }

    const actor = { id: user.id, role: user.role };

    if (dto.status === SaleStatus.CANCELLED) {
      return this.prisma.$transaction(async (tx) => {
        await cancelSaleInTx(
          tx,
          orderId,
          actor,
          dto.notes,
          'Cancelado por la tienda',
        );
        return tx.sale.findUniqueOrThrow({
          where: { id: orderId },
          include: SALE_DETAIL_INCLUDE,
        });
      });
    }

    return this.prisma.$transaction(async (tx) => {
      await advanceSaleInTx(tx, orderId, dto.status, actor, {
        note: dto.notes,
        trackingCode: dto.trackingCode,
      });
      return tx.sale.findUniqueOrThrow({
        where: { id: orderId },
        include: SALE_DETAIL_INCLUDE,
      });
    });
  }
}
