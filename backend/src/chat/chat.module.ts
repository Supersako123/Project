import { Module } from '@nestjs/common';
import { ChatController } from './chat.controller.js';
import { ChatService } from './chat.service.js';
import { DatabaseModule } from '../database/database.module.js';
import { EmbeddingsModule } from '../embeddings/embeddings.module.js';
import { AnswersService } from '../answers/answers.service.js';
import { CompaniesModule } from '../companies/companies.module.js';

@Module({
  imports: [DatabaseModule, EmbeddingsModule, CompaniesModule],
  controllers: [ChatController],
  providers: [ChatService, AnswersService],
})
export class ChatModule {}
