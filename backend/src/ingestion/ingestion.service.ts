import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PdfParserService } from '../pdf-parser/pdf-parser.service.js';
import { EmbeddingsService } from '../embeddings/embeddings.service.js';
import { DatabaseService } from '../database/database.service.js';
import { chunkText, splitSentences } from './chunk-text.js';
import { CompaniesService } from '../companies/companies.service.js';

@Injectable()
export class IngestionService {
  private readonly logger = new Logger(IngestionService.name);
  constructor(
    private readonly pdfParserService: PdfParserService,
    private readonly embeddingsService: EmbeddingsService,
    private readonly databaseService: DatabaseService,
    private readonly companiesService: CompaniesService,
  ) {}

  async listDocuments(
    company: string,
  ): Promise<{ filename: string; content: string }[]> {
    const existingCompany = await this.companiesService.findOne(company);
    return this.databaseService.listDocuments(existingCompany.id);
  }

  async ingest(
    company: string,
    filename: string,
    pdf: Buffer,
  ): Promise<{ id: string; chunks: number }> {
    const startedAt = Date.now();
    const logContext = `[${randomUUID().slice(0, 8)}] ${company}/${JSON.stringify(filename)}`;
    let stage = 'company lookup';
    this.logger.log(`${logContext}: upload received (${pdf.length} bytes).`);
    try {
      const existingCompany = await this.companiesService.findOne(company);
      stage = 'PDF parsing';
      this.logger.log(`${logContext}: extracting PDF text.`);
      let text: string;
      try {
        text = await this.pdfParserService.extractText(pdf);
      } catch {
        throw new BadRequestException('Unable to extract text from this PDF.');
      }
      const sentences = splitSentences(text);
      this.logger.log(
        `${logContext}: extracted ${text.length} characters; prepared ${sentences.length} sentence segments.`,
      );
      if (sentences.length === 0) {
        throw new BadRequestException(
          'PDF contains no extractable text. Scanned PDFs need OCR.',
        );
      }

      stage = 'sentence embeddings';
      this.logger.log(
        `${logContext}: generating sentence embeddings for semantic chunking.`,
      );
      const sentenceVectors =
        sentences.length > 1
          ? await this.embeddingsService.embedSentences(sentences, logContext)
          : [];
      stage = 'semantic chunking';
      const chunks = chunkText(sentences, sentenceVectors);
      this.logger.log(`${logContext}: formed ${chunks.length} chunks.`);
      stage = 'chunk embeddings';
      const vectors = await this.embeddingsService.embedDocuments(
        chunks,
        logContext,
      );
      stage = 'database save';
      this.logger.log(
        `${logContext}: saving document and ${chunks.length} chunks in one transaction.`,
      );
      const id = await this.databaseService.createDocument(
        existingCompany.id,
        filename,
        chunks,
        vectors,
      );
      if (!id)
        throw new ConflictException(
          'A document with this filename already exists for this company.',
        );
      this.logger.log(
        `${logContext}: ingestion complete; saved ${chunks.length} chunks in ${((Date.now() - startedAt) / 1000).toFixed(1)}s.`,
      );
      return { id, chunks: chunks.length };
    } catch (error) {
      this.logger.warn(
        `${logContext}: ingestion stopped during ${stage} after ${((Date.now() - startedAt) / 1000).toFixed(1)}s.`,
      );
      throw error;
    }
  }
}
