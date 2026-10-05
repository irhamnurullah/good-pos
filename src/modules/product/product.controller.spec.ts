import { Test, TestingModule } from '@nestjs/testing';
import { ProductController } from './product.controller';
import { ProductService } from './product.service';

describe('ProductController', () => {
  let controller: ProductController;
  let service: ProductService;

  const mockProductService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    setPrice: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductController],
      providers: [
        {
          provide: ProductService,
          useValue: mockProductService,
        },
      ],
    }).compile();

    controller = module.get<ProductController>(ProductController);
    service = module.get<ProductService>(ProductService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should call productService.create with dto', async () => {
      const dto = {
        name: 'Kopi Susu',
        category: 'beverage',
        price: 18000,
      };
      const created = { id: 1, ...dto };
      mockProductService.create.mockResolvedValue(created);

      const result = await controller.create(dto);

      expect(mockProductService.create).toHaveBeenCalledWith(dto);
      expect(result).toEqual(created);
    });
  });

  describe('findAll', () => {
    it('should call productService.findAll with query', async () => {
      const query = { search: 'kopi' };
      const products = [{ id: 1, name: 'Kopi Susu' }];
      mockProductService.findAll.mockResolvedValue(products);

      const result = await controller.findAll(query);

      expect(mockProductService.findAll).toHaveBeenCalledWith(query);
      expect(result).toEqual(products);
    });
  });

  describe('findOne', () => {
    it('should call productService.findOne with decrypted id', async () => {
      const product = { id: 1, name: 'Kopi Susu' };
      mockProductService.findOne.mockResolvedValue(product);

      const result = await controller.findOne(1);

      expect(mockProductService.findOne).toHaveBeenCalledWith(1);
      expect(result).toEqual(product);
    });
  });

  describe('update', () => {
    it('should call productService.update with decrypted id and dto', async () => {
      const dto = { name: 'Kopi Gula Aren' };
      const updated = { id: 1, name: 'Kopi Gula Aren' };
      mockProductService.update.mockResolvedValue(updated);

      const result = await controller.update(1, dto);

      expect(mockProductService.update).toHaveBeenCalledWith(1, dto);
      expect(result).toEqual(updated);
    });
  });

  describe('remove', () => {
    it('should call productService.remove with decrypted id', async () => {
      const deleted = { id: 1, name: 'Kopi Susu' };
      mockProductService.remove.mockResolvedValue(deleted);

      const result = await controller.remove(1);

      expect(mockProductService.remove).toHaveBeenCalledWith(1);
      expect(result).toEqual(deleted);
    });
  });

  describe('setPrice', () => {
    it('should call productService.setPrice with decrypted id and dto', async () => {
      const dto = { price: 25000 };
      const createdPrice = { id: 1, product_id: 1, price: 25000 };
      mockProductService.setPrice.mockResolvedValue(createdPrice);

      const result = await controller.setPrice(1, dto);

      expect(mockProductService.setPrice).toHaveBeenCalledWith(1, dto);
      expect(result).toEqual(createdPrice);
    });
  });
});
