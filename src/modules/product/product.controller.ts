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
import { Public } from '@common/decorators/public.decorator';
import { DecryptIdPipe } from '@common/pipes/decrypt-id.pipe';

@ApiTags('product')
@Controller('product')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Tambah produk baru' })
  @Post()
  create(@Body() dto: CreateProductDto) {
    return this.productService.create(dto);
  }

  @Public()
  @ApiOperation({ summary: 'List semua produk dengan harga terbaru' })
  @Get()
  findAll(@Query() query: SearchProductDto) {
    return this.productService.findAll(query);
  }

  @Public()
  @ApiOperation({ summary: 'Detail produk beserta histori harga' })
  @Get(':id')
  findOne(@Param('id', DecryptIdPipe) id: number) {
    return this.productService.findOne(id);
  }

  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update produk' })
  @Patch(':id')
  update(
    @Param('id', DecryptIdPipe) id: number,
    @Body() dto: UpdateProductDto,
  ) {
    return this.productService.update(id, dto);
  }

  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Hapus produk' })
  @Delete(':id')
  remove(@Param('id', DecryptIdPipe) id: number) {
    return this.productService.remove(id);
  }

  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Set harga baru produk' })
  @Post(':id/price')
  setPrice(
    @Param('id', DecryptIdPipe) id: number,
    @Body() dto: CreatePriceDto,
  ) {
    return this.productService.setPrice(id, dto);
  }
}
