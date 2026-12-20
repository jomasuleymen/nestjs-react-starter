import type { RequestUser } from '@common/request-context';
import { CurrentUser } from '@modules/auth/decorators/current-user.decorator';
import { RequireAction } from '@modules/auth/decorators/roles.decorator';
import { Controller, Get, Header, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AuditService } from './audit.service';
import { AuditPageDto, auditSearchSchema, type AuditSearchDto } from './dto/audit.dto';

@ApiTags('audit')
@Controller('audit-logs')
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Get()
  @RequireAction('audit.view')
  @Header('Cache-Control', 'no-store')
  list(@Query({ schema: auditSearchSchema }) query: AuditSearchDto): Promise<AuditPageDto> {
    return this.audit.list(query);
  }

  @Get('export')
  @RequireAction('audit.view')
  @Header('Cache-Control', 'no-store')
  exportPage(
    @CurrentUser() actor: RequestUser,
    @Query({ schema: auditSearchSchema }) query: AuditSearchDto,
  ): Promise<AuditPageDto> {
    return this.audit.list(query, actor);
  }
}
