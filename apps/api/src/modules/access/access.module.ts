import { AuditModule } from '@modules/audit/audit.module';
import { Module } from '@nestjs/common';
import { AccessController } from './access.controller';
import { AccessService } from './access.service';

@Module({
  imports: [AuditModule],
  controllers: [AccessController],
  providers: [AccessService],
})
export class AccessModule {}
