import { Throttle } from '@nestjs/throttler';
import { AuthSessionService } from './auth-session.service';
import { CredentialService } from './credential.service';
import { credentialSchema, type CredentialDto } from './dto/credential.dto';
import { SessionDto } from './dto/session.dto';
import { AUTH_COOKIE } from '@common/http/auth-cookie';
import { EnvConfigService } from '@infra/config/config.service';
import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { AuthenticatedUser, SessionMetadata } from './auth.types';
import { CurrentUser } from './decorators/current-user.decorator';
import { Public } from './decorators/public.decorator';
import { AuthResponseDto, AuthUserDto, RefreshResponseDto } from './dto/auth-response.dto';
import { loginSchema, type LoginDto } from './dto/login.dto';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly sessionsService: AuthSessionService,
    private readonly credentials: CredentialService,
    private readonly config: EnvConfigService,
  ) {}

  @Public()
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body({ schema: loginSchema }) dto: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<AuthResponseDto> {
    const authResponse = await this.authService.login(dto, this.getSessionMetadata(request));
    this.setRefreshCookie(response, authResponse.refreshToken);

    return AuthResponseDto.from(authResponse);
  }

  @Public('cookie')
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<RefreshResponseDto> {
    const refreshToken = this.getRefreshTokenFromCookie(request);
    const tokenPair = await this.authService.refresh(refreshToken);
    this.setRefreshCookie(response, tokenPair.refreshToken);

    return RefreshResponseDto.from(tokenPair);
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    response.clearCookie(AUTH_COOKIE.RefreshToken, this.cookieOptions());
    await this.authService.logout(
      this.getRefreshTokenFromCookie(request),
      request.headers.authorization,
    );
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('activate')
  @HttpCode(204)
  activate(@Body({ schema: credentialSchema }) dto: CredentialDto): Promise<void> {
    return this.credentials.consume('ACTIVATION', dto);
  }

  @Public()
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @Post('reset-password')
  @HttpCode(204)
  resetPassword(@Body({ schema: credentialSchema }) dto: CredentialDto): Promise<void> {
    return this.credentials.consume('PASSWORD_RESET', dto);
  }

  @Get('sessions')
  @Header('Cache-Control', 'no-store')
  sessions(@CurrentUser() user: AuthenticatedUser): Promise<SessionDto[]> {
    return this.sessionsService.list(user.id, user.sessionId);
  }

  @Delete('sessions/:id')
  @HttpCode(204)
  revokeSession(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.sessionsService.revokeSession(id, user.id, user.id);
  }

  @Post('activity')
  @HttpCode(204)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  activity(@CurrentUser() user: AuthenticatedUser): Promise<void> {
    return this.sessionsService.activity(user);
  }

  @Get('me')
  @Header('Cache-Control', 'no-store')
  async getMe(@CurrentUser() user: AuthenticatedUser): Promise<AuthUserDto> {
    return AuthUserDto.from(user);
  }

  private getRefreshTokenFromCookie(request: Request): string | undefined {
    const cookies: unknown = request.cookies;

    if (typeof cookies !== 'object' || cookies === null) {
      return undefined;
    }

    const refreshToken = (cookies as Record<string, unknown>)[AUTH_COOKIE.RefreshToken];

    return typeof refreshToken === 'string' ? refreshToken : undefined;
  }

  private getSessionMetadata(request: Request): SessionMetadata {
    return {
      userAgent: request.header('user-agent'),
      ipAddress: request.ip,
    };
  }

  private setRefreshCookie(response: Response, refreshToken: string): void {
    response.cookie(AUTH_COOKIE.RefreshToken, refreshToken, this.cookieOptions());
  }

  private cookieOptions() {
    return {
      httpOnly: true,
      secure: this.config.runtime.production,
      sameSite: 'lax',
      path: AUTH_COOKIE.Path,
    } as const;
  }
}
