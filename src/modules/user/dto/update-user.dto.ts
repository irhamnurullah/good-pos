import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { ALL_ROLES } from '@common/constants/roles';
import { trimString } from '@common/utils/transform.util';

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @MinLength(1, { message: 'Nama tidak boleh kosong' })
  @MaxLength(255)
  @Transform(trimString)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  @Transform(trimString)
  phone_number?: string;

  @IsOptional()
  @IsIn(ALL_ROLES, { message: 'Role harus Pemilik, Supervisor, atau Kasir' })
  role?: string;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;

  @IsOptional()
  @IsString()
  @MinLength(6, { message: 'Password minimal 6 karakter' })
  @MaxLength(100)
  password?: string;

  @IsOptional()
  @Matches(/^\d{4}$/, { message: 'PIN harus tepat 4 digit angka' })
  pin?: string;
}
