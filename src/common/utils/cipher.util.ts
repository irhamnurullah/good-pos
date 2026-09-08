// src/common/utils/id-cipher.util.ts
import * as crypto from 'crypto';
import 'dotenv/config';

const ALGORITHM = 'aes-256-cbc';
const IV_LENGTH = 16;

// Lazy initialization — SECRET_KEY digenerate saat pertama kali dipakai
let _secretKey: Buffer | null = null;

function getSecretKey(): Buffer {
  if (!_secretKey) {
    const secret = process.env.SECRET_KEY;
    if (!secret) {
      throw new Error(
        'SECRET_KEY environment variable is not set. Please add SECRET_KEY to your .env file.',
      );
    }
    _secretKey = crypto.scryptSync(secret, 'salt', 32);
  }
  return _secretKey;
}

export class IdCipher {
  static encrypt(id: number | string): string {
    if (!id) return id as string;
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, getSecretKey(), iv);
    let encrypted = cipher.update(String(id), 'utf8', 'hex');
    encrypted += cipher.final('hex');
    // Format: iv:encryptedData (hex)
    return `${iv.toString('hex')}:${encrypted}`;
  }

  static decrypt(encryptedId: string): number | string {
    try {
      if (
        !encryptedId ||
        typeof encryptedId !== 'string' ||
        !encryptedId.includes(':')
      ) {
        return encryptedId;
      }
      const [ivHex, encryptedText] = encryptedId.split(':');
      const iv = Buffer.from(ivHex, 'hex');
      const decipher = crypto.createDecipheriv(ALGORITHM, getSecretKey(), iv);
      let decrypted = decipher.update(encryptedText, 'hex', 'utf8');
      decrypted += decipher.final('utf8');

      // Jika aslinya integer, kembalikan integer
      return isNaN(Number(decrypted)) ? decrypted : Number(decrypted);
    } catch (err: unknown) {
      console.error(err);
      throw new Error('Invalid or corrupted ID token');
    }
  }
}

