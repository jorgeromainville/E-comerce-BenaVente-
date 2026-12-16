import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { InventoryMovementType } from '../../generated/prisma/client.js';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';

export class QueryInventoryMovementsDto extends PaginationQueryDto {
  @ApiPropertyOptional({ example: 'clx123abc...', maxLength: 40 })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  productId?: string;

  @ApiPropertyOptional({ example: 'clx123abc...', maxLength: 40 })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  variantId?: string;

  @ApiPropertyOptional({ enum: InventoryMovementType })
  @IsOptional()
  @IsEnum(InventoryMovementType)
  type?: InventoryMovementType;

  @ApiPropertyOptional({ example: '2026-12-08T00:00:00.000Z' })
  @IsOptional()
  @IsDateString()
  from?: string;

  @ApiPropertyOptional({ example: '2026-12-08T23:59:59.999Z' })
  @IsOptional()
  @IsDateString()
  to?: string;
}
