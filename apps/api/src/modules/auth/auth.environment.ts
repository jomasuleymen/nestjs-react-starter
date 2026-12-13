import { TrimString } from '@common/decorators/transform/trim-string.decorator';
import { IsDurationString } from '@common/decorators/validation/is-duration-string.decorator';
import { IsNotEmpty, IsString, Matches, MinLength } from 'class-validator';

export class AuthEnvironment {
  @IsString()
  @IsNotEmpty()
  @MinLength(32)
  @Matches(/\S/)
  JWT_ACCESS_SECRET: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(32)
  @Matches(/\S/)
  JWT_REFRESH_SECRET: string;

  @TrimString()
  @IsString()
  @IsNotEmpty()
  @IsDurationString()
  JWT_ACCESS_TOKEN_TTL: string;

  @TrimString()
  @IsString()
  @IsNotEmpty()
  @IsDurationString()
  JWT_REFRESH_TOKEN_TTL: string;
}
