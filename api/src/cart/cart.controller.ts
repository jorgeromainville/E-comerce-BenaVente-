import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { OptionalJwtAuthGuard } from '../auth/guards/optional-jwt-auth.guard.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';
import { AddToCartDto, UpdateCartItemDto } from './dto/cart.dto.js';
import { CartService } from './cart.service.js';

@ApiTags('Cart')
@UseGuards(OptionalJwtAuthGuard)
@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Ver carrito (usuario autenticado o sesión anónima)' })
  getCart(
    @CurrentUser() user: AuthenticatedUser | null,
    @Query('sessionId') sessionId?: string,
  ) {
    return this.cartService.getCart(user, sessionId);
  }

  @Post('items')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Agregar una variante al carrito' })
  addItem(
    @CurrentUser() user: AuthenticatedUser | null,
    @Body() dto: AddToCartDto,
    @Query('sessionId') sessionId?: string,
  ) {
    return this.cartService.addItem(user, dto, sessionId);
  }

  @Patch('items/:variantId')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Actualizar cantidad de una variante del carrito' })
  updateItem(
    @CurrentUser() user: AuthenticatedUser | null,
    @Param('variantId') variantId: string,
    @Body() dto: UpdateCartItemDto,
    @Query('sessionId') sessionId?: string,
  ) {
    return this.cartService.updateItem(user, variantId, dto, sessionId);
  }

  @Delete('items/:variantId')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Quitar una variante del carrito' })
  removeItem(
    @CurrentUser() user: AuthenticatedUser | null,
    @Param('variantId') variantId: string,
    @Query('sessionId') sessionId?: string,
  ) {
    return this.cartService.removeItem(user, variantId, sessionId);
  }

  @Delete()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Vaciar carrito' })
  clearCart(
    @CurrentUser() user: AuthenticatedUser | null,
    @Query('sessionId') sessionId?: string,
  ) {
    return this.cartService.clearCart(user, sessionId);
  }

  @Post('merge')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Fusionar carrito anónimo al iniciar sesión' })
  mergeCarts(
    @CurrentUser() user: AuthenticatedUser,
    @Query('sessionId') sessionId: string,
  ) {
    return this.cartService.mergeCarts(user, sessionId);
  }
}
