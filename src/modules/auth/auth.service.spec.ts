/* eslint-disable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from '@database/prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: PrismaService;
  let jwtService: JwtService;

  const mockPrisma = {
    master_user: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    master_tenant: {
      findFirst: jest.fn(),
    },
  };

  const mockJwtService = {
    signAsync: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: mockPrisma },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
    prisma = module.get<PrismaService>(PrismaService);
    jwtService = module.get<JwtService>(JwtService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('register', () => {
    const registerDto = {
      name: 'John Doe',
      email: 'john@example.com',
      phone_number: '08123456789',
      password: 'password123',
    };

    it('should successfully register a new user', async () => {
      mockPrisma.master_user.findUnique.mockResolvedValue(null);
      mockPrisma.master_tenant.findFirst.mockResolvedValue({ id: 1 });
      const createdUser = {
        id: 1,
        name: registerDto.name,
        email: registerDto.email,
        phone_number: registerDto.phone_number,
        created_at: new Date(),
        updated_at: new Date(),
      };
      mockPrisma.master_user.create.mockResolvedValue(createdUser);

      const result = await service.register(registerDto);

      expect(mockPrisma.master_user.findUnique).toHaveBeenCalledWith({
        where: { email: registerDto.email },
      });
      expect(mockPrisma.master_user.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          tenant_id: 1,
          role: 'Kasir',
          name: registerDto.name,
          email: registerDto.email,
          phone_number: registerDto.phone_number,
          password: expect.any(String),
        }),
        select: {
          id: true,
          name: true,
          email: true,
          phone_number: true,
          created_at: true,
          updated_at: true,
        },
      });
      expect(result).toEqual(createdUser);
    });

    it('should throw ConflictException if email is already taken', async () => {
      mockPrisma.master_user.findUnique.mockResolvedValue({
        id: 1,
        email: registerDto.email,
      });

      await expect(service.register(registerDto)).rejects.toThrow(
        ConflictException,
      );
      expect(mockPrisma.master_user.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    const loginDto = {
      email: 'john@example.com',
      password: 'password123',
    };

    it('should successfully login and return access_token with user info', async () => {
      const hashedPassword = await bcrypt.hash(loginDto.password, 10);
      const dbUser = {
        id: 1,
        tenant_id: 1,
        role: 'Kasir',
        name: 'John Doe',
        email: loginDto.email,
        password: hashedPassword,
      };

      mockPrisma.master_user.findUnique.mockResolvedValue(dbUser);
      mockJwtService.signAsync.mockResolvedValue('jwt_token_sample');

      const result = await service.login(loginDto);

      expect(result).toEqual({
        access_token: 'jwt_token_sample',
        user: {
          id: dbUser.id,
          name: dbUser.name,
          email: dbUser.email,
        },
      });
      expect(mockJwtService.signAsync).toHaveBeenCalledWith({
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.name,
        tenant_id: dbUser.tenant_id,
        role: dbUser.role,
        pin_verified: false,
      });
    });

    it('should throw UnauthorizedException if user not found', async () => {
      mockPrisma.master_user.findUnique.mockResolvedValue(null);

      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
    });

    it('should throw UnauthorizedException if password is invalid', async () => {
      const dbUser = {
        id: 1,
        tenant_id: 1,
        role: 'Kasir',
        name: 'John Doe',
        email: loginDto.email,
        password: 'hashed_different_password',
      };
      mockPrisma.master_user.findUnique.mockResolvedValue(dbUser);

      await expect(service.login(loginDto)).rejects.toThrow(
        UnauthorizedException,
      );
    });
  });

  describe('getProfile', () => {
    it('should return user profile with tenant and role without password or pin_hash', async () => {
      const dbUser = {
        id: 1,
        name: 'John Doe',
        email: 'john@example.com',
        phone_number: '08123456789',
        role: 'Kasir',
        created_at: new Date(),
        updated_at: new Date(),
        master_tenant: {
          id: 1,
          name: 'Kopi Rembulan',
          initials: 'KO',
        },
      };

      mockPrisma.master_user.findUnique.mockResolvedValue(dbUser);

      const result = await service.getProfile(1);

      expect(mockPrisma.master_user.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        select: {
          id: true,
          name: true,
          email: true,
          phone_number: true,
          role: true,
          created_at: true,
          updated_at: true,
          master_tenant: {
            select: {
              id: true,
              name: true,
              initials: true,
            },
          },
        },
      });
      expect(result).toEqual({
        id: 1,
        name: 'John Doe',
        email: 'john@example.com',
        phone_number: '08123456789',
        role: 'Kasir',
        created_at: dbUser.created_at,
        updated_at: dbUser.updated_at,
        tenant: {
          id: 1,
          name: 'Kopi Rembulan',
          initials: 'KO',
        },
      });
    });

    it('should throw NotFoundException if user is not found', async () => {
      mockPrisma.master_user.findUnique.mockResolvedValue(null);

      await expect(service.getProfile(999)).rejects.toThrow(NotFoundException);
    });
  });

  describe('verifyPin', () => {
    const validPin = '1234';
    const wrongPin = '9999';

    it('should successfully verify PIN and return new access_token with pin_verified true', async () => {
      const hashedPin = await bcrypt.hash(validPin, 10);
      const dbUser = {
        id: 1,
        tenant_id: 1,
        role: 'Kasir',
        name: 'Ayu Lestari',
        email: 'kasir@pos.com',
        pin_hash: hashedPin,
      };

      mockPrisma.master_user.findUnique.mockResolvedValue(dbUser);
      mockJwtService.signAsync.mockResolvedValue('new_verified_jwt_token');

      const result = await service.verifyPin(1, 1, { pin: validPin });

      expect(result).toEqual({
        access_token: 'new_verified_jwt_token',
        user: {
          id: dbUser.id,
          name: dbUser.name,
          email: dbUser.email,
          role: dbUser.role,
        },
      });
      expect(mockJwtService.signAsync).toHaveBeenCalledWith({
        id: dbUser.id,
        email: dbUser.email,
        name: dbUser.name,
        tenant_id: dbUser.tenant_id,
        role: dbUser.role,
        pin_verified: true,
      });
    });

    it('should throw UnauthorizedException with message "PIN tidak sesuai" if PIN is wrong', async () => {
      const hashedPin = await bcrypt.hash(validPin, 10);
      const dbUser = {
        id: 1,
        tenant_id: 1,
        role: 'Kasir',
        name: 'Ayu Lestari',
        email: 'kasir@pos.com',
        pin_hash: hashedPin,
      };

      mockPrisma.master_user.findUnique.mockResolvedValue(dbUser);

      await expect(service.verifyPin(1, 1, { pin: wrongPin })).rejects.toThrow(
        new UnauthorizedException('PIN tidak sesuai'),
      );
    });

    it('should throw UnauthorizedException if pin_hash does not exist on account', async () => {
      const dbUser = {
        id: 1,
        tenant_id: 1,
        role: 'Kasir',
        name: 'Ayu Lestari',
        email: 'kasir@pos.com',
        pin_hash: null,
      };

      mockPrisma.master_user.findUnique.mockResolvedValue(dbUser);

      await expect(service.verifyPin(1, 1, { pin: validPin })).rejects.toThrow(
        new UnauthorizedException('PIN tidak sesuai'),
      );
    });

    it('should throw UnauthorizedException if tenant does not match user account', async () => {
      const hashedPin = await bcrypt.hash(validPin, 10);
      const dbUser = {
        id: 1,
        tenant_id: 2, // different tenant
        role: 'Kasir',
        name: 'Ayu Lestari',
        email: 'kasir@pos.com',
        pin_hash: hashedPin,
      };

      mockPrisma.master_user.findUnique.mockResolvedValue(dbUser);

      await expect(service.verifyPin(1, 1, { pin: validPin })).rejects.toThrow(
        new UnauthorizedException('PIN tidak sesuai'),
      );
    });

    it('should throw BadRequestException if PIN is not exactly 4 digits', async () => {
      await expect(service.verifyPin(1, 1, { pin: '12' })).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.verifyPin(1, 1, { pin: '12345' })).rejects.toThrow(
        BadRequestException,
      );
      await expect(service.verifyPin(1, 1, { pin: 'abcd' })).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('akun nonaktif', () => {
    it('login ditolak bila is_active false', async () => {
      mockPrisma.master_user.findUnique.mockResolvedValue({
        id: 1,
        email: 'x@pos.com',
        password: await bcrypt.hash('secret', 4),
        is_active: false,
      });
      await expect(
        service.login({ email: 'x@pos.com', password: 'secret' }),
      ).rejects.toThrow('Akun Anda dinonaktifkan');
    });

    it('verifyPin mencatat last_active_at', async () => {
      mockPrisma.master_user.findUnique.mockResolvedValue({
        id: 1,
        tenant_id: 1,
        email: 'x@pos.com',
        pin_hash: await bcrypt.hash('1234', 4),
        is_active: true,
      });
      mockJwtService.signAsync.mockResolvedValue('token');
      await service.verifyPin(1, 1, { pin: '1234' });
      expect(mockPrisma.master_user.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { last_active_at: expect.any(Date) },
      });
    });
  });
});
