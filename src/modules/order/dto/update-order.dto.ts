import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { ORDER_TYPES } from '../order.constants';
import { trimString } from '@common/utils/transform.util';

/** Ubah data header pesanan (pelanggan, meja, tipe order). */
export class UpdateOrderDto {
  @IsOptional()
  @IsString()
  @MinLength(1, { message: 'Nama pelanggan tidak boleh kosong' })
  @MaxLength(255)
  @Transform(trimString)
  customer_name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  @Transform(trimString)
  customer_phone?: string;

  @IsOptional()
  @IsIn(ORDER_TYPES, {
    message: 'type_order harus berupa dine-in, takeaway, atau delivery',
  })
  type_order?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  @Transform(trimString)
  table_number?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(100)
  @Type(() => Number)
  pax?: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(trimString)
  delivery_platform?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  @Transform(trimString)
  notes?: string;
}
