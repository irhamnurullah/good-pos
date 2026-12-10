import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CategoryService } from './category.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';
import { CurrentUser } from '@common/decorators/currnet-user.decorator';
import type { UserPayload } from '@common/decorators/currnet-user.decorator';
import { DecryptIdPipe } from '@common/pipes/decrypt-id.pipe';
import { Roles } from '@common/decorators/roles.decorator';
import { MANAGER_ROLES } from '@common/constants/roles';

@ApiTags('category')
@ApiBearerAuth('access-token')
@Controller('category')
export class CategoryController {
  constructor(private readonly categoryService: CategoryService) {}

  @ApiOperation({ summary: 'List kategori produk milik tenant' })
  @Get()
  findAll(@CurrentUser() user: UserPayload) {
    return this.categoryService.findAll(Number(user.tenant_id));
  }

  @ApiOperation({ summary: 'Tambah kategori' })
  @Roles(...MANAGER_ROLES)
  @Post()
  create(@CurrentUser() user: UserPayload, @Body() dto: CreateCategoryDto) {
    return this.categoryService.create(Number(user.tenant_id), dto);
  }

  @ApiOperation({ summary: 'Ubah kategori' })
  @Roles(...MANAGER_ROLES)
  @Patch(':id')
  update(
    @CurrentUser() user: UserPayload,
    @Param('id', DecryptIdPipe) id: number,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.categoryService.update(Number(user.tenant_id), id, dto);
  }

  @ApiOperation({
    summary: 'Hapus kategori (ditolak bila masih dipakai produk)',
  })
  @Roles(...MANAGER_ROLES)
  @Delete(':id')
  remove(
    @CurrentUser() user: UserPayload,
    @Param('id', DecryptIdPipe) id: number,
  ) {
    return this.categoryService.remove(Number(user.tenant_id), id);
  }
}
