import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { DeliveryType, SaleStatus } from '../../generated/prisma/client.js';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';

export const FULFILLMENT_TARGETS = [
  SaleStatus.PREPARING,
  SaleStatus.SHIPPED,
  SaleStatus.DELIVERED,
  SaleStatus.COMPLETED,
  SaleStatus.CANCELLED,
] as const;

export class UpdateDeliveryDto {
  @ApiProperty({ enum: FULFILLMENT_TARGETS })
  @IsIn(FULFILLMENT_TARGETS)
  status!: SaleStatus;

  @ApiPropertyOptional({
    maxLength: 100,
    description: 'Código de seguimiento (obligatorio al pasar a SHIPPED)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  @MinLength(1)
  trackingCode?: string;

  @ApiPropertyOptional({ maxLength: 300, description: 'Nota del cambio de estado' })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  notes?: string;
}

export class QueryShipmentsDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: SaleStatus })
  @IsOptional()
  @IsEnum(SaleStatus)
  status?: SaleStatus;

  @ApiPropertyOptional({ enum: DeliveryType })
  @IsOptional()
  @IsEnum(DeliveryType)
  deliveryType?: DeliveryType;

  @ApiPropertyOptional({ description: 'Busca por código de pedido o cliente' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  search?: string;
}
