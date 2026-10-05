import { IsIn, IsNotEmpty } from 'class-validator';

export class UpdateOrderStatusDto {
  @IsNotEmpty({ message: 'status tidak boleh kosong' })
  @IsIn(['pending', 'paid', 'completed', 'cancelled'], {
    message: 'status harus berupa pending, paid, completed, atau cancelled',
  })
  status: string;
}
