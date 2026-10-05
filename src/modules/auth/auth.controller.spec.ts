import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let controller: AuthController;
  let service: AuthService;

  const mockAuthService = {
    register: jest.fn(),
    login: jest.fn(),
    getProfile: jest.fn(),
    verifyPin: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: mockAuthService }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('register', () => {
    it('should call authService.register and return result', async () => {
      const dto = {
        name: 'Jane Doe',
        email: 'jane@example.com',
        phone_number: '08129876543',
        password: 'password123',
      };
      const expectedResult = {
        id: 1,
        name: dto.name,
        email: dto.email,
        phone_number: dto.phone_number,
        created_at: new Date(),
        updated_at: new Date(),
      };

      mockAuthService.register.mockResolvedValue(expectedResult);

      const result = await controller.register(dto);

      expect(mockAuthService.register).toHaveBeenCalledWith(dto);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('login', () => {
    it('should call authService.login and return token and user', async () => {
      const dto = {
        email: 'jane@example.com',
        password: 'password123',
      };
      const expectedResult = {
        access_token: 'signed_jwt_token',
        user: {
          id: 1,
          name: 'Jane Doe',
          email: dto.email,
        },
      };

      mockAuthService.login.mockResolvedValue(expectedResult);

      const result = await controller.login(dto);

      expect(mockAuthService.login).toHaveBeenCalledWith(dto);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('getProfile', () => {
    it('should call authService.getProfile with current user id', async () => {
      const userPayload = {
        id: 1,
        email: 'jane@example.com',
        username: 'Jane Doe',
      };
      const expectedProfile = {
        id: 1,
        name: 'Jane Doe',
        email: 'jane@example.com',
        phone_number: '08129876543',
        role: 'Kasir',
        tenant: {
          id: 1,
          name: 'Kopi Rembulan',
          initials: 'KO',
        },
        created_at: new Date(),
        updated_at: new Date(),
      };

      mockAuthService.getProfile.mockResolvedValue(expectedProfile);

      const result = await controller.getProfile(userPayload);

      expect(mockAuthService.getProfile).toHaveBeenCalledWith(1);
      expect(result).toEqual(expectedProfile);
    });
  });

  describe('verifyPin', () => {
    it('should call authService.verifyPin with user id, tenant id, and dto', async () => {
      const userPayload = {
        id: 1,
        tenant_id: 1,
        email: 'kasir@pos.com',
        username: 'Ayu Lestari',
      };
      const dto = { pin: '3456' };
      const expectedResult = {
        access_token: 'new_token_pin_verified_true',
        user: {
          id: 1,
          name: 'Ayu Lestari',
          email: 'kasir@pos.com',
          role: 'Kasir',
        },
      };

      mockAuthService.verifyPin.mockResolvedValue(expectedResult);

      const result = await controller.verifyPin(userPayload, dto);

      expect(mockAuthService.verifyPin).toHaveBeenCalledWith(1, 1, dto);
      expect(result).toEqual(expectedResult);
    });
  });
});
