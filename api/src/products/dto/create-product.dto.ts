import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class ProductVariantDto {
  @ApiProperty({ example: 'M', maxLength: 30 })
  @IsString()
  @MinLength(1)
  @MaxLength(30)
  size!: string;

  @ApiProperty({ example: 'Hueso', maxLength: 40 })
  @IsString()
  @MinLength(1)
  @MaxLength(40)
  color!: string;

  @ApiPropertyOptional({ example: '#EDE6DA', maxLength: 9 })
  @IsOptional()
  @IsString()
  @Matches(/^#[0-9A-Fa-f]{6}$/, {
    message: 'colorHex debe tener el formato #RRGGBB',
  })
  colorHex?: string;

  @ApiPropertyOptional({ example: 'POL-001-HU-M', maxLength: 60 })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(60)
  sku?: string;

  @ApiPropertyOptional({ example: 10, default: 0, description: 'Stock inicial' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(99999)
  stock?: number;

  @ApiPropertyOptional({ example: 3, default: 3 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(9999)
  minStock?: number;
}

export class ProductImageDto {
  @ApiProperty({ example: '/images/products/polo-pima-hueso.webp', maxLength: 500 })
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  url!: string;

  @ApiPropertyOptional({ example: 'Polo Pima Hueso de frente', maxLength: 160 })
  @IsOptional()
  @IsString()
  @MaxLength(160)
  alt?: string;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(99)
  position?: number;
}

export class CreateProductDto {
  @ApiProperty({ example: 'POL-001', maxLength: 50 })
  @IsString()
  @MinLength(2)
  @MaxLength(50)
  sku!: string;

  @ApiPropertyOptional({ example: '7501234567890', maxLength: 50 })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  barcode?: string;

  @ApiProperty({ example: 'Polo Pima Hueso', minLength: 3, maxLength: 160 })
  @IsString()
  @MinLength(3)
  @MaxLength(160)
  name!: string;

  @ApiPropertyOptional({ maxLength: 1200 })
  @IsOptional()
  @IsString()
  @MaxLength(1200)
  description?: string;

  @ApiProperty({ example: 79.9, description: 'Precio final en soles (IGV incluido)' })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9_999_999.99)
  price!: number;

  @ApiPropertyOptional({ example: 99.9, description: 'Precio anterior tachado (soles)' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9_999_999.99)
  compareAtPrice?: number | null;

  @ApiPropertyOptional({ example: 32, description: 'Costo en soles' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(9_999_999.99)
  cost?: number;

  @ApiPropertyOptional({ example: 18, description: 'IGV incluido (%)', default: 18 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  taxRate?: number;

  @ApiPropertyOptional({ example: 0, description: 'Umbral de stock mínimo del producto' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(99999)
  minStock?: number;

  @ApiPropertyOptional({ example: 'UNIT', maxLength: 20 })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  unit?: string;

  @ApiPropertyOptional({ example: '/images/products/polo-pima-hueso.webp' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  imageUrl?: string;

  @ApiProperty({ example: 'clx123abc...' })
  @IsString()
  @IsNotEmpty()
  categoryId!: string;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  featured?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({ type: [ProductVariantDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ProductVariantDto)
  variants!: ProductVariantDto[];

  @ApiPropertyOptional({ type: [ProductImageDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductImageDto)
  images?: ProductImageDto[];
}
