import { Injectable } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import type { RequestContext, RequestUser } from './request-context.types';

@Injectable()
export class RequestContextService {
  constructor(private readonly cls: ClsService<RequestContext>) {}

  getContext(): Readonly<RequestContext> | undefined {
    return this.cls.get();
  }

  getRequestId(): string | undefined {
    return this.cls.get('requestId');
  }

  getClientIp(): string | undefined {
    return this.cls.get('clientIp');
  }

  getUser(): RequestUser | undefined {
    return this.cls.get('user');
  }

  setUser({ id, login, role }: RequestUser): void {
    this.cls.set('user', Object.freeze({ id, login, role }));
  }
}
