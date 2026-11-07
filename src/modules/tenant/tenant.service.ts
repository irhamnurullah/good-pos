import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '@database/prisma/prisma.service';
import { UpdateTenantDto } from './dto/update-tenant.dto';
import {
  DEFAULT_PRICING,
  TenantPricingSettings,
} from '@common/utils/order-calc.util';

const TENANT_SELECT = {
  id: true,
  name: true,
  initials: true,
  address: true,
  phone_number: true,
  logo_url: true,
  receipt_footer: true,
  tax_percent: true,
  service_charge_percent: true,
  service_dine_in_only: true,
  rounding_unit: true,
  updated_at: true,
} as const;

@Injectable()
export class TenantService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfile(tenantId: number) {
    const tenant = await this.prisma.master_tenant.findUnique({
      where: { id: tenantId },
      select: TENANT_SELECT,
    });
    if (!tenant) {
      throw new NotFoundException('Data usaha tidak ditemukan');
    }
    return tenant;
  }

  async updateProfile(tenantId: number, dto: UpdateTenantDto) {
    await this.getProfile(tenantId);
    return this.prisma.master_tenant.update({
      where: { id: tenantId },
      data: { ...dto, updated_at: new Date() },
      select: TENANT_SELECT,
    });
  }

  async getPricing(tenantId?: number | null): Promise<TenantPricingSettings> {
    if (!tenantId) return DEFAULT_PRICING;
    const tenant = await this.prisma.master_tenant.findUnique({
      where: { id: tenantId },
      select: {
        tax_percent: true,
        service_charge_percent: true,
        service_dine_in_only: true,
        rounding_unit: true,
      },
    });
    return tenant ?? DEFAULT_PRICING;
  }
}
