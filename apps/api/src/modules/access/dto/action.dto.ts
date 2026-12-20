import { GrantLevel } from '@generated/prisma/enums';
import { ApiProperty } from '@nestjs/swagger';
import { ACTION_KEYS, type ActionKey } from '@starter/access';

export class ActionDto {
  @ApiProperty({ enum: [...ACTION_KEYS], enumName: 'ActionKey' })
  key: ActionKey;

  @ApiProperty({ enum: GrantLevel, enumName: 'GrantLevel', isArray: true })
  levels: GrantLevel[];
}
