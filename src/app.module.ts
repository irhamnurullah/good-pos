import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from '@/app.controller';
import { AppService } from '@/app.service';
import { PrismaModule } from '@database/prisma/prisma.module';
import { UserModule } from '@modules/user/user.module';
import { AuthModule } from '@modules/auth/auth.module';
import { ProductModule } from '@modules/product/product.module';
import { OrderModule } from '@modules/order/order.module';
import { CategoryModule } from '@modules/category/category.module';
import { TenantModule } from '@modules/tenant/tenant.module';
import { InventoryModule } from '@modules/inventory/inventory.module';
import { ReportModule } from '@modules/report/report.module';
import { RolesGuard } from '@common/guards/roles.guard';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './modules/auth/guards/jwt-auth.guard';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    UserModule,
    AuthModule,
    ProductModule,
    OrderModule,
    CategoryModule,
    TenantModule,
    InventoryModule,
    ReportModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // Urutan penting: autentikasi JWT dulu, baru cek role
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
