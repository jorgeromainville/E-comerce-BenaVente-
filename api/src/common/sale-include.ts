import { Prisma } from '../generated/prisma/client.js';

export const SALE_ITEM_INCLUDE = {
  product: {
    select: {
      id: true,
      sku: true,
      name: true,
      slug: true,
      imageUrl: true,
    },
  },
  variant: {
    select: {
      id: true,
      size: true,
      color: true,
      colorHex: true,
      sku: true,
    },
  },
} satisfies Prisma.SaleItemInclude;

export const SALE_DETAIL_INCLUDE = {
  items: {
    include: SALE_ITEM_INCLUDE,
    orderBy: { id: 'asc' },
  },
  payments: { orderBy: { createdAt: 'desc' } },
  statusEvents: {
    orderBy: { createdAt: 'asc' },
    include: {
      user: { select: { id: true, fullName: true, role: true } },
    },
  },
  customer: {
    select: { id: true, fullName: true, email: true, phone: true },
  },
  cashier: {
    select: { id: true, fullName: true, email: true },
  },
  cashSession: {
    select: { id: true, terminalId: true, status: true },
  },
} satisfies Prisma.SaleInclude;

export const SALE_LIST_INCLUDE = {
  items: { include: SALE_ITEM_INCLUDE },
  payments: { orderBy: { createdAt: 'desc' } },
  customer: {
    select: { id: true, fullName: true, email: true, phone: true },
  },
  cashier: {
    select: { id: true, fullName: true, email: true },
  },
} satisfies Prisma.SaleInclude;

export type SaleDetail = Prisma.SaleGetPayload<{
  include: typeof SALE_DETAIL_INCLUDE;
}>;

export type SaleListItem = Prisma.SaleGetPayload<{
  include: typeof SALE_LIST_INCLUDE;
}>;
