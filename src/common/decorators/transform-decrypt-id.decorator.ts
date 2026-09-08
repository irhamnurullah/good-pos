// src/common/decorators/transform-decrypt-id.decorator.ts
import { Transform } from 'class-transformer';
import { IdCipher } from '../utils/cipher.util';

export function DecryptId() {
  return Transform(({ value }: { value: unknown }) => {
    if (typeof value === 'string' && value.includes(':')) {
      return IdCipher.decrypt(value);
    }
    return value;
  });
}
