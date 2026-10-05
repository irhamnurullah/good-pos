import { IS_PUBLIC_KEY } from '@/common/decorators/public.decorator';
import { ALLOW_UNVERIFIED_PIN_KEY } from '@/common/decorators/allow-unverified-pin.decorator';
import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { isObservable, firstValueFrom } from 'rxjs';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private reflector: Reflector) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) return true;

    const canActivateResult = super.canActivate(context);
    const canActivate =
      typeof canActivateResult === 'boolean'
        ? canActivateResult
        : isObservable(canActivateResult)
          ? await firstValueFrom(canActivateResult)
          : await canActivateResult;

    if (!canActivate) return false;

    const allowUnverifiedPin = this.reflector.getAllAndOverride<boolean>(
      ALLOW_UNVERIFIED_PIN_KEY,
      [context.getHandler(), context.getClass()],
    );

    const request = context.switchToHttp().getRequest();
    const path = request?.route?.path || request?.path || request?.url || '';
    const isProfileOrPinRoute =
      (request?.method === 'GET' && path.includes('/auth/profile')) ||
      (request?.method === 'POST' && path.includes('/auth/pin'));

    if (allowUnverifiedPin || isProfileOrPinRoute) {
      return true;
    }

    const user = request?.user;
    if (!user || user.pin_verified !== true) {
      throw new UnauthorizedException('PIN belum diverifikasi');
    }

    return true;
  }
}
