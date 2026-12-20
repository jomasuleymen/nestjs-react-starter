import { AuditModule } from '@modules/audit/audit.module';
import { Module } from '@nestjs/common';
import { AccessController } from './access.controller';
import { AccessService } from './access.service';
import { CatalogService } from './catalog.service';

@Module({
  imports: [AuditModule],
  controllers: [AccessController],
  providers: [AccessService, CatalogService],
})
export class AccessModule {}
