import { ToBoolean } from '@common/decorators/transform/to-boolean.decorator';
import { TrimString } from '@common/decorators/transform/trim-string.decorator';
import { IsBoolean, IsNotEmpty, IsOptional, IsString, IsUrl, Matches } from 'class-validator';

export class StorageEnvironment {
  @TrimString()
  @IsString()
  @IsNotEmpty()
  @IsUrl({ require_protocol: true, require_tld: false })
  S3_ENDPOINT: string;

  @TrimString()
  @IsString()
  @IsNotEmpty()
  @IsUrl({ require_protocol: true, require_tld: false })
  S3_PUBLIC_ENDPOINT: string;

  @TrimString()
  @IsString()
  @IsNotEmpty()
  S3_BUCKET: string;

  @TrimString()
  @IsString()
  @IsNotEmpty()
  S3_REGION: string = 'us-east-1';

  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  S3_ACCESS_KEY: string;

  @IsString()
  @IsNotEmpty()
  @Matches(/\S/)
  S3_SECRET_KEY: string;

  @ToBoolean()
  @IsBoolean()
  @IsOptional()
  S3_FORCE_PATH_STYLE: boolean = true;
}
