import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '@common/decorators/roles.decorator';
import type { UserPayload } from '@common/decorators/currnet-user.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<string[] | undefined>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!roles || roles.length === 0) return true;

    const request = context.switchToHttp().getRequest<{ user?: UserPayload }>();
    const role = request.user?.role;

    if (!role || !roles.includes(role)) {
      throw new ForbiddenException('Anda tidak memiliki akses ke fitur ini');
    }

    return true;
  }
}
