import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { ProductService } from './product.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { CreatePriceDto } from './dto/create-price.dto';
import { SearchProductDto } from './dto/search-product.dto';
import { DecryptIdPipe } from '@common/pipes/decrypt-id.pipe';
import { CurrentUser } from '@common/decorators/currnet-user.decorator';
import type { UserPayload } from '@common/decorators/currnet-user.decorator';
import { Roles } from '@common/decorators/roles.decorator';
import { MANAGER_ROLES } from '@common/constants/roles';

@ApiTags('product')
@ApiBearerAuth('access-token')
@Controller('product')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @ApiOperation({ summary: 'Tambah produk baru (dengan varian opsional)' })
  @Roles(...MANAGER_ROLES)
  @Post()
  create(@CurrentUser() user: UserPayload, @Body() dto: CreateProductDto) {
    return this.productService.create(Number(user.tenant_id), dto);
  }

  @ApiOperation({
    summary: 'List produk tenant dengan harga terbaru, kategori & varian',
  })
  @Get()
  findAll(@CurrentUser() user: UserPayload, @Query() query: SearchProductDto) {
    return this.productService.findAll(Number(user.tenant_id), query);
  }

  @ApiOperation({ summary: 'Detail produk beserta histori harga' })
  @Get(':id')
  findOne(
    @CurrentUser() user: UserPayload,
    @Param('id', DecryptIdPipe) id: number,
  ) {
    return this.productService.findOne(Number(user.tenant_id), id);
  }

  @ApiOperation({ summary: 'Update produk (varian dikirim = daftar lengkap)' })
  @Roles(...MANAGER_ROLES)
  @Patch(':id')
  update(
    @CurrentUser() user: UserPayload,
    @Param('id', DecryptIdPipe) id: number,
    @Body() dto: UpdateProductDto,
  ) {
    return this.productService.update(Number(user.tenant_id), id, dto);
  }

  @ApiOperation({ summary: 'Hapus produk' })
  @Roles(...MANAGER_ROLES)
  @Delete(':id')
  remove(
    @CurrentUser() user: UserPayload,
    @Param('id', DecryptIdPipe) id: number,
  ) {
    return this.productService.remove(Number(user.tenant_id), id);
  }

  @ApiOperation({ summary: 'Set harga baru produk' })
  @Roles(...MANAGER_ROLES)
  @Post(':id/price')
  setPrice(
    @CurrentUser() user: UserPayload,
    @Param('id', DecryptIdPipe) id: number,
    @Body() dto: CreatePriceDto,
  ) {
    return this.productService.setPrice(Number(user.tenant_id), id, dto);
  }
}
