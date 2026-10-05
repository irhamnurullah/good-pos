import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtAuthGuard } from './jwt-auth.guard';
import { IS_PUBLIC_KEY } from '@/common/decorators/public.decorator';
import { ALLOW_UNVERIFIED_PIN_KEY } from '@/common/decorators/allow-unverified-pin.decorator';
import { AuthGuard } from '@nestjs/passport';

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;
  let reflector: Reflector;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new JwtAuthGuard(reflector);
  });

  const createMockContext = (options: {
    isPublic?: boolean;
    allowUnverifiedPin?: boolean;
    user?: any;
    method?: string;
    path?: string;
  }): ExecutionContext => {
    const request = {
      user: options.user,
      method: options.method || 'GET',
      path: options.path || '/order',
      route: { path: options.path || '/order' },
    };

    return {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: jest.fn().mockReturnValue({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;
  };

  it('harus mengizinkan akses jika route beranotasi @Public()', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => {
      if (key === IS_PUBLIC_KEY) return true;
      return false;
    });

    const context = createMockContext({ isPublic: true });
    const result = await guard.canActivate(context);

    expect(result).toBe(true);
  });

  it('harus menolak request pada route terproteksi jika pin_verified bukan true', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation(() => false);
    jest
      .spyOn(AuthGuard('jwt').prototype, 'canActivate')
      .mockResolvedValue(true);

    const context = createMockContext({
      user: { id: 1, email: 'kasir@pos.com', pin_verified: false },
      path: '/order',
      method: 'POST',
    });

    await expect(guard.canActivate(context)).rejects.toThrow(
      new UnauthorizedException('PIN belum diverifikasi'),
    );
  });

  it('harus mengizinkan request pada route terproteksi jika pin_verified adalah true', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation(() => false);
    jest
      .spyOn(AuthGuard('jwt').prototype, 'canActivate')
      .mockResolvedValue(true);

    const context = createMockContext({
      user: { id: 1, email: 'kasir@pos.com', pin_verified: true },
      path: '/order',
      method: 'POST',
    });

    const result = await guard.canActivate(context);
    expect(result).toBe(true);
  });

  it('harus mengizinkan pengecualian untuk GET /auth/profile meski pin_verified false', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => {
      if (key === ALLOW_UNVERIFIED_PIN_KEY) return true;
      return false;
    });
    jest
      .spyOn(AuthGuard('jwt').prototype, 'canActivate')
      .mockResolvedValue(true);

    const context = createMockContext({
      user: { id: 1, email: 'kasir@pos.com', pin_verified: false },
      path: '/auth/profile',
      method: 'GET',
    });

    const result = await guard.canActivate(context);
    expect(result).toBe(true);
  });

  it('harus mengizinkan pengecualian untuk POST /auth/pin meski pin_verified false', async () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => {
      if (key === ALLOW_UNVERIFIED_PIN_KEY) return true;
      return false;
    });
    jest
      .spyOn(AuthGuard('jwt').prototype, 'canActivate')
      .mockResolvedValue(true);

    const context = createMockContext({
      user: { id: 1, email: 'kasir@pos.com', pin_verified: false },
      path: '/auth/pin',
      method: 'POST',
    });

    const result = await guard.canActivate(context);
    expect(result).toBe(true);
  });
});
