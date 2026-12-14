import { UserRole } from '@generated/prisma/enums';
import { ApiProperty } from '@nestjs/swagger';
import { pick } from 'es-toolkit/object';
import type { AuthenticatedUser, AuthSessionResult, TokenPair } from '../auth.types';

export class AuthUserDto {
  id: string;
  login: string;

  @ApiProperty({ enum: UserRole, enumName: 'UserRole' })
  role: UserRole;

  static from(user: AuthenticatedUser): AuthUserDto {
    return pick(user, ['id', 'login', 'role']);
  }
}

export class AuthResponseDto {
  accessToken: string;
  user: AuthUserDto;

  static from(auth: AuthSessionResult): AuthResponseDto {
    return {
      accessToken: auth.accessToken,
      user: AuthUserDto.from(auth.user),
    };
  }
}

export class RefreshResponseDto {
  accessToken: string;

  static from(tokenPair: TokenPair): RefreshResponseDto {
    return { accessToken: tokenPair.accessToken };
  }
}
