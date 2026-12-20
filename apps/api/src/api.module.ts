import { AuditController } from '@modules/audit/audit.controller';
import { CustomersModule } from '@modules/customers/customers.module';
import { UsersModule } from '@modules/users/users.module';
import { AccessModule } from '@modules/access/access.module';
import { RequestAudit } from '@common/http/request-audit';
import { AuditModule } from '@modules/audit/audit.module';
import { AuditService } from '@modules/audit/audit.service';
import { ApiExceptionFilter } from '@app/api/errors/api-exception.filter';
import { InfrastructureModule } from '@infra/infrastructure.module';
import { AuthModule } from '@modules/auth/auth.module';
import { FilesModule } from '@modules/files/files.module';
import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import ms from 'ms';

@Module({
  imports: [
    InfrastructureModule,
    ThrottlerModule.forRoot([
      {
        ttl: ms('1m'),
        limit: 360,
      },
    ]),
    AuditModule,
    AuthModule,
    FilesModule,
    UsersModule,
    CustomersModule,
    AccessModule,
  ],
  controllers: [AuditController],
  providers: [
    { provide: RequestAudit, useExisting: AuditService },
    {
      provide: APP_FILTER,
      useClass: ApiExceptionFilter,
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class ApiModule {}
