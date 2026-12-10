import { Test, TestingModule } from '@nestjs/testing';
import { UserController } from './user.controller';
import { UserService } from './user.service';

describe('UserController', () => {
  let controller: UserController;
  const mockService = {
    findAll: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  };
  const user = { id: 1, tenant_id: 2, role: 'Pemilik' };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UserController],
      providers: [{ provide: UserService, useValue: mockService }],
    }).compile();
    controller = module.get(UserController);
  });

  it('meneruskan tenant & actor ke service', async () => {
    const dto = {
      name: 'A',
      email: 'a@pos.com',
      role: 'Kasir',
      password: 'rahasia',
      pin: '1111',
    };
    await controller.findAll(user);
    await controller.create(user, dto);
    await controller.update(user, 5, { is_active: false });
    expect(mockService.findAll).toHaveBeenCalledWith(2);
    expect(mockService.create).toHaveBeenCalledWith(2, dto);
    expect(mockService.update).toHaveBeenCalledWith(2, 1, 5, {
      is_active: false,
    });
  });
});
