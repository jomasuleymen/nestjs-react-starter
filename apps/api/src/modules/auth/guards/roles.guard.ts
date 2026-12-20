import type { ActionKey } from '@modules/access/actions';
import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthenticatedRequest } from '../auth.types';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { ACTION_KEY, ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, targets)) {
      return true;
    }

    const roles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, targets);
    const action = this.reflector.getAllAndOverride<ActionKey>(ACTION_KEY, targets);
    const { user } = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (
      (roles && !user?.roles.some(({ key }) => roles.includes(key))) ||
      (action && !user?.effectiveActions[action])
    ) {
      throw new ForbiddenException('Недостаточно прав');
    }

    return true;
  }
}
