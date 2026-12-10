import {
  IsArray,
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { DecryptId } from '@common/decorators/transform-decrypt-id.decorator';
import { ProductVariantDto } from './product-variant.dto';
import { trimString } from '@common/utils/transform.util';

export class UpdateProductDto {
  @IsOptional()
  @IsString()
  @MaxLength(255)
  @Transform(trimString)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(trimString)
  sku?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  @Transform(trimString)
  description?: string;

  @IsOptional()
  @DecryptId()
  @IsInt({ message: 'category_id tidak valid' })
  category_id?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  low_stock_threshold?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductVariantDto)
  variants?: ProductVariantDto[];

  @IsOptional()
  @IsInt()
  @Min(0, { message: 'Stok minimal adalah 0' })
  @Type(() => Number)
  stock?: number;

  @IsOptional()
  @IsBoolean()
  @Type(() => Boolean)
  is_active?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Transform(trimString)
  image_url?: string;
}
