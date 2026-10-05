import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface StandardResponse<T> {
  status: number;
  data: T;
  message?: string;
}

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<
  T,
  StandardResponse<T>
> {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<StandardResponse<T>> {
    return next.handle().pipe(
      map((res) => {
        const response = context.switchToHttp().getResponse();
        const statusCode = response.statusCode;

        if (
          res &&
          typeof res === 'object' &&
          !Array.isArray(res) &&
          'message' in res &&
          'data' in res
        ) {
          return {
            status: res.status ?? statusCode,
            data: res.data ?? null,
            message: res.message,
          };
        }

        return {
          status: statusCode,
          data: res ?? null,
        };
      }),
    );
  }
}
