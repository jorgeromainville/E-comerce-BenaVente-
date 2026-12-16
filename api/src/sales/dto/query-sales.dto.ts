import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { SaleChannel, SaleStatus } from '../../generated/prisma/client.js';
import { CURRENCIES } from '../../common/utils/money.js';
import type { Currency } from '../../common/utils/money.js';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';

export class QuerySalesDto extends PaginationQueryDto {
  @ApiPropertyOptional({ enum: SaleChannel })
  @IsOptional()
  @IsEnum(SaleChannel)
  channel?: SaleChannel;

  @ApiPropertyOptional({ enum: SaleStatus })
  @IsOptional()
  @IsEnum(SaleStatus)
  status?: SaleStatus;

  @ApiPropertyOptional({ enum: CURRENCIES })
  @IsOptional()
  @IsIn(CURRENCIES)
  currency?: Currency;

  @ApiPropertyOptional({ description: 'Busca por código de venta' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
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
