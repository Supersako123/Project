import { Module } from '@nestjs/common';
import { IngestionService } from './ingestion.service.js';
import { PdfParserService } from '../pdf-parser/pdf-parser.service.js';
import { EmbeddingsModule } from '../embeddings/embeddings.module.js';
import { DatabaseModule } from '../database/database.module.js';
import { IngestionController } from './ingestion.controller.js';
import { AdminKeyGuard } from '../common/guards/admin-key.guard.js';
import { CompaniesModule } from '../companies/companies.module.js';

@Module({
  imports: [EmbeddingsModule, DatabaseModule, CompaniesModule],
  providers: [AdminKeyGuard, IngestionService, PdfParserService],
  controllers: [IngestionController],
})
export class IngestionModule {}
