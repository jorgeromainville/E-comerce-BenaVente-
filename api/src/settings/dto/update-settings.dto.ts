import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { CURRENCIES } from '../../common/utils/money.js';
import type { Currency } from '../../common/utils/money.js';

export class UpdateSettingsDto {
  @ApiPropertyOptional({ example: 'BenaVente', maxLength: 80 })
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  storeName?: string;

  @ApiPropertyOptional({ enum: CURRENCIES, default: 'PEN' })
  @IsOptional()
  @IsIn(CURRENCIES)
  currency?: Currency;

  @ApiPropertyOptional({
    example: 3.75,
    description: 'Soles por dólar para mostrar precios y cobrar en USD',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0.01)
  @Max(1000)
  exchangeRate?: number;

  @ApiPropertyOptional({ example: 18, description: 'IGV incluido en precios (%)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  taxRate?: number;

  @ApiPropertyOptional({ example: 12, description: 'Costo de envío en soles' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9999)
  shippingCost?: number;

  @ApiPropertyOptional({
    example: 150,
    description: 'Compra mínima en soles para envío gratis',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999999)
  freeShippingThreshold?: number;

  @ApiPropertyOptional({ example: 3, description: 'Umbral por defecto de stock bajo' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(9999)
  lowStockThreshold?: number;

  @ApiPropertyOptional({ example: 'hola@benavente.pe' })
  @IsOptional()
  @IsEmail()
  @MaxLength(120)
  storeEmail?: string;

  @ApiPropertyOptional({ example: '+51 999 888 777', maxLength: 40 })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  storePhone?: string;

  @ApiPropertyOptional({ example: 'Av. Larco 345, Miraflores, Lima', maxLength: 200 })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  pickupAddress?: string;

  @ApiPropertyOptional({ example: '@benavente.pe', maxLength: 80 })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  instagram?: string;
}
