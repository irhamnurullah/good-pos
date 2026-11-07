import {
  IsBoolean,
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
import { trimString } from '@common/utils/transform.util';

export class UpdateTenantDto {
  @IsOptional()
  @IsString()
  @MinLength(1, { message: 'Nama usaha tidak boleh kosong' })
  @MaxLength(255)
  @Transform(trimString)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  @Transform(trimString)
  initials?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Transform(trimString)
  address?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  @Transform(trimString)
  phone_number?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Transform(trimString)
  logo_url?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  @Transform(trimString)
  receipt_footer?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  @Type(() => Number)
  tax_percent?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100)
  @Type(() => Number)
  service_charge_percent?: number;

  @IsOptional()
  @IsBoolean()
  service_dine_in_only?: boolean;

  @IsOptional()
  @IsIn([0, 1, 50, 100, 500, 1000], {
    message: 'rounding_unit harus salah satu dari 0, 1, 50, 100, 500, 1000',
  })
  @Type(() => Number)
  rounding_unit?: number;
}
