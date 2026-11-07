import { Test, TestingModule } from '@nestjs/testing';
import { ProductController } from './product.controller';
import { ProductService } from './product.service';

describe('ProductController', () => {
  let controller: ProductController;
  const mockService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    setPrice: jest.fn(),
  };
  const user = { id: 1, tenant_id: 4, role: 'Pemilik' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProductController],
      providers: [{ provide: ProductService, useValue: mockService }],
    }).compile();
    controller = module.get(ProductController);
  });

  it('semua endpoint memakai tenant user', async () => {
    const dto = { name: 'Kopi', category_id: 1, price: 1000 };
    await controller.create(user, dto);
    await controller.findAll(user, { search: 'k' });
    await controller.findOne(user, 2);
    await controller.update(user, 2, { name: 'Kopi 2' });
    await controller.remove(user, 2);
    await controller.setPrice(user, 2, { price: 5000 });

    expect(mockService.create).toHaveBeenCalledWith(4, dto);
    expect(mockService.findAll).toHaveBeenCalledWith(4, { search: 'k' });
    expect(mockService.findOne).toHaveBeenCalledWith(4, 2);
    expect(mockService.update).toHaveBeenCalledWith(4, 2, { name: 'Kopi 2' });
    expect(mockService.remove).toHaveBeenCalledWith(4, 2);
    expect(mockService.setPrice).toHaveBeenCalledWith(4, 2, { price: 5000 });
  });
});
