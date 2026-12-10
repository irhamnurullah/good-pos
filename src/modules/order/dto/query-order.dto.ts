import {
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import {
  ORDER_STATUSES,
  ORDER_TYPES,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
} from '../order.constants';
import { trimString } from '@common/utils/transform.util';

export class QueryOrderDto {
  @IsOptional()
  @IsIn(ORDER_STATUSES, { message: 'status tidak valid' })
  status?: string;

  /** Satu tanggal (yyyy-mm-dd). Diabaikan bila from/to diisi. */
  @IsOptional()
  @IsDateString({}, { message: 'Format tanggal harus yyyy-mm-dd' })
  date?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Format from harus yyyy-mm-dd' })
  from?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Format to harus yyyy-mm-dd' })
  to?: string;

  /** Cari nomor invoice atau nama pelanggan. */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(trimString)
  search?: string;

  @IsOptional()
  @IsIn(PAYMENT_STATUSES, { message: 'payment_status harus unpaid atau paid' })
  payment_status?: string;

  @IsOptional()
  @IsIn(PAYMENT_METHODS, { message: 'method_payment tidak valid' })
  method_payment?: string;

  @IsOptional()
  @IsIn(ORDER_TYPES, { message: 'type_order tidak valid' })
  type_order?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000)
  @Type(() => Number)
  limit?: number;
}
