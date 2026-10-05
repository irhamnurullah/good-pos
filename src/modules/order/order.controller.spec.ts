import { Test, TestingModule } from '@nestjs/testing';
import { OrderController } from './order.controller';
import { OrderService } from './order.service';

describe('OrderController', () => {
  let controller: OrderController;
  let service: OrderService;

  const mockOrderService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    updateStatus: jest.fn(),
    updatePayment: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrderController],
      providers: [
        {
          provide: OrderService,
          useValue: mockOrderService,
        },
      ],
    }).compile();

    controller = module.get<OrderController>(OrderController);
    service = module.get<OrderService>(OrderService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should call orderService.create with userId and dto', async () => {
      const user = { id: 1, username: 'kasir' };
      const dto = {
        customer_name: 'Budi',
        type_order: 'dine-in',
        items: [{ product_id: 1, qty: 2 }],
      };
      const expected = { id: 1, customer_name: 'Budi' };
      mockOrderService.create.mockResolvedValue(expected);

      const result = await controller.create(user, dto);

      expect(mockOrderService.create).toHaveBeenCalledWith(1, dto);
      expect(result).toEqual(expected);
    });
  });

  describe('findAll', () => {
    it('should call orderService.findAll with query', async () => {
      const query = { status: 'pending' };
      const orders = [{ id: 1, customer_name: 'Budi' }];
      mockOrderService.findAll.mockResolvedValue(orders);

      const result = await controller.findAll(query);

      expect(mockOrderService.findAll).toHaveBeenCalledWith(query);
      expect(result).toEqual(orders);
    });
  });

  describe('findOne', () => {
    it('should call orderService.findOne with decrypted id', async () => {
      const order = { id: 1, customer_name: 'Budi' };
      mockOrderService.findOne.mockResolvedValue(order);

      const result = await controller.findOne(1);

      expect(mockOrderService.findOne).toHaveBeenCalledWith(1);
      expect(result).toEqual(order);
    });
  });

  describe('updateStatus', () => {
    it('should call orderService.updateStatus with id and dto', async () => {
      const dto = { status: 'paid' };
      const updated = { id: 1, status: 'paid' };
      mockOrderService.updateStatus.mockResolvedValue(updated);

      const result = await controller.updateStatus(1, dto);

      expect(mockOrderService.updateStatus).toHaveBeenCalledWith(1, dto);
      expect(result).toEqual(updated);
    });
  });

  describe('updatePayment', () => {
    it('should call orderService.updatePayment with id and dto', async () => {
      const dto = { method_payment: 'cash' };
      const updated = { id: 1, method_payment: 'cash' };
      mockOrderService.updatePayment.mockResolvedValue(updated);

      const result = await controller.updatePayment(1, dto);

      expect(mockOrderService.updatePayment).toHaveBeenCalledWith(1, dto);
      expect(result).toEqual(updated);
    });
  });
});
