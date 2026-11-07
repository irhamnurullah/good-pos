import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { TenantService } from './tenant.service';
import { PrismaService } from '@database/prisma/prisma.service';
import { DEFAULT_PRICING } from '@common/utils/order-calc.util';

describe('TenantService', () => {
  let service: TenantService;
  const mockPrisma = {
    master_tenant: { findUnique: jest.fn(), update: jest.fn() },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TenantService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get(TenantService);
  });

  afterEach(() => jest.clearAllMocks());

  it('getProfile melempar NotFound bila tenant tidak ada', async () => {
    mockPrisma.master_tenant.findUnique.mockResolvedValue(null);
    await expect(service.getProfile(1)).rejects.toThrow(NotFoundException);
  });

  it('updateProfile menyimpan perubahan', async () => {
    mockPrisma.master_tenant.findUnique.mockResolvedValue({ id: 1 });
    mockPrisma.master_tenant.update.mockResolvedValue({
      id: 1,
      tax_percent: 10,
    });
    await expect(
      service.updateProfile(1, { tax_percent: 10 }),
    ).resolves.toEqual({
      id: 1,
      tax_percent: 10,
    });
  });

  it('getPricing memakai default bila tenant kosong', async () => {
    await expect(service.getPricing(undefined)).resolves.toEqual(
      DEFAULT_PRICING,
    );
  });

  it('getPricing membaca setting tenant', async () => {
    const setting = {
      tax_percent: 10,
      service_charge_percent: 0,
      service_dine_in_only: false,
      rounding_unit: 0,
    };
    mockPrisma.master_tenant.findUnique.mockResolvedValue(setting);
    await expect(service.getPricing(1)).resolves.toEqual(setting);
  });
});
