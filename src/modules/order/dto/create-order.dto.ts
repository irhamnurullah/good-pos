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

export class OrderItemDto {
  @DecryptId()
  @IsNotEmpty({ message: 'product_id tidak boleh kosong' })
  @IsInt({ message: 'product_id harus berupa number' })
  product_id: number;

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
  @MaxLength(255)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  notes?: string;
}

export class CreateOrderDto {
  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  customer_name: string;

  @IsNotEmpty()
  @IsIn(['dine-in', 'takeaway'], {
    message: 'type_order harus berupa dine-in atau takeaway',
  })
  type_order: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  table_number?: string;

  @IsOptional()
  @IsIn(['pending', 'paid', 'completed', 'cancelled'], {
    message: 'status harus berupa pending, paid, completed, atau cancelled',
  })
  status?: string;

  @IsOptional()
  @IsIn(['cash', 'qris', 'transfer'], {
    message: 'method_payment harus berupa cash, qris, atau transfer',
  })
  method_payment?: string;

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

  @IsOptional()
  @IsString()
  @MaxLength(255)
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  notes?: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'Minimal harus ada 1 item pesanan' })
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];
}
