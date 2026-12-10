import { Body, Controller, Get, Patch } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { TenantService } from './tenant.service';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import { CurrentUser } from '@common/decorators/currnet-user.decorator';
import type { UserPayload } from '@common/decorators/currnet-user.decorator';
import { Roles } from '@common/decorators/roles.decorator';
import { ROLE } from '@common/constants/roles';

@ApiTags('tenant')
@ApiBearerAuth('access-token')
@Controller('tenant')
export class TenantController {
  constructor(private readonly tenantService: TenantService) {}

  @ApiOperation({ summary: 'Profil usaha (dipakai struk & perhitungan pajak)' })
  @Get('profile')
  getProfile(@CurrentUser() user: UserPayload) {
    return this.tenantService.getProfile(Number(user.tenant_id));
  }

  @ApiOperation({
    summary: 'Ubah profil usaha, pajak, service charge (Pemilik)',
  })
  @Roles(ROLE.OWNER)
  @Patch('profile')
  updateProfile(
    @CurrentUser() user: UserPayload,
    @Body() dto: UpdateTenantDto,
  ) {
    return this.tenantService.updateProfile(Number(user.tenant_id), dto);
  }
}
