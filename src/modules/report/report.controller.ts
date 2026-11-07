import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ReportService } from './report.service';
import { QueryReportDto } from './dto/query-report.dto';
import { CurrentUser } from '@common/decorators/currnet-user.decorator';
import type { UserPayload } from '@common/decorators/currnet-user.decorator';
import { Roles } from '@common/decorators/roles.decorator';
import { MANAGER_ROLES } from '@common/constants/roles';

@ApiTags('report')
@ApiBearerAuth('access-token')
@Roles(...MANAGER_ROLES)
@Controller('report')
export class ReportController {
  constructor(private readonly reportService: ReportService) {}

  @ApiOperation({
    summary:
      'Laporan penjualan rentang tanggal: ringkasan, harian, metode bayar, mode transaksi, per produk',
  })
  @Get()
  report(@CurrentUser() user: UserPayload, @Query() query: QueryReportDto) {
    return this.reportService.report(Number(user.tenant_id), query);
  }

  @ApiOperation({
    summary:
      'Ringkasan dashboard: hari ini, produk terlaris 7 hari, transaksi terakhir',
  })
  @Get('dashboard')
  dashboard(@CurrentUser() user: UserPayload) {
    return this.reportService.dashboard(Number(user.tenant_id));
  }
}
