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
import { OrderService } from './order.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { QueryOrderDto } from './dto/query-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { UpdateOrderPaymentDto } from './dto/update-order-payment.dto';
import { CurrentUser } from '@common/decorators/currnet-user.decorator';
import type { UserPayload } from '@common/decorators/currnet-user.decorator';
import { DecryptIdPipe } from '@common/pipes/decrypt-id.pipe';

@ApiTags('order')
@ApiBearerAuth('access-token')
@Controller('order')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @ApiOperation({ summary: 'Buat pesanan baru' })
  @Post()
  create(@CurrentUser() user: UserPayload, @Body() dto: CreateOrderDto) {
    return this.orderService.create(user.id, dto);
  }

  @ApiOperation({
    summary: 'List semua order dengan filter status dan tanggal',
  })
  @Get()
  findAll(@Query() query: QueryOrderDto) {
    return this.orderService.findAll(query);
  }

  @ApiOperation({ summary: 'Detail order lengkap dengan items dan user' })
  @Get(':id')
  findOne(@Param('id', DecryptIdPipe) id: number) {
    return this.orderService.findOne(id);
  }

  @ApiOperation({ summary: 'Update status order' })
  @Patch(':id/status')
  updateStatus(
    @Param('id', DecryptIdPipe) id: number,
    @Body() dto: UpdateOrderStatusDto,
  ) {
    return this.orderService.updateStatus(id, dto);
  }

  @ApiOperation({
    summary: 'Update metode pembayaran order (status harus paid)',
  })
  @Patch(':id/payment')
  updatePayment(
    @Param('id', DecryptIdPipe) id: number,
    @Body() dto: UpdateOrderPaymentDto,
  ) {
    return this.orderService.updatePayment(id, dto);
  }
}
