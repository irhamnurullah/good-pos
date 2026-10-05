import { IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreatePriceDto {
  @IsInt()
  @Min(0, { message: 'Harga minimal adalah 0' })
  @Type(() => Number)
  price: number;
}
