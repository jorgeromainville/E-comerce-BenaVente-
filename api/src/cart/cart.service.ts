import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AddToCartDto, UpdateCartItemDto } from './dto/cart.dto.js';

const CART_INCLUDE = {
  items: {
    orderBy: { createdAt: 'asc' },
    include: {
      variant: {
        include: {
          product: {
            select: {
              id: true,
              sku: true,
              name: true,
              slug: true,
              price: true,
              compareAtPrice: true,
              imageUrl: true,
              isActive: true,
              category: { select: { id: true, name: true, slug: true } },
            },
          },
        },
      },
    },
  },
} satisfies Prisma.CartInclude;

type CartWithItems = Prisma.CartGetPayload<{ include: typeof CART_INCLUDE }>;

function availableUnits(variant: { stock: number; reservedStock: number }): number {
  return Math.max(variant.stock - variant.reservedStock, 0);
}

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  private async getOrCreateCart(
    user: AuthenticatedUser | null,
    sessionId?: string,
  ): Promise<CartWithItems> {
    if (user) {
      const existing = await this.prisma.cart.findUnique({
        where: { userId: user.id },
        include: CART_INCLUDE,
      });
      if (existing) return existing;

      return this.prisma.cart.create({
        data: { userId: user.id },
        include: CART_INCLUDE,
      });
    }

    if (!sessionId?.trim()) {
      throw new BadRequestException(
        'Se requiere sessionId para carritos anónimos',
      );
    }

    const cleanSessionId = sessionId.trim();

    const existing = await this.prisma.cart.findUnique({
      where: { sessionId: cleanSessionId },
      include: CART_INCLUDE,
    });
    if (existing) return existing;

    return this.prisma.cart.create({
      data: { sessionId: cleanSessionId },
      include: CART_INCLUDE,
    });
  }

  async getCart(user: AuthenticatedUser | null, sessionId?: string) {
    return this.getOrCreateCart(user, sessionId);
  }

  private async findSellableVariant(variantId: string) {
    const variant = await this.prisma.productVariant.findFirst({
      where: {
        id: variantId,
        isActive: true,
        product: { isActive: true },
      },
      include: {
        product: { select: { id: true, name: true, isActive: true } },
      },
    });

    if (!variant) {
      throw new NotFoundException(
        'La variante no existe o el producto no está disponible',
      );
    }

    return variant;
  }

  async addItem(
    user: AuthenticatedUser | null,
    dto: AddToCartDto,
    sessionId?: string,
  ) {
    const cart = await this.getOrCreateCart(user, sessionId);
    const variant = await this.findSellableVariant(dto.variantId);

    const existingItem = await this.prisma.cartItem.findUnique({
      where: {
        cartId_variantId: { cartId: cart.id, variantId: variant.id },
      },
    });

    const newQuantity = (existingItem?.quantity ?? 0) + dto.quantity;
    const available = availableUnits(variant);

    if (newQuantity > available) {
      throw new BadRequestException(
        available > 0
          ? `Solo hay ${available} unidad(es) disponibles de ${variant.product.name} (${variant.color}, ${variant.size})`
          : `${variant.product.name} (${variant.color}, ${variant.size}) está agotado`,
      );
    }

    await this.prisma.cartItem.upsert({
      where: {
        cartId_variantId: { cartId: cart.id, variantId: variant.id },
      },
      update: { quantity: newQuantity },
      create: {
        cartId: cart.id,
        variantId: variant.id,
        quantity: dto.quantity,
      },
    });

    return this.getCart(user, sessionId);
  }

  async updateItem(
    user: AuthenticatedUser | null,
    variantId: string,
    dto: UpdateCartItemDto,
    sessionId?: string,
  ) {
    const cart = await this.getOrCreateCart(user, sessionId);

    const item = await this.prisma.cartItem.findUnique({
      where: { cartId_variantId: { cartId: cart.id, variantId } },
    });

    if (!item) {
      throw new NotFoundException('La variante no está en el carrito');
    }

    const variant = await this.findSellableVariant(variantId);
    const available = availableUnits(variant);

    if (dto.quantity > available) {
      throw new BadRequestException(
        available > 0
          ? `Solo hay ${available} unidad(es) disponibles de ${variant.product.name}`
          : `${variant.product.name} está agotado`,
      );
    }

    await this.prisma.cartItem.update({
      where: { id: item.id },
      data: { quantity: dto.quantity },
    });

    return this.getCart(user, sessionId);
  }

  async removeItem(
    user: AuthenticatedUser | null,
    variantId: string,
    sessionId?: string,
  ) {
    const cart = await this.getOrCreateCart(user, sessionId);

    await this.prisma.cartItem.deleteMany({
      where: { cartId: cart.id, variantId },
    });

    return this.getCart(user, sessionId);
  }

  async clearCart(user: AuthenticatedUser | null, sessionId?: string) {
    const cart = await this.getOrCreateCart(user, sessionId);
    await this.prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    return this.getCart(user, sessionId);
  }

  async mergeCarts(user: AuthenticatedUser, sessionId: string) {
    const anonCart = await this.prisma.cart.findUnique({
      where: { sessionId: sessionId.trim() },
      include: { items: true },
    });

    if (!anonCart || anonCart.items.length === 0) {
      if (anonCart) {
        await this.prisma.cart.delete({ where: { id: anonCart.id } });
      }
      return { merged: 0, cart: await this.getCart(user) };
    }

    const userCart = await this.getOrCreateCart(user);
    let merged = 0;

    for (const item of anonCart.items) {
      const variant = await this.prisma.productVariant.findFirst({
        where: {
          id: item.variantId,
          isActive: true,
          product: { isActive: true },
        },
        select: { id: true, stock: true, reservedStock: true },
      });

      if (!variant) continue;

      const available = availableUnits(variant);
      if (available <= 0) continue;

      const existing = await this.prisma.cartItem.findUnique({
        where: {
          cartId_variantId: {
            cartId: userCart.id,
            variantId: item.variantId,
          },
        },
      });

      const newQuantity = Math.min(
        (existing?.quantity ?? 0) + item.quantity,
        available,
      );

      if (newQuantity <= 0) continue;

      if (existing) {
        await this.prisma.cartItem.update({
          where: { id: existing.id },
          data: { quantity: newQuantity },
        });
      } else {
        await this.prisma.cartItem.create({
          data: {
            cartId: userCart.id,
            variantId: item.variantId,
            quantity: newQuantity,
          },
        });
      }
      merged += 1;
    }

    await this.prisma.cart.delete({ where: { id: anonCart.id } });

    return { merged, cart: await this.getCart(user) };
  }
}
