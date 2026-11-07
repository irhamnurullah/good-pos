import { Test, TestingModule } from '@nestjs/testing';
import { OrderController } from './order.controller';
import { OrderService } from './order.service';

describe('OrderController', () => {
  let controller: OrderController;
  const mockService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    updateStatus: jest.fn(),
    updatePayment: jest.fn(),
    updateDetails: jest.fn(),
    replaceItems: jest.fn(),
  };
  const user = { id: 1, tenant_id: 2, role: 'Kasir' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrderController],
      providers: [{ provide: OrderService, useValue: mockService }],
    }).compile();
    controller = module.get(OrderController);
  });

  afterEach(() => jest.clearAllMocks());

  it('meneruskan user & tenant ke service', async () => {
    const dto = {
      customer_name: 'A',
      type_order: 'takeaway',
      items: [{ product_id: 1, qty: 1 }],
    };
    await controller.create(user, dto);
    await controller.findAll(user, { status: 'paid' });
    await controller.findOne(user, 5);
    await controller.updateStatus(user, 5, { status: 'cancelled' });
    await controller.updatePayment(user, 5, { method_payment: 'cash' });
    await controller.updateDetails(user, 5, { pax: 2 });
    await controller.replaceItems(user, 5, {
      items: [{ product_id: 1, qty: 2 }],
    });

    expect(mockService.create).toHaveBeenCalledWith(user, dto);
    expect(mockService.findAll).toHaveBeenCalledWith(2, { status: 'paid' });
    expect(mockService.findOne).toHaveBeenCalledWith(2, 5);
    expect(mockService.updateStatus).toHaveBeenCalledWith(user, 5, {
      status: 'cancelled',
    });
    expect(mockService.updatePayment).toHaveBeenCalledWith(user, 5, {
      method_payment: 'cash',
    });
    expect(mockService.updateDetails).toHaveBeenCalledWith(user, 5, { pax: 2 });
    expect(mockService.replaceItems).toHaveBeenCalledWith(user, 5, {
      items: [{ product_id: 1, qty: 2 }],
    });
  });
});
