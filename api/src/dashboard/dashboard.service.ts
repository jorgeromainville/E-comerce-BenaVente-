import { Injectable } from '@nestjs/common';
import {
  Role,
  SaleChannel,
  SaleStatus,
} from '../generated/prisma/client.js';
import { SALE_LIST_INCLUDE } from '../common/sale-include.js';
import { round2 } from '../common/utils/money.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

const LIMA_OFFSET_MS = 5 * 60 * 60 * 1000; // Perú (UTC-5) sin horario de verano

const REVENUE_STATUSES: SaleStatus[] = [
  SaleStatus.PAID,
  SaleStatus.PREPARING,
  SaleStatus.SHIPPED,
  SaleStatus.DELIVERED,
  SaleStatus.COMPLETED,
];

const PENDING_ORDER_STATUSES: SaleStatus[] = [
  SaleStatus.PENDING_PAYMENT,
  SaleStatus.PAID,
  SaleStatus.PREPARING,
  SaleStatus.SHIPPED,
];

function limaStartOfDay(date: Date): Date {
  const shifted = new Date(date.getTime() - LIMA_OFFSET_MS);
  shifted.setUTCHours(0, 0, 0, 0);
  return new Date(shifted.getTime() + LIMA_OFFSET_MS);
}

function limaStartOfMonth(date: Date): Date {
  const shifted = new Date(date.getTime() - LIMA_OFFSET_MS);
  shifted.setUTCDate(1);
  shifted.setUTCHours(0, 0, 0, 0);
  return new Date(shifted.getTime() + LIMA_OFFSET_MS);
}

function limaDateKey(date: Date): string {
  const shifted = new Date(date.getTime() - LIMA_OFFSET_MS);
  return shifted.toISOString().slice(0, 10);
}

function toPen(
  total: unknown,
  currency: string,
  exchangeRate: unknown,
): number {
  const amount = Number(total);
  if (currency === 'USD') {
    return round2(amount * Number(exchangeRate || 1));
  }
  return round2(amount);
}

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly inventoryService: InventoryService,
  ) {}

  async getStats() {
    const now = new Date();
    const todayStart = limaStartOfDay(now);
    const monthStart = limaStartOfMonth(now);
    const sevenDaysStart = new Date(todayStart.getTime() - 6 * 24 * 60 * 60 * 1000);
    const rangeStart = new Date(
      Math.min(todayStart.getTime(), monthStart.getTime(), sevenDaysStart.getTime()),
    );

    const [
      revenueSales,
      todayOrdersCount,
      pendingOrders,
      pendingPaymentOrders,
      deliveredOrders,
      activeProducts,
      customersCount,
      recentOrders,
      recentSales,
      lowStock,
      ordersByStatus,
    ] = await Promise.all([
      this.prisma.sale.findMany({
        where: {
          status: { in: REVENUE_STATUSES },
          createdAt: { gte: rangeStart },
        },
        select: {
          total: true,
          currency: true,
          exchangeRate: true,
          createdAt: true,
          channel: true,
        },
      }),
      this.prisma.sale.count({
        where: {
          channel: SaleChannel.ONLINE,
          createdAt: { gte: todayStart },
        },
      }),
      this.prisma.sale.count({
        where: {
          channel: SaleChannel.ONLINE,
          status: { in: PENDING_ORDER_STATUSES },
        },
      }),
      this.prisma.sale.count({
        where: {
          channel: SaleChannel.ONLINE,
          status: SaleStatus.PENDING_PAYMENT,
        },
      }),
      this.prisma.sale.count({
        where: {
          channel: SaleChannel.ONLINE,
          status: { in: [SaleStatus.DELIVERED, SaleStatus.COMPLETED] },
        },
      }),
      this.prisma.product.count({ where: { isActive: true } }),
      this.prisma.user.count({
        where: { role: Role.CUSTOMER, isActive: true },
      }),
      this.prisma.sale.findMany({
        where: { channel: SaleChannel.ONLINE },
        include: SALE_LIST_INCLUDE,
        orderBy: { createdAt: 'desc' },
        take: 6,
      }),
      this.prisma.sale.findMany({
        where: { channel: SaleChannel.POS },
        select: {
          id: true,
          code: true,
          total: true,
          currency: true,
          status: true,
          createdAt: true,
          customer: { select: { fullName: true } },
          cashier: { select: { fullName: true } },
          items: { select: { productName: true, quantity: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      }),
      this.inventoryService.getLowStock(),
      this.prisma.sale.groupBy({
        by: ['status'],
        where: { channel: SaleChannel.ONLINE },
        _count: { _all: true },
      }),
    ]);

    let revenueTodayPEN = 0;
    let revenueMonthPEN = 0;
    let salesTodayCount = 0;
    const salesByDayMap = new Map<string, { date: string; revenuePEN: number; count: number }>();

    for (let i = 0; i < 7; i += 1) {
      const day = new Date(sevenDaysStart.getTime() + i * 24 * 60 * 60 * 1000);
      const key = limaDateKey(day);
      salesByDayMap.set(key, { date: key, revenuePEN: 0, count: 0 });
    }

    for (const sale of revenueSales) {
      const amountPEN = toPen(sale.total, sale.currency, sale.exchangeRate);
      const created = new Date(sale.createdAt);

      if (created >= monthStart) {
        revenueMonthPEN = round2(revenueMonthPEN + amountPEN);
      }

      if (created >= todayStart) {
        revenueTodayPEN = round2(revenueTodayPEN + amountPEN);
        salesTodayCount += 1;
      }

      const key = limaDateKey(created);
      const bucket = salesByDayMap.get(key);
      if (bucket) {
        bucket.revenuePEN = round2(bucket.revenuePEN + amountPEN);
        bucket.count += 1;
      }
    }

    const ordersByStatusMap: Record<string, number> = {};
    for (const row of ordersByStatus) {
      ordersByStatusMap[row.status] = row._count._all;
    }

    return {
      generatedAt: now.toISOString(),
      kpis: {
        revenueTodayPEN,
        revenueMonthPEN,
        salesTodayCount,
        todayOrdersCount,
        pendingOrders,
        pendingPaymentOrders,
        deliveredOrders,
        lowStockCount: lowStock.length,
        activeProducts,
        customersCount,
      },
      ordersByStatus: ordersByStatusMap,
      salesByDay: Array.from(salesByDayMap.values()),
      lowStock: lowStock.slice(0, 8),
      recentOrders,
      recentSales,
    };
  }
}
