import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { InventoryService } from './inventory.service';
import { AdjustStockDto, SetThresholdDto } from './dto/adjust-stock.dto';
import { QueryInventoryDto } from './dto/query-inventory.dto';
import { CurrentUser } from '@common/decorators/currnet-user.decorator';
import type { UserPayload } from '@common/decorators/currnet-user.decorator';
import { DecryptIdPipe } from '@common/pipes/decrypt-id.pipe';
import { Roles } from '@common/decorators/roles.decorator';
import { MANAGER_ROLES } from '@common/constants/roles';

@ApiTags('inventory')
@ApiBearerAuth('access-token')
@Controller('inventory')
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @ApiOperation({
    summary: 'Daftar stok produk + ringkasan stok menipis/habis',
  })
  @Get()
  findAll(@CurrentUser() user: UserPayload, @Query() query: QueryInventoryDto) {
    return this.inventoryService.findAll(Number(user.tenant_id), query);
  }

  @ApiOperation({ summary: 'Sesuaikan stok produk (tambah/kurangi atau set)' })
  @Post(':productId/adjust')
  adjust(
    @CurrentUser() user: UserPayload,
    @Param('productId', DecryptIdPipe) productId: number,
    @Body() dto: AdjustStockDto,
  ) {
    return this.inventoryService.adjust(
      Number(user.tenant_id),
      user.id,
      productId,
      dto,
    );
  }

  @ApiOperation({ summary: 'Ubah batas stok menipis produk' })
  @Roles(...MANAGER_ROLES)
  @Patch(':productId/threshold')
  setThreshold(
    @CurrentUser() user: UserPayload,
    @Param('productId', DecryptIdPipe) productId: number,
    @Body() dto: SetThresholdDto,
  ) {
    return this.inventoryService.setThreshold(
      Number(user.tenant_id),
      productId,
      dto.low_stock_threshold,
    );
  }

  @ApiOperation({ summary: 'Riwayat pergerakan stok produk' })
  @Get(':productId/movements')
  movements(
    @CurrentUser() user: UserPayload,
    @Param('productId', DecryptIdPipe) productId: number,
  ) {
    return this.inventoryService.movements(Number(user.tenant_id), productId);
  }
}
