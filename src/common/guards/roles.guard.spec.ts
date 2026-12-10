import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RolesGuard } from './roles.guard';

describe('RolesGuard', () => {
  let reflector: Reflector;
  let guard: RolesGuard;

  const ctx = (user?: { role?: string }) =>
    ({
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({ getRequest: () => ({ user }) }),
    }) as unknown as ExecutionContext;

  beforeEach(() => {
    reflector = new Reflector();
    guard = new RolesGuard(reflector);
  });

  it('mengizinkan jika endpoint tidak memakai @Roles', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    expect(guard.canActivate(ctx({ role: 'Kasir' }))).toBe(true);
  });

  it('mengizinkan role yang terdaftar', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['Pemilik']);
    expect(guard.canActivate(ctx({ role: 'Pemilik' }))).toBe(true);
  });

  it('menolak role yang tidak terdaftar', () => {
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue(['Pemilik', 'Supervisor']);
    expect(() => guard.canActivate(ctx({ role: 'Kasir' }))).toThrow(
      ForbiddenException,
    );
  });

  it('menolak jika user tidak ada', () => {
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(['Pemilik']);
    expect(() => guard.canActivate(ctx(undefined))).toThrow(ForbiddenException);
  });
});
