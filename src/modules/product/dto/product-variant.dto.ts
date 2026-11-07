import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';
import { DecryptId } from '@common/decorators/transform-decrypt-id.decorator';
import { trimString } from '@common/utils/transform.util';

export class ProductVariantDto {
  /** Isi untuk mengubah varian yang sudah ada; kosongkan untuk varian baru. */
  @IsOptional()
  @DecryptId()
  @IsInt({ message: 'id varian tidak valid' })
  id?: number;

  @IsNotEmpty({ message: 'Nama varian tidak boleh kosong' })
  @IsString()
  @MaxLength(100)
  @Transform(trimString)
  name: string;

  /** Selisih harga terhadap harga dasar produk (boleh 0). */
  @IsOptional()
  @IsInt()
  @Min(0, { message: 'Tambahan harga varian minimal 0' })
  @Type(() => Number)
  price_delta?: number;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}
