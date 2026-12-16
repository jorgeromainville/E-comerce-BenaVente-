import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  NotEquals,
} from 'class-validator';
import { InventoryMovementType } from '../../generated/prisma/client.js';

const MANUAL_ADJUST_TYPES = [
  InventoryMovementType.PURCHASE,
  InventoryMovementType.ADJUSTMENT,
  InventoryMovementType.RETURN,
];

export class AdjustInventoryDto {
  @ApiProperty({ example: 'clx123abc...', description: 'ID de la variante' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  variantId!: string;

  @ApiProperty({ enum: MANUAL_ADJUST_TYPES })
  @IsEnum(MANUAL_ADJUST_TYPES)
  type!: InventoryMovementType;

  @ApiProperty({
    example: 10,
    minimum: -99999,
    maximum: 99999,
    description:
      'Cantidad firmada: positiva para compras/devoluciones; en ajustes puede ser negativa',
  })
  @Type(() => Number)
  @IsInt()
  @NotEquals(0)
  @Min(-99999)
  @Max(99999)
  quantity!: number;

  @ApiPropertyOptional({ example: 32, minimum: 0, description: 'Costo unitario en soles' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9_999_999.99)
  unitCost?: number;

  @ApiPropertyOptional({ maxLength: 300 })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  note?: string;

  @ApiPropertyOptional({ maxLength: 80, description: 'Clave de idempotencia' })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  idempotencyKey?: string;
}
