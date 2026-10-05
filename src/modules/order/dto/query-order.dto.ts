import { IsDateString, IsIn, IsOptional } from 'class-validator';

export class QueryOrderDto {
  @IsOptional()
  @IsIn(['pending', 'paid', 'completed', 'cancelled'], {
    message: 'status tidak valid',
  })
  status?: string;

  @IsOptional()
  @IsDateString({}, { message: 'Format tanggal harus yyyy-mm-dd' })
  date?: string;
}
