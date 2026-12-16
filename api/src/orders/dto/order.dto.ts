import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import {
  DeliveryType,
  PaymentMethod,
  SaleStatus,
} from '../../generated/prisma/client.js';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';

const ONLINE_PAYMENT_METHODS = [
  PaymentMethod.CARD,
  PaymentMethod.TRANSFER,
  PaymentMethod.ONLINE,
];

export class CreateOrderDto {
  @ApiProperty({
    enum: ONLINE_PAYMENT_METHODS,
    description: 'Método de pago online (MockPay sandbox)',
  })
  @IsIn(ONLINE_PAYMENT_METHODS)
  paymentMethod!: PaymentMethod;

  @ApiProperty({ enum: DeliveryType })
  @IsEnum(DeliveryType)
  deliveryType!: DeliveryType;

  @ApiPropertyOptional({
    maxLength: 40,
    description: 'Dirección guardada del cliente (si DELIVERY)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  addressId?: string;

  @ApiPropertyOptional({
    maxLength: 300,
    description: 'Dirección de entrega escrita (alternativa a addressId)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  deliveryAddress?: string;

  @ApiPropertyOptional({ maxLength: 200, description: 'Referencia de entrega' })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  deliveryReference?: string;

  @ApiPropertyOptional({ maxLength: 30, description: 'Teléfono de contacto' })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  contactPhone?: string;

  @ApiPropertyOptional({ maxLength: 300, description: 'Notas del pedido' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  notes?: string;

  @ApiPropertyOptional({ maxLength: 80, description: 'Clave de idempotencia' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  idempotencyKey?: string;
}

export class CancelOrderDto {
  @ApiPropertyOptional({ maxLength: 300, description: 'Motivo de cancelación' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string;
}

export class QueryOrdersDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: SaleStatus })
  @IsOptional()
  @IsEnum(SaleStatus)
  status?: SaleStatus;

  @ApiPropertyOptional({ enum: DeliveryType })
  @IsOptional()
  @IsEnum(DeliveryType)
  deliveryType?: DeliveryType;

  @ApiPropertyOptional({ description: 'Busca por código de pedido, cliente o email' })
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  search?: string;

  @ApiPropertyOptional({ example: '2026-12-08T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({ example: '2026-12-08T23:59:59.999Z' })
  @IsOptional()
  @IsDateString()
  to?: string;
}
