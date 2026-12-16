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
import { AdjustInventoryDto } from './dto/adjust-inventory.dto.js';
import { QueryInventoryMovementsDto } from './dto/query-inventory-movements.dto.js';
import { ReleaseStockDto, ReserveStockDto } from './dto/reserve-stock.dto.js';
import { InventoryService } from './inventory.service.js';

@ApiTags('Inventory')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get('movements')
  @Roles(Role.ADMIN, Role.WAREHOUSE)
  @ApiOperation({ summary: 'Historial de movimientos por variante' })
  findAll(@Query() query: QueryInventoryMovementsDto) {
    return this.inventoryService.findAll(query);
  }

  @Get('kardex/:productId')
  @Roles(Role.ADMIN, Role.WAREHOUSE)
  @ApiOperation({ summary: 'Kárdex de un producto con sus variantes' })
  getKardex(
    @Param('productId') productId: string,
    @Query() query: QueryInventoryMovementsDto,
  ) {
    return this.inventoryService.getKardex(productId, query);
  }

  @Get('low-stock')
  @Roles(Role.ADMIN, Role.WAREHOUSE, Role.CASHIER)
  @ApiOperation({ summary: 'Variantes con stock bajo o agotadas' })
  getLowStock() {
    return this.inventoryService.getLowStock();
  }

  @Post(':productId/adjust')
  @Roles(Role.ADMIN, Role.WAREHOUSE)
  @ApiOperation({
    summary: 'Ajuste de inventario por variante (compra, devolución, ajuste)',
  })
  adjust(
    @Param('productId') productId: string,
    @Body() dto: AdjustInventoryDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.inventoryService.adjust(productId, dto, user);
  }

  @Post('reserve')
  @Roles(Role.ADMIN, Role.CASHIER, Role.WAREHOUSE)
  @ApiOperation({ summary: 'Reservar stock de una variante' })
  reserve(
    @Body() dto: ReserveStockDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.inventoryService.reserve(dto, user);
  }

  @Patch('variants/:variantId/release')
  @Roles(Role.ADMIN, Role.CASHIER, Role.WAREHOUSE)
  @ApiOperation({ summary: 'Liberar reserva de stock de una variante' })
  release(
    @Param('variantId') variantId: string,
    @Body() dto: ReleaseStockDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return this.inventoryService.release(variantId, dto, user);
  }
}
