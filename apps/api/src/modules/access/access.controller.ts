import { type AuthenticatedUser, CurrentUser, Roles } from '@modules/auth';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { ApiParam, ApiTags } from '@nestjs/swagger';
import { AccessService } from './access.service';
import { ACTION_KEYS, ADMIN_ROLE, levelsFor } from '@starter/access';
import { CatalogService } from './catalog.service';
import { AccessDto, RoleDto, setRolesSchema, type SetRolesDto } from './dto/access.dto';
import { ActionDto } from './dto/action.dto';
import {
  createRoleSchema,
  type CreateRoleDto,
  createPermissionSchema,
  type CreatePermissionDto,
  updateRoleSchema,
  type UpdateRoleDto,
  updatePermissionSchema,
  type UpdatePermissionDto,
  deleteGroupSchema,
  type DeleteGroupDto,
  setOverrideSchema,
  type SetOverrideDto,
  previewSchema,
  type PreviewAccessDto,
  PermissionDto,
} from './dto/catalog.dto';

@ApiTags('access')
@Roles(ADMIN_ROLE)
@Controller()
export class AccessController {
  constructor(
    private readonly service: AccessService,
    private readonly catalog: CatalogService,
  ) {}

  @Get('roles')
  listRoles(): Promise<RoleDto[]> {
    return this.catalog.listRoles();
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

  @Get('actions')
  listActions(): ActionDto[] {
    return ACTION_KEYS.map((key) => ({ key, levels: levelsFor(key) }));
  }

  @Put('users/:id/overrides/:actionKey')
  @ApiParam({ name: 'actionKey', enum: [...ACTION_KEYS], enumName: 'ActionKey' })
  @HttpCode(HttpStatus.NO_CONTENT)
  setOverride(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('actionKey') actionKey: string,
    @Body({ schema: setOverrideSchema }) input: SetOverrideDto,
  ): Promise<void> {
    return this.service.setOverride(actor, id, actionKey, input);
  }

  @Post('access/preview')
  @HttpCode(HttpStatus.OK)
  preview(
    @CurrentUser() actor: AuthenticatedUser,
    @Body({ schema: previewSchema }) input: PreviewAccessDto,
  ): Promise<AccessDto> {
    return this.service.preview(actor, input);
  }

  @Get('permissions')
  listPermissions(): Promise<PermissionDto[]> {
    return this.catalog.listPermissions();
  }

  @Get('roles/:id')
  getRole(@Param('id', ParseUUIDPipe) id: string): Promise<RoleDto> {
    return this.catalog.getRole(id);
  }

  @Post('roles')
  createRole(
    @CurrentUser() actor: AuthenticatedUser,
    @Body({ schema: createRoleSchema }) input: CreateRoleDto,
  ): Promise<RoleDto> {
    return this.catalog.saveRole(actor, input);
  }

  @Patch('roles/:id')
  updateRole(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: updateRoleSchema }) input: UpdateRoleDto,
  ): Promise<RoleDto> {
    return this.catalog.saveRole(actor, { ...input, id });
  }

  @Delete('roles/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteRole(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: deleteGroupSchema }) input: DeleteGroupDto,
  ): Promise<void> {
    return this.catalog.deleteRole(actor, id, input.reason);
  }

  @Get('permissions/:id')
  getPermission(@Param('id', ParseUUIDPipe) id: string): Promise<PermissionDto> {
    return this.catalog.getPermission(id);
  }

  @Post('permissions')
  createPermission(
    @CurrentUser() actor: AuthenticatedUser,
    @Body({ schema: createPermissionSchema }) input: CreatePermissionDto,
  ): Promise<PermissionDto> {
    return this.catalog.savePermission(actor, input);
  }

  @Patch('permissions/:id')
  updatePermission(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: updatePermissionSchema }) input: UpdatePermissionDto,
  ): Promise<PermissionDto> {
    return this.catalog.savePermission(actor, { ...input, id });
  }

  @Delete('permissions/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deletePermission(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: deleteGroupSchema }) input: DeleteGroupDto,
  ): Promise<void> {
    return this.catalog.deletePermission(actor, id, input.reason);
  }
}
