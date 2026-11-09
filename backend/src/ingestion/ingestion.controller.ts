import {
  Controller,
  Get,
  Param,
  ParseFilePipeBuilder,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type {} from 'multer';
import { ParseCompanySlugPipe } from '../common/pipes/parse-company-slug.pipe.js';
import { IngestionService } from './ingestion.service.js';
import { AdminKeyGuard } from '../common/guards/admin-key.guard.js';

@Controller('companies/:slug/documents')
export class IngestionController {
  constructor(private readonly ingestionService: IngestionService) {}

  @Get()
  async findAll(@Param('slug', ParseCompanySlugPipe) slug: string) {
    const documents = await this.ingestionService.listDocuments(slug);
    return { documents };
  }

  @Post()
  @UseGuards(AdminKeyGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024, files: 1 },
    }),
  )
  async create(
    @Param('slug', ParseCompanySlugPipe) slug: string,
    @UploadedFile(
      new ParseFilePipeBuilder()
        .addFileTypeValidator({ fileType: /^application\/pdf$/ })
        .build(),
    )
    file: Express.Multer.File,
  ) {
    const document = await this.ingestionService.ingest(
      slug,
      file.originalname,
      file.buffer,
    );
    return {
      id: document.id,
      company: slug,
      filename: file.originalname,
      chunks: document.chunks,
    };
  }
}
