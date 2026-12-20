import { resolveAccess } from '@modules/access/policy';
import { UserStatus } from '@generated/prisma/client';
import { PrismaService } from '@infra/database/prisma.service';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuditService } from '@modules/audit/audit.service';
import { AuthSessionService } from './auth-session.service';
import { AuthTokenService } from './auth-token.service';
import { AuthenticatedUser, AuthSessionResult, SessionMetadata, TokenPair } from './auth.types';
import { LoginDto } from './dto/login.dto';
import { PasswordService } from './password.service';

@Injectable()
export class AuthService {
  constructor(
    private readonly audit: AuditService,
    private readonly prisma: PrismaService,
    private readonly passwordService: PasswordService,
    private readonly authSessionService: AuthSessionService,
    private readonly authTokenService: AuthTokenService,
  ) {}

  async login(dto: LoginDto, sessionMetadata: SessionMetadata): Promise<AuthSessionResult> {
    const user = await this.prisma.user.findUnique({
      where: { login: dto.login.trim().toLowerCase() },
      select: {
        id: true,
        login: true,
        passwordHash: true,
        role: true,
        status: true,
      },
    });

    if (!user?.passwordHash || user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('Неверный логин или пароль');
    }

    const isPasswordValid = await this.passwordService.verifyPassword(
      dto.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException('Неверный логин или пароль');
    }

    const { id, login, role, passwordHash } = user;
    const upgrade = passwordHash.startsWith('$2')
      ? await this.passwordService.upgradePassword(dto.password)
      : undefined;
    const authUser = await this.prisma.$transaction(async (tx) => {
      const now = new Date();
      const matched = await tx.user.updateMany({
        where: { id, login, status: 'ACTIVE', passwordHash },
        data: { lastLoginAt: now, passwordHash: upgrade },
      });
      if (!matched.count) throw new UnauthorizedException('Неверный логин или пароль');
      const session = await this.authSessionService.createSession(tx, id, sessionMetadata, now);
      await this.audit.record(tx, {
        actorId: id,
        category: 'SECURITY',
        action: 'auth.login',
        entityType: 'User',
        entityId: id,
      });
      return { id, login, role, sessionId: session.id, ...(await resolveAccess(tx, id, now)) };
    });
    const [accessToken, refreshToken] = await Promise.all([
      this.authTokenService.signAccessToken(authUser, authUser.sessionId),
      this.authTokenService.signRefreshToken(authUser.id, authUser.sessionId),
    ]);
    return { accessToken, refreshToken, user: authUser };
  }

  async refresh(refreshToken: string | undefined): Promise<TokenPair> {
    const refreshPayload = await this.authTokenService.verify(refreshToken, 'refresh');
    if (!refreshPayload) throw new UnauthorizedException();
    const user = await this.authSessionService.findActiveUser(
      refreshPayload.sid,
      refreshPayload.sub,
    );
    if (!user) {
      throw new UnauthorizedException('Недействительный токен');
    }

    const [accessToken, nextRefreshToken] = await Promise.all([
      this.authTokenService.signAccessToken(user, refreshPayload.sid),
      this.authTokenService.signRefreshToken(user.id, refreshPayload.sid),
    ]);

    return {
      accessToken,
      refreshToken: nextRefreshToken,
    };
  }

  async logout(refreshToken?: string, authorization?: string): Promise<void> {
    const accessToken = authorization?.match(/^Bearer\s+(\S+)$/i)?.[1];
    const session =
      (await this.authTokenService.verify(refreshToken, 'refresh')) ??
      (await this.authTokenService.verify(accessToken, 'access'));
    if (session)
      await this.authSessionService.revokeSession(session.sid, session.sub, session.sub, true);
  }

  async validateAccessToken(token: string): Promise<AuthenticatedUser> {
    const session = await this.authTokenService.verify(token, 'access');
    if (!session) throw new UnauthorizedException('Недействительный токен');
    const user = await this.authSessionService.findActiveUser(session.sid, session.sub);
    if (!user) throw new UnauthorizedException('Сессия недействительна');
    return user;
  }
}
