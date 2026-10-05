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

export class UpdateOrderPaymentDto {
  @IsNotEmpty({ message: 'method_payment tidak boleh kosong' })
  @IsIn(['cash', 'qris', 'transfer'], {
    message: 'method_payment harus berupa cash, qris, atau transfer',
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
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  bank_name?: string;
}
