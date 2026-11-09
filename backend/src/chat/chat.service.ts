import { Injectable, Logger } from '@nestjs/common';
import { EmbeddingsService } from '../embeddings/embeddings.service.js';
import { DatabaseService } from '../database/database.service.js';
import { AnswersService } from '../answers/answers.service.js';
import { CompaniesService } from '../companies/companies.service.js';

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);
  constructor(
    private readonly embeddingsService: EmbeddingsService,
    private readonly databaseService: DatabaseService,
    private readonly answersService: AnswersService,
    private readonly companiesService: CompaniesService,
  ) {}

  async ask(company: string, question: string) {
    this.logger.log(`Chat request received for ${company}.`);
    const existingCompany = await this.companiesService.findOne(company);
    const vector = await this.embeddingsService.embedQuery(question);
    this.logger.log(`Question embedded for ${company}; retrieving documents.`);
    const matches = await this.databaseService.findRelevantChunks(
      existingCompany.id,
      vector,
    );
    if (!matches.length) {
      return {
        answer: 'No documents are available for this company yet.',
        sources: [],
      };
    }
    const context = matches
      .map(
        (match, index) => `[${index + 1}] ${match.filename}\n${match.content}`,
      )
      .join('\n\n');
    this.logger.log(
      `Retrieved ${matches.length} chunks for ${company}; requesting a Gemini answer.`,
    );
    const answer = await this.answersService.answer(question, context);
    this.logger.log(`Answer generated for ${company}.`);
    return {
      answer,
      sources: matches.map((match, index) => ({
        id: index + 1,
        filename: match.filename,
        excerpt: match.content,
      })),
    };
  }
}
