/* eslint-disable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-argument, @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UserService } from './user.service';
import { PrismaService } from '@database/prisma/prisma.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn((v: string) => Promise.resolve(`hashed-${v}`)),
}));

describe('UserService', () => {
  let service: UserService;
  const mockPrisma = {
    master_user: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserService,
        { provide: PrismaService, useValue: mockPrisma },
      ],
    }).compile();
    service = module.get(UserService);
  });

  afterEach(() => jest.clearAllMocks());

  it('findAll hanya user tenant & tanpa password', async () => {
    mockPrisma.master_user.findMany.mockResolvedValue([]);
    await service.findAll(2);
    const args = mockPrisma.master_user.findMany.mock.calls[0][0];
    expect(args.where).toEqual({ tenant_id: 2 });
    expect(args.select.password).toBeUndefined();
    expect(args.select.pin_hash).toBeUndefined();
  });

  it('create menolak email terdaftar', async () => {
    mockPrisma.master_user.findUnique.mockResolvedValue({ id: 1 });
    await expect(
      service.create(2, {
        name: 'A',
        email: 'a@pos.com',
        role: 'Kasir',
        password: 'rahasia',
        pin: '1111',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('create meng-hash password dan PIN', async () => {
    mockPrisma.master_user.findUnique.mockResolvedValue(null);
    mockPrisma.master_user.create.mockResolvedValue({ id: 3 });
    await service.create(2, {
      name: 'A',
      email: 'a@pos.com',
      role: 'Kasir',
      password: 'rahasia',
      pin: '1111',
    });
    const { data } = mockPrisma.master_user.create.mock.calls[0][0];
    expect(data.password).toBe('hashed-rahasia');
    expect(data.pin_hash).toBe('hashed-1111');
    expect(data.tenant_id).toBe(2);
    expect(bcrypt.hash).toHaveBeenCalledTimes(2);
  });

  it('update NotFound untuk user tenant lain', async () => {
    mockPrisma.master_user.findFirst.mockResolvedValue(null);
    await expect(service.update(2, 1, 9, { name: 'X' })).rejects.toThrow(
      NotFoundException,
    );
  });

  it('tidak bisa menonaktifkan / mengubah role diri sendiri', async () => {
    mockPrisma.master_user.findFirst.mockResolvedValue({
      id: 1,
      role: 'Pemilik',
    });
    await expect(service.update(2, 1, 1, { is_active: false })).rejects.toThrow(
      BadRequestException,
    );
    await expect(service.update(2, 1, 1, { role: 'Kasir' })).rejects.toThrow(
      BadRequestException,
    );
  });

  it('update reset PIN di-hash', async () => {
    mockPrisma.master_user.findFirst.mockResolvedValue({
      id: 5,
      role: 'Kasir',
    });
    mockPrisma.master_user.update.mockResolvedValue({ id: 5 });
    await service.update(2, 1, 5, { pin: '9999', is_active: false });
    const { data } = mockPrisma.master_user.update.mock.calls[0][0];
    expect(data.pin_hash).toBe('hashed-9999');
    expect(data.is_active).toBe(false);
    expect(data.pin).toBeUndefined();
  });
});
