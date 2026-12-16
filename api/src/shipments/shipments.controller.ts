import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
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
import { QueryShipmentsDto, UpdateDeliveryDto } from './dto/shipment.dto.js';
import { ShipmentsService } from './shipments.service.js';

@ApiTags('Shipments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('shipments')
export class ShipmentsController {
  constructor(private readonly shipmentsService: ShipmentsService) {}

  @Get()
  @Roles(Role.ADMIN, Role.CASHIER, Role.WAREHOUSE)
  @ApiOperation({ summary: 'Listar pedidos online para despacho' })
  findAll(@Query() query: QueryShipmentsDto) {
    return this.shipmentsService.findAll(query);
  }

  @Get('order/:orderId')
  @Roles(Role.ADMIN, Role.CASHIER, Role.WAREHOUSE, Role.CUSTOMER)
  @ApiOperation({ summary: 'Ver pedido/envío con su línea de tiempo' })
  findByOrder(
    @Param('orderId') orderId: string,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.shipmentsService.findByOrder(orderId, user);
  }

  @Patch('order/:orderId')
  @Roles(Role.ADMIN, Role.CASHIER, Role.WAREHOUSE)
  @ApiOperation({
    summary: 'Avanzar o cancelar el estado de un pedido (registra evento)',
  })
  updateStatus(
    @Param('orderId') orderId: string,
    @Body() dto: UpdateDeliveryDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.shipmentsService.updateStatus(orderId, dto, user);
  }
}
