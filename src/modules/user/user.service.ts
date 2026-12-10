import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '@database/prisma/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

const USER_SELECT = {
  id: true,
  name: true,
  email: true,
  phone_number: true,
  role: true,
  is_active: true,
  last_active_at: true,
  created_at: true,
  updated_at: true,
} as const;

@Injectable()
export class UserService {
  constructor(private readonly prisma: PrismaService) {}

  private get saltRounds() {
    return Number(process.env.BCRYPT_SALT_ROUND) || 10;
  }

  findAll(tenantId: number) {
    return this.prisma.master_user.findMany({
      where: { tenant_id: tenantId },
      orderBy: [{ created_at: 'asc' }],
      select: USER_SELECT,
    });
  }

  async create(tenantId: number, dto: CreateUserDto) {
    const existing = await this.prisma.master_user.findUnique({
      where: { email: dto.email },
    });
    if (existing) {
      throw new ConflictException('Email sudah terdaftar');
    }

    const [password, pinHash] = await Promise.all([
      bcrypt.hash(dto.password, this.saltRounds),
      bcrypt.hash(dto.pin, this.saltRounds),
    ]);

    return this.prisma.master_user.create({
      data: {
        tenant_id: tenantId,
        name: dto.name,
        email: dto.email,
        phone_number: dto.phone_number ?? '',
        role: dto.role,
        password,
        pin_hash: pinHash,
      },
      select: USER_SELECT,
    });
  }

  async update(
    tenantId: number,
    actorId: number,
    id: number,
    dto: UpdateUserDto,
  ) {
    const user = await this.prisma.master_user.findFirst({
      where: { id, tenant_id: tenantId },
    });
    if (!user) {
      throw new NotFoundException(`Pengguna dengan ID ${id} tidak ditemukan`);
    }

    if (id === actorId) {
      if (dto.is_active === false) {
        throw new BadRequestException(
          'Anda tidak dapat menonaktifkan akun sendiri',
        );
      }
      if (dto.role && dto.role !== user.role) {
        throw new BadRequestException(
          'Anda tidak dapat mengubah peran akun sendiri',
        );
      }
    }

    const { password, pin, ...rest } = dto;
    const data: Record<string, unknown> = { ...rest, updated_at: new Date() };
    if (password) data.password = await bcrypt.hash(password, this.saltRounds);
    if (pin) data.pin_hash = await bcrypt.hash(pin, this.saltRounds);

    return this.prisma.master_user.update({
      where: { id },
      data,
      select: USER_SELECT,
    });
  }
}
