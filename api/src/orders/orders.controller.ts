import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Role } from '../generated/prisma/client.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface.js';
import {
  CancelOrderDto,
  CreateOrderDto,
  QueryOrdersDto,
} from './dto/order.dto.js';
import { OrdersService } from './orders.service.js';

@ApiTags('Orders (E-commerce)')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  @Roles(Role.CUSTOMER)
  @ApiOperation({ summary: 'Crear pedido online desde el carrito' })
  create(
    @Body() dto: CreateOrderDto,
    @CurrentUser() user: AuthenticatedUser,
    @Query('sessionId') sessionId?: string,
  ) {
    return this.ordersService.createFromCart(dto, user, sessionId);
  }

  @Get()
  @Roles(Role.ADMIN, Role.CASHIER, Role.WAREHOUSE, Role.CUSTOMER)
  @ApiOperation({
    summary: 'Listar pedidos online (staff ve todos, cliente ve los suyos)',
  })
  findAll(
    @Query() query: QueryOrdersDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ordersService.findAll(query, user);
  }

  @Get('my')
  @ApiOperation({ summary: 'Mis pedidos (usuario autenticado)' })
  findMine(
    @Query() query: QueryOrdersDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ordersService.findMine(query, user);
  }

  @Get(':id')
  @Roles(Role.ADMIN, Role.CASHIER, Role.WAREHOUSE, Role.CUSTOMER)
  @ApiOperation({ summary: 'Detalle de un pedido con línea de tiempo' })
  findOne(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.ordersService.findOne(id, user);
  }

  @Patch(':id/cancel')
  @Roles(Role.ADMIN, Role.CASHIER, Role.WAREHOUSE, Role.CUSTOMER)
  @ApiOperation({
    summary: 'Cancelar pedido (cliente: pendiente o pagado; staff según política)',
  })
  cancel(
    @Param('id') id: string,
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CancelOrderDto,
  ) {
    return this.ordersService.cancel(id, user, dto);
  }
}
