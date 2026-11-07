import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { trimString } from '@common/utils/transform.util';

export class AdjustStockDto {
  /**
   * `add`: tambah/kurangi stok sebesar `qty` (boleh negatif).
   * `set`: tetapkan stok menjadi `qty` (hasil stock opname).
   */
  @IsNotEmpty()
  @IsIn(['add', 'set'], { message: 'mode harus add atau set' })
  mode: 'add' | 'set';

  @IsNotEmpty({ message: 'qty wajib diisi' })
  @IsInt({ message: 'qty harus bilangan bulat' })
  @Type(() => Number)
  qty: number;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  @Transform(trimString)
  note?: string;
}

export class SetThresholdDto {
  @IsInt()
  @Min(0)
  @Type(() => Number)
  low_stock_threshold: number;
}
