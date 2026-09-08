// src/common/pipes/decrypt-id.pipe.ts
import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common';
import { IdCipher } from '../utils/cipher.util';

@Injectable()
export class DecryptIdPipe implements PipeTransform {
  transform(value: any) {
    if (!value) return value as number;
    try {
      return IdCipher.decrypt(value);
    } catch {
      throw new BadRequestException(
        'ID parameter tidak valid / gagal didekripsi',
      );
    }
  }
}
