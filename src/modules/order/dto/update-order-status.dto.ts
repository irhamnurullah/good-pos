import { IsIn, IsNotEmpty } from 'class-validator';
import { ORDER_STATUSES } from '../order.constants';

export class UpdateOrderStatusDto {
  @IsNotEmpty({
    message:
      'status harus berupa pending, processing, completed, atau cancelled',
  })
  @IsIn(ORDER_STATUSES, {
    message: 'status harus berupa pending, paid, completed, atau cancelled',
  })
  status: string;
}
