import { Test, TestingModule } from '@nestjs/testing';
import { TenantController } from './tenant.controller';
import { TenantService } from './tenant.service';

describe('TenantController', () => {
  let controller: TenantController;
  const mockService = { getProfile: jest.fn(), updateProfile: jest.fn() };
  const user = { id: 1, tenant_id: 3, role: 'Pemilik' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TenantController],
      providers: [{ provide: TenantService, useValue: mockService }],
    }).compile();
    controller = module.get(TenantController);
  });

  it('getProfile & updateProfile memakai tenant user', async () => {
    await controller.getProfile(user);
    await controller.updateProfile(user, { name: 'Kopi Baru' });
    expect(mockService.getProfile).toHaveBeenCalledWith(3);
    expect(mockService.updateProfile).toHaveBeenCalledWith(3, {
      name: 'Kopi Baru',
    });
  });
});
