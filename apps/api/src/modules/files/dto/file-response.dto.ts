import { FileStatus } from '@generated/prisma/enums';
import { ApiProperty } from '@nestjs/swagger';
import { pick } from 'es-toolkit/object';
import type { FileRecord } from '../files.types';

export class FileResponseDto {
  id: string;
  originalName: string;
  contentType: string;
  sizeBytes: number;
  checksumSha256?: string;

  @ApiProperty({ enum: FileStatus, enumName: 'FileStatus' })
  status: FileStatus;

  createdAt: Date;
  updatedAt: Date;

  static from(file: FileRecord): FileResponseDto {
    return pick(file, [
      'id',
      'originalName',
      'contentType',
      'sizeBytes',
      'checksumSha256',
      'status',
      'createdAt',
      'updatedAt',
    ]);
  }
}

export class FilePageDto {
  items: FileResponseDto[];
  total: number;
}
