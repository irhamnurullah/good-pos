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
import { PAYMENT_METHODS } from '../order.constants';
import { trimString } from '@common/utils/transform.util';

export class UpdateOrderPaymentDto {
  @IsNotEmpty({ message: 'method_payment tidak boleh kosong' })
  @IsIn(PAYMENT_METHODS, {
    message:
      'method_payment harus berupa cash, qris, transfer, debit, atau credit',
  })
  method_payment: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  amount_paid?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  change_amount?: number;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  @Transform(trimString)
  bank_name?: string;
}
