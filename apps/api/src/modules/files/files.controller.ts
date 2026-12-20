import { paginationSchema } from '@common/http/pagination.dto';
import { RequireAction } from '@modules/auth/decorators/roles.decorator';
import type { z } from 'zod';
import { AuthenticatedUser, CurrentUser } from '@modules/auth';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import {
  createUploadSchema,
  type CreateUploadDto,
  UploadUrlResponseDto,
} from './dto/create-upload.dto';
import { DownloadUrlResponseDto } from './dto/download-url-response.dto';
import { FilePageDto, FileResponseDto } from './dto/file-response.dto';
import { FilesService } from './files.service';

@ApiTags('files')
@Controller('files')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Get()
  @RequireAction('files.view')
  async list(
    @CurrentUser() user: AuthenticatedUser,
    @Query({ schema: paginationSchema }) query: z.infer<typeof paginationSchema>,
  ): Promise<FilePageDto> {
    const { items, total } = await this.filesService.list(user.id, query.page, query.size);
    return { items: items.map((file) => FileResponseDto.from(file)), total };
  }

  @Post('uploads')
  @RequireAction('files.upload')
  async createUpload(
    @CurrentUser() user: AuthenticatedUser,
    @Body({ schema: createUploadSchema }) dto: CreateUploadDto,
  ): Promise<UploadUrlResponseDto> {
    const upload = await this.filesService.createUpload({
      ownerUserId: user.id,
      originalName: dto.originalName,
      contentType: dto.contentType,
      sizeBytes: dto.sizeBytes,
      checksumSha256: dto.checksumSha256,
    });

    return UploadUrlResponseDto.from(upload);
  }

  @Post(':id/complete')
  @RequireAction('files.upload')
  @HttpCode(HttpStatus.OK)
  async completeUpload(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) fileId: string,
  ): Promise<FileResponseDto> {
    return FileResponseDto.from(await this.filesService.completeUpload(user.id, fileId));
  }

  @Get(':id/download-url')
  @RequireAction('files.download')
  async createDownloadUrl(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) fileId: string,
  ): Promise<DownloadUrlResponseDto> {
    return DownloadUrlResponseDto.from(await this.filesService.createDownload(user.id, fileId));
  }

  @Delete(':id')
  @RequireAction('files.delete')
  @HttpCode(HttpStatus.NO_CONTENT)
  async deleteFile(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) fileId: string,
  ): Promise<void> {
    await this.filesService.delete(user.id, fileId);
  }
}
