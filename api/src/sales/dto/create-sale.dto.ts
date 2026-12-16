import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { PaymentMethod } from '../../generated/prisma/client.js';
import { CURRENCIES } from '../../common/utils/money.js';
import type { Currency } from '../../common/utils/money.js';

const POS_PAYMENT_METHODS = [
  PaymentMethod.CASH,
  PaymentMethod.CARD,
  PaymentMethod.TRANSFER,
];

export class SaleItemDto {
  @ApiProperty({ example: 'clx123abc...', description: 'ID de la variante talla/color' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  variantId!: string;

  @ApiProperty({ example: 2, minimum: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(999)
  quantity!: number;

  @ApiPropertyOptional({
    example: 5,
    minimum: 0,
    description: 'Descuento en la moneda de la venta aplicado a esta línea',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9_999_999.99)
  discount?: number;
}

export class CreateSaleDto {
  @ApiProperty({ type: [SaleItemDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => SaleItemDto)
  items!: SaleItemDto[];

  @ApiProperty({
    enum: POS_PAYMENT_METHODS,
    description: 'Método de pago del POS',
  })
  @IsIn(POS_PAYMENT_METHODS)
  paymentMethod!: PaymentMethod;

  @ApiPropertyOptional({ description: 'Cliente registrado (opcional)' })
  @IsOptional()
  @IsString()
  @MaxLength(40)
  customerId?: string;

  @ApiPropertyOptional({ example: 'POS-01', default: 'POS-01', maxLength: 30 })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  terminalId?: string;

  @ApiPropertyOptional({
    enum: CURRENCIES,
    default: 'PEN',
    description: 'Moneda de cobro de la venta (precios base en PEN)',
  })
  @IsOptional()
  @IsIn(CURRENCIES)
  currency?: Currency;

  @ApiPropertyOptional({
    example: 100,
    description: 'Efectivo recibido en la moneda de la venta (si es CASH)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9_999_999.99)
  amountReceived?: number;

  @ApiPropertyOptional({ maxLength: 300 })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  notes?: string;

  @ApiPropertyOptional({
    maxLength: 80,
    description: 'Clave de idempotencia para evitar ventas duplicadas',
  })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  idempotencyKey?: string;
}
