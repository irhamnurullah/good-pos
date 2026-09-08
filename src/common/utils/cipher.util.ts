// src/common/utils/id-cipher.util.ts
import * as crypto from 'crypto';

// Gunakan key dari environment variable (.env) di produksi
const secretKey: string = process.env.SECRET_KEY as string;

const ALGORITHM = 'aes-256-cbc';
const SECRET_KEY = crypto.scryptSync(secretKey, 'salt', 32);
const IV_LENGTH = 16;

export class IdCipher {
  static encrypt(id: number | string): string {
    if (!id) return id as string;
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, SECRET_KEY, iv);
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
      const decipher = crypto.createDecipheriv(ALGORITHM, SECRET_KEY, iv);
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
