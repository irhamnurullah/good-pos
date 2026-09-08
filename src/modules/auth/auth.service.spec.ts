import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from '@database/prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import {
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
      mockPrisma.master_user.findUnique.mockResolvedValue({ id: 1, email: registerDto.email });

      await expect(service.register(registerDto)).rejects.toThrow(ConflictException);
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
      });
    });

    it('should throw UnauthorizedException if user not found', async () => {
      mockPrisma.master_user.findUnique.mockResolvedValue(null);

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
    });

    it('should throw UnauthorizedException if password is invalid', async () => {
      const dbUser = {
        id: 1,
        name: 'John Doe',
        email: loginDto.email,
        password: 'hashed_different_password',
      };
      mockPrisma.master_user.findUnique.mockResolvedValue(dbUser);

      await expect(service.login(loginDto)).rejects.toThrow(UnauthorizedException);
    });
  });

  describe('getProfile', () => {
    it('should return user profile without password', async () => {
      const userProfile = {
        id: 1,
        name: 'John Doe',
        email: 'john@example.com',
        phone_number: '08123456789',
        created_at: new Date(),
        updated_at: new Date(),
      };

      mockPrisma.master_user.findUnique.mockResolvedValue(userProfile);

      const result = await service.getProfile(1);

      expect(mockPrisma.master_user.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        select: {
          id: true,
          name: true,
          email: true,
          phone_number: true,
          created_at: true,
          updated_at: true,
        },
      });
      expect(result).toEqual(userProfile);
    });

    it('should throw NotFoundException if user is not found', async () => {
      mockPrisma.master_user.findUnique.mockResolvedValue(null);

      await expect(service.getProfile(999)).rejects.toThrow(NotFoundException);
    });
  });
});
