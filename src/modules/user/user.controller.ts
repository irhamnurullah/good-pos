import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserService } from './user.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { CurrentUser } from '@common/decorators/currnet-user.decorator';
import type { UserPayload } from '@common/decorators/currnet-user.decorator';
import { DecryptIdPipe } from '@common/pipes/decrypt-id.pipe';
import { Roles } from '@common/decorators/roles.decorator';
import { MANAGER_ROLES, ROLE } from '@common/constants/roles';

@ApiTags('user')
@ApiBearerAuth('access-token')
@Controller('user')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @ApiOperation({ summary: 'Daftar pengguna tenant' })
  @Roles(...MANAGER_ROLES)
  @Get()
  findAll(@CurrentUser() user: UserPayload) {
    return this.userService.findAll(Number(user.tenant_id));
  }

  @ApiOperation({ summary: 'Tambah pengguna (Pemilik)' })
  @Roles(ROLE.OWNER)
  @Post()
  create(@CurrentUser() user: UserPayload, @Body() dto: CreateUserDto) {
    return this.userService.create(Number(user.tenant_id), dto);
  }

  @ApiOperation({
    summary: 'Ubah pengguna: peran, status aktif, PIN, password (Pemilik)',
  })
  @Roles(ROLE.OWNER)
  @Patch(':id')
  update(
    @CurrentUser() user: UserPayload,
    @Param('id', DecryptIdPipe) id: number,
    @Body() dto: UpdateUserDto,
  ) {
    return this.userService.update(Number(user.tenant_id), user.id, id, dto);
  }
}
