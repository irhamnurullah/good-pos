import { IsDateString, IsOptional } from 'class-validator';

export class QueryReportDto {
  /** yyyy-mm-dd, default hari ini. */
  @IsOptional()
  @IsDateString({}, { message: 'Format from harus yyyy-mm-dd' })
  from?: string;

  /** yyyy-mm-dd, default sama dengan `from`. */
  @IsOptional()
  @IsDateString({}, { message: 'Format to harus yyyy-mm-dd' })
  to?: string;
}
