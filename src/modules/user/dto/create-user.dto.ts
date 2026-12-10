import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ALL_ROLES } from '@common/constants/roles';
import { trimLower, trimString } from '@common/utils/transform.util';

export class CreateUserDto {
  @IsNotEmpty({ message: 'Nama wajib diisi' })
  @IsString()
  @MaxLength(255)
  @Transform(trimString)
  name: string;

  @IsNotEmpty({ message: 'Email wajib diisi' })
  @IsEmail({}, { message: 'Format email tidak valid' })
  @MaxLength(255)
  @Transform(trimLower)
  email: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  @Transform(trimString)
  phone_number?: string;

  @IsNotEmpty()
  @IsIn(ALL_ROLES, { message: 'Role harus Pemilik, Supervisor, atau Kasir' })
  role: string;

  @IsNotEmpty({ message: 'Password wajib diisi' })
  @IsString()
  @MinLength(6, { message: 'Password minimal 6 karakter' })
  @MaxLength(100)
  password: string;

  @IsNotEmpty({ message: 'PIN wajib diisi' })
  @Matches(/^\d{4}$/, { message: 'PIN harus tepat 4 digit angka' })
  pin: string;
}
