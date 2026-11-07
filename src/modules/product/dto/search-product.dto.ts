import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { DecryptId } from '@common/decorators/transform-decrypt-id.decorator';
import { trimString, toBoolean } from '@common/utils/transform.util';

export class SearchProductDto {
  /** Cari berdasarkan nama atau SKU. */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(trimString)
  search?: string;

  @IsOptional()
  @DecryptId()
  @IsInt({ message: 'category_id tidak valid' })
  category_id?: number;

  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  active_only?: boolean;
}
