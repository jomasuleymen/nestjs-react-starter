import { type AuthenticatedUser, CurrentUser, Roles } from '@modules/auth';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Put,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { AccessService } from './access.service';
import { AccessDto, RoleDto, setRolesSchema, type SetRolesDto } from './dto/access.dto';

@ApiTags('access')
@Roles('admin')
@Controller()
export class AccessController {
  constructor(private readonly service: AccessService) {}

  @Get('roles')
  listRoles(): Promise<RoleDto[]> {
    return this.service.listRoles();
  }

  @Get('users/:id/access')
  getAccess(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AccessDto> {
    return this.service.getAccess(actor, id);
  }

  @Put('users/:id/roles')
  @HttpCode(HttpStatus.NO_CONTENT)
  setRoles(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: setRolesSchema }) input: SetRolesDto,
  ): Promise<void> {
    return this.service.setRoles(actor, id, input);
  }
}
