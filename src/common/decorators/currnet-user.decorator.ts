import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

// 1. Definisikan bentuk data user yang dihasilkan dari JwtStrategy validate()
export interface UserPayload {
  id: number;
  email?: string;
  name?: string;
  username?: string;
  tenant_id?: number;
  role?: string;
  pin_verified?: boolean;
  [key: string]: unknown; // opsional: jika ada field dinamis lain
}

export const CurrentUser = createParamDecorator(
  (data: keyof UserPayload | undefined, ctx: ExecutionContext) => {
    // 2. Beri tipe pada Request Express
    const request = ctx
      .switchToHttp()
      .getRequest<Request & { user?: UserPayload }>();
    const user = request.user;

    // 3. Ambil data dengan aman
    return data && user ? user[data] : user;
  },
);
