// src/common/interceptors/encrypt-id.interceptor.ts
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { IdCipher } from '../utils/cipher.util';

@Injectable()
export class EncryptIdInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(map((data) => this.encryptIdsRecursively(data)));
  }

  private encryptIdsRecursively(data: any): any {
    if (data === null || data === undefined) return data;

    if (Array.isArray(data)) {
      return data.map((item) => this.encryptIdsRecursively(item));
    }

    if (typeof data === 'object' && !(data instanceof Date)) {
      const transformed: any = {};
      for (const [key, value] of Object.entries(data)) {
        // Enkripsi jika field bernama 'id' atau berakhiran 'Id' (misal: userId, todoId)
        if (
          (key === 'id' || key.endsWith('Id') || key.endsWith('_id')) &&
          (typeof value === 'number' || typeof value === 'string')
        ) {
          transformed[key] = IdCipher.encrypt(value);
        } else {
          transformed[key] = this.encryptIdsRecursively(value);
        }
      }
      return transformed;
    }

    return data;
  }
}
