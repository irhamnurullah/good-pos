import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { OrderService } from './order.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { QueryOrderDto } from './dto/query-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { UpdateOrderPaymentDto } from './dto/update-order-payment.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { ReplaceOrderItemsDto } from './dto/replace-order-items.dto';
import { CurrentUser } from '@common/decorators/currnet-user.decorator';
import type { UserPayload } from '@common/decorators/currnet-user.decorator';
import { DecryptIdPipe } from '@common/pipes/decrypt-id.pipe';

@ApiTags('order')
@ApiBearerAuth('access-token')
@Controller('order')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @ApiOperation({
    summary: 'Buat pesanan baru (pajak, service & pembulatan dihitung server)',
  })
  @Post()
  create(@CurrentUser() user: UserPayload, @Body() dto: CreateOrderDto) {
    return this.orderService.create(user, dto);
  }

  @ApiOperation({
    summary:
      'List order dengan filter status, tanggal/rentang, metode, tipe & pencarian',
  })
  @Get()
  findAll(@CurrentUser() user: UserPayload, @Query() query: QueryOrderDto) {
    return this.orderService.findAll(user.tenant_id, query);
  }

  @ApiOperation({ summary: 'Detail order lengkap dengan items dan user' })
  @Get(':id')
  findOne(
    @CurrentUser() user: UserPayload,
    @Param('id', DecryptIdPipe) id: number,
  ) {
    return this.orderService.findOne(user.tenant_id, id);
  }

  @ApiOperation({ summary: 'Ubah data pelanggan, meja, pax, atau tipe order' })
  @Patch(':id')
  updateDetails(
    @CurrentUser() user: UserPayload,
    @Param('id', DecryptIdPipe) id: number,
    @Body() dto: UpdateOrderDto,
  ) {
    return this.orderService.updateDetails(user, id, dto);
  }

  @ApiOperation({ summary: 'Ganti seluruh item pesanan yang masih pending' })
  @Put(':id/items')
  replaceItems(
    @CurrentUser() user: UserPayload,
    @Param('id', DecryptIdPipe) id: number,
    @Body() dto: ReplaceOrderItemsDto,
  ) {
    return this.orderService.replaceItems(user, id, dto);
  }

  @ApiOperation({ summary: 'Update status order (stok disesuaikan otomatis)' })
  @Patch(':id/status')
  updateStatus(
    @CurrentUser() user: UserPayload,
    @Param('id', DecryptIdPipe) id: number,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.orderService.updateStatus(user, id, dto);
  }

  @ApiOperation({
    summary: 'Simpan pembayaran (pending → paid, atau ubah rincian pembayaran)',
  })
  @Patch(':id/payment')
  updatePayment(
    @CurrentUser() user: UserPayload,
    @Param('id', DecryptIdPipe) id: number,
    @Body() dto: UpdateOrderPaymentDto,
  ) {
    return this.orderService.updatePayment(user, id, dto);
  }
}
