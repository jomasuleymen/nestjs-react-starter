import { Module } from '@nestjs/common';
import type { Request } from 'express';
import { ClsModule, type ClsService } from 'nestjs-cls';
import { randomUUID } from 'node:crypto';
import { getRequestPath } from '../http/request-path';
import { RequestContextService } from './request-context.service';
import type { RequestContext } from './request-context.types';

function setupRequestContext(cls: ClsService<RequestContext>, request: Request): void {
  const id = request.header('x-request-id');
  const requestId = id && /^[\w.:-]{1,128}$/.test(id) ? id : randomUUID();
  request.id = requestId;
  cls.set('requestId', requestId);
  cls.set('clientIp', request.ip);
  cls.set('userAgent', request.header('user-agent')?.slice(0, 512));
  cls.set('method', request.method);
  cls.set('path', getRequestPath(request.originalUrl));
}

@Module({
  imports: [
    ClsModule.forRoot({
      middleware: { mount: true, saveReq: false, saveRes: false, setup: setupRequestContext },
    }),
  ],
  providers: [RequestContextService],
  exports: [ClsModule, RequestContextService],
})
export class RequestContextModule {}
