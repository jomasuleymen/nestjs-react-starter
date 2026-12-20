import { ActionDto } from '@modules/access/dto/action.dto';
import type { EffectiveActions } from '@modules/access/actions';
import { ApiExtraModels, ApiProperty } from '@nestjs/swagger';
import type { AuthenticatedUser, AuthSessionResult, TokenPair } from '../auth.types';

export class AccessRoleDto {
  key: string;
  name: string;
}

@ApiExtraModels(ActionDto)
export class AuthUserDto {
  id: string;
  login: string;
  roles: AccessRoleDto[];
  @ApiProperty({
    type: 'object',
    additionalProperties: { $ref: '#/components/schemas/GrantLevel' },
  })
  effectiveActions: EffectiveActions;

  static from({ id, login, roles, effectiveActions }: AuthenticatedUser): AuthUserDto {
    return { id, login, roles, effectiveActions };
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
