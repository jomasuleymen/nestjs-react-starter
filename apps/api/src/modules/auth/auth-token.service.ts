import { EnvConfigService } from '@infra/config/config.service';
import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { JWT_TOKEN_TYPE } from './auth.constants';
import { AuthenticatedUser, JwtAccessPayload, JwtRefreshPayload } from './auth.types';

@Injectable()
export class AuthTokenService {
  private readonly auth;

  constructor(
    private readonly jwtService: JwtService,
    config: EnvConfigService,
  ) {
    this.auth = config.auth;
  }

  signAccessToken(user: AuthenticatedUser, sessionId: string): Promise<string> {
    const accessPayload: JwtAccessPayload = {
      sub: user.id,
      sid: sessionId,
      login: user.login,
      type: JWT_TOKEN_TYPE.Access,
    };

    return this.jwtService.signAsync(accessPayload, {
      secret: this.auth.accessSecret,
      expiresIn: this.auth.accessTtlSeconds,
    });
  }

  signRefreshToken(userId: string, sessionId: string): Promise<string> {
    const refreshPayload: JwtRefreshPayload = {
      sub: userId,
      sid: sessionId,
      type: JWT_TOKEN_TYPE.Refresh,
    };

    return this.jwtService.signAsync(refreshPayload, {
      secret: this.auth.refreshSecret,
      expiresIn: this.auth.refreshTtlSeconds,
    });
  }

  async verify(token: string | undefined, type: 'access' | 'refresh') {
    if (!token) return null;
    const secret =
      type === JWT_TOKEN_TYPE.Access ? this.auth.accessSecret : this.auth.refreshSecret;
    try {
      const payload = await this.jwtService.verifyAsync<JwtAccessPayload | JwtRefreshPayload>(
        token,
        {
          secret,
          algorithms: ['HS256'],
        },
      );
      return payload.type === type && payload.sid && payload.sub ? payload : null;
    } catch {
      return null;
    }
  }
}
