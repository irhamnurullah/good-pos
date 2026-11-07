import { Test, TestingModule } from '@nestjs/testing';
import { CategoryController } from './category.controller';
import { CategoryService } from './category.service';

describe('CategoryController', () => {
  let controller: CategoryController;
  const mockService = {
    findAll: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };
  const user = { id: 1, tenant_id: 7, role: 'Pemilik' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [CategoryController],
      providers: [{ provide: CategoryService, useValue: mockService }],
    }).compile();
    controller = module.get(CategoryController);
  });

  afterEach(() => jest.clearAllMocks());

  it('meneruskan tenant_id dari user ke service', async () => {
    mockService.findAll.mockResolvedValue([]);
    await controller.findAll(user);
    expect(mockService.findAll).toHaveBeenCalledWith(7);
  });

  it('create/update/remove memakai tenant user', async () => {
    await controller.create(user, { name: 'Kopi' });
    await controller.update(user, 2, { name: 'Kopi Susu' });
    await controller.remove(user, 2);
    expect(mockService.create).toHaveBeenCalledWith(7, { name: 'Kopi' });
    expect(mockService.update).toHaveBeenCalledWith(7, 2, {
      name: 'Kopi Susu',
    });
    expect(mockService.remove).toHaveBeenCalledWith(7, 2);
  });
});
