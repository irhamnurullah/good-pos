import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '@database/prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { VerifyPinDto } from './dto/verify-pin.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existingUser = await this.prisma.master_user.findUnique({
      where: { email: dto.email },
    });

    if (existingUser) {
      throw new ConflictException('Email sudah terdaftar');
    }

    const saltRounds = Number(process.env.BCRYPT_SALT_ROUND) || 10;
    const hashedPassword = await bcrypt.hash(dto.password, saltRounds);

    const defaultTenant = await this.prisma.master_tenant.findFirst();
    const tenantId = defaultTenant?.id ?? 1;

    const user = await this.prisma.master_user.create({
      data: {
        tenant_id: tenantId,
        role: 'Kasir',
        name: dto.name,
        email: dto.email,
        phone_number: dto.phone_number,
        password: hashedPassword,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone_number: true,
        created_at: true,
        updated_at: true,
      },
    });

    return user;
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.master_user.findUnique({
      where: { email: dto.email },
    });

    if (!user) {
      throw new UnauthorizedException('Email atau password salah');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Email atau password salah');
    }

    if (user.is_active === false) {
      throw new UnauthorizedException(
        'Akun Anda dinonaktifkan. Hubungi pemilik usaha.',
      );
    }

    const payload = {
      id: user.id,
      email: user.email,
      name: user.name,
      tenant_id: user.tenant_id,
      role: user.role,
      pin_verified: false,
    };

    const access_token = await this.jwtService.signAsync(payload);

    return {
      access_token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    };
  }

  async getProfile(userId: number) {
    const user = await this.prisma.master_user.findUnique({
      where: { id: userId },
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

    if (!user) {
      throw new NotFoundException(`User dengan ID ${userId} tidak ditemukan`);
    }

    const { master_tenant, ...userData } = user;
    return {
      ...userData,
      tenant: master_tenant
        ? {
            id: master_tenant.id,
            name: master_tenant.name,
            initials: master_tenant.initials,
          }
        : null,
    };
  }

  async verifyPin(
    userId: number,
    tenantId: number | undefined,
    dto: VerifyPinDto,
  ) {
    if (!dto.pin || !/^\d{4}$/.test(dto.pin)) {
      throw new BadRequestException('PIN harus tepat 4 digit angka');
    }

    const user = await this.prisma.master_user.findUnique({
      where: { id: userId },
    });

    if (
      !user ||
      !user.pin_hash ||
      (tenantId !== undefined && user.tenant_id !== tenantId)
    ) {
      throw new UnauthorizedException('PIN tidak sesuai');
    }

    const isPinValid = await bcrypt.compare(dto.pin, user.pin_hash);
    if (!isPinValid) {
      throw new UnauthorizedException('PIN tidak sesuai');
    }

    if (user.is_active === false) {
      throw new UnauthorizedException(
        'Akun Anda dinonaktifkan. Hubungi pemilik usaha.',
      );
    }

    await this.prisma.master_user.update({
      where: { id: user.id },
      data: { last_active_at: new Date() },
    });

    const payload = {
      id: user.id,
      email: user.email,
      name: user.name,
      tenant_id: user.tenant_id,
      role: user.role,
      pin_verified: true,
    };

    const access_token = await this.jwtService.signAsync(payload);

    return {
      access_token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    };
  }
}
