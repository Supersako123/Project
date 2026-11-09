import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { IngestionModule } from './ingestion/ingestion.module.js';
import { ChatModule } from './chat/chat.module.js';
import { CompaniesModule } from './companies/companies.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    IngestionModule,
    ChatModule,
    CompaniesModule,
  ],
})
export class AppModule {}
