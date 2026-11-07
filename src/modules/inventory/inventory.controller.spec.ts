import { Test, TestingModule } from '@nestjs/testing';
import { InventoryController } from './inventory.controller';
import { InventoryService } from './inventory.service';

describe('InventoryController', () => {
  let controller: InventoryController;
  const mockService = {
    findAll: jest.fn(),
    adjust: jest.fn(),
    setThreshold: jest.fn(),
    movements: jest.fn(),
  };
  const user = { id: 3, tenant_id: 1, role: 'Kasir' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [InventoryController],
      providers: [{ provide: InventoryService, useValue: mockService }],
    }).compile();
    controller = module.get(InventoryController);
  });

  it('meneruskan tenant & user ke service', async () => {
    await controller.findAll(user, { low_only: true });
    await controller.adjust(user, 9, { mode: 'add', qty: 5 });
    await controller.setThreshold(user, 9, { low_stock_threshold: 3 });
    await controller.movements(user, 9);
    expect(mockService.findAll).toHaveBeenCalledWith(1, { low_only: true });
    expect(mockService.adjust).toHaveBeenCalledWith(1, 3, 9, {
      mode: 'add',
      qty: 5,
    });
    expect(mockService.setThreshold).toHaveBeenCalledWith(1, 9, 3);
    expect(mockService.movements).toHaveBeenCalledWith(1, 9);
  });
});
