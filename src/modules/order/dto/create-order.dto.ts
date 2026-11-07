import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { DecryptId } from '@common/decorators/transform-decrypt-id.decorator';
import {
  CREATE_ORDER_STATUSES,
  ORDER_TYPES,
  PAYMENT_METHODS,
} from '../order.constants';
import { trimString } from '@common/utils/transform.util';

export class OrderItemDto {
  @DecryptId()
  @IsNotEmpty({ message: 'product_id tidak boleh kosong' })
  @IsInt({ message: 'product_id harus berupa number' })
  product_id: number;

  @IsOptional()
  @DecryptId()
  @IsInt({ message: 'variant_id tidak valid' })
  variant_id?: number;

  @IsNotEmpty()
  @IsInt()
  @Min(1, { message: 'Qty minimal 1' })
  @Type(() => Number)
  qty: number;

  @IsOptional()
  @IsInt({ message: 'discount_percent harus berupa integer' })
  @Min(0, { message: 'Diskon minimal 0%' })
  @Max(100, { message: 'Diskon maksimal 100%' })
  @Type(() => Number)
  discount_percent?: number;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  @Transform(trimString)
  notes?: string;
}

export class CreateOrderDto {
  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  @Transform(trimString)
  customer_name: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  @Transform(trimString)
  customer_phone?: string;

  @IsNotEmpty()
  @IsIn(ORDER_TYPES, {
    message: 'type_order harus berupa dine-in, takeaway, atau delivery',
  })
  type_order: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  @Transform(trimString)
  table_number?: string;

  @IsOptional()
  @IsInt()
  @Min(1, { message: 'Jumlah pax minimal 1' })
  @Max(100)
  @Type(() => Number)
  pax?: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(trimString)
  delivery_platform?: string;

  @IsOptional()
  @IsIn(CREATE_ORDER_STATUSES, {
    message:
      'status harus pending (ditahan) atau processing (diproses, bayar nanti)',
  })
  /** Tanpa pembayaran: pending (default) atau processing. Dengan pembayaran selalu processing. */
  status?: string;

  @IsOptional()
  @IsIn(PAYMENT_METHODS, {
    message:
      'method_payment harus berupa cash, qris, transfer, debit, atau credit',
  })
  method_payment?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Type(() => Number)
  amount_paid?: number;

  /** Diabaikan: kembalian dihitung server dari amount_paid - total. */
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

  @IsOptional()
  @IsString()
  @MaxLength(255)
  @Transform(trimString)
  notes?: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'Minimal harus ada 1 item pesanan' })
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];
}
