import { ArrayMinSize, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { OrderItemDto } from './create-order.dto';

export class ReplaceOrderItemsDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'Minimal harus ada 1 item pesanan' })
  @ValidateNested({ each: true })
  @Type(() => OrderItemDto)
  items: OrderItemDto[];
}
