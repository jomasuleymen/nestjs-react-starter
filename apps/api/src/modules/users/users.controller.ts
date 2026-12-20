import { ADMIN_ROLE } from '@starter/access';
import { paginationSchema } from '@common/http/pagination.dto';
import { HistoryPageDto } from '@modules/audit/dto/history.dto';
import { CurrentUser, Roles, type AuthenticatedUser } from '@modules/auth';
import { AuthSessionService } from '@modules/auth/auth-session.service';
import { SessionDto } from '@modules/auth/dto/session.dto';
import {
  Controller,
  Body,
  Delete,
  Get,
  Header,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { z } from 'zod';
import {
  CreatedUserDto,
  revokeSessionSchema,
  type RevokeSessionDto,
  UserDto,
  UserLinkDto,
  UserPageDto,
  userProfileSchema,
  userSearchSchema,
  userStatusSchema,
  type UserProfileDto,
  type UserSearchDto,
  type UserStatusDto,
} from './dto/user.dto';
import { UsersService } from './users.service';

@ApiTags('users')
@Controller('users')
@Roles(ADMIN_ROLE)
export class UsersController {
  constructor(
    private readonly users: UsersService,
    private readonly sessionService: AuthSessionService,
  ) {}

  @Get()
  list(@Query({ schema: userSearchSchema }) query: UserSearchDto): Promise<UserPageDto> {
    return this.users.list(query);
  }

  @Get(':id')
  get(@Param('id', ParseUUIDPipe) id: string): Promise<UserDto> {
    return this.users.get(id);
  }

  @Post()
  @Header('Cache-Control', 'no-store')
  create(
    @CurrentUser() actor: AuthenticatedUser,
    @Body({ schema: userProfileSchema }) data: UserProfileDto,
  ): Promise<CreatedUserDto> {
    return this.users.create(actor, data);
  }

  @Patch(':id')
  update(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: userProfileSchema }) data: UserProfileDto,
  ): Promise<UserDto> {
    return this.users.update(actor, id, data);
  }

  @Patch(':id/status')
  @Header('Cache-Control', 'no-store')
  changeStatus(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body({ schema: userStatusSchema }) data: UserStatusDto,
  ): Promise<UserLinkDto> {
    return this.users.changeStatus(actor, id, data);
  }

  @Post(':id/activation-link')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  activationLink(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<UserLinkDto> {
    return this.users.issue(actor, id, 'ACTIVATION');
  }

  @Post(':id/reset-link')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  resetLink(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<UserLinkDto> {
    return this.users.issue(actor, id, 'PASSWORD_RESET');
  }

  @Get(':id/sessions')
  sessions(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<SessionDto[]> {
    return this.sessionService.list(id, actor.sessionId);
  }

  @Delete(':id/sessions/:sessionId')
  @HttpCode(204)
  revokeSession(
    @CurrentUser() actor: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('sessionId', ParseUUIDPipe) sessionId: string,
    @Body({ schema: revokeSessionSchema }) input: RevokeSessionDto,
  ): Promise<void> {
    return this.users.revoke(actor, id, sessionId, input.reason);
  }

  @Get(':id/history')
  history(
    @Param('id', ParseUUIDPipe) id: string,
    @Query({ schema: paginationSchema }) query: z.infer<typeof paginationSchema>,
  ): Promise<HistoryPageDto> {
    return this.users.history(id, query.page, query.size);
  }
}
