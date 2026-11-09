import { Module } from '@nestjs/common';
import { CompaniesController } from './companies.controller.js';
import { CompaniesService } from './companies.service.js';
import { DatabaseModule } from '../database/database.module.js';
import { AdminKeyGuard } from '../common/guards/admin-key.guard.js';

@Module({
  imports: [DatabaseModule],
  controllers: [CompaniesController],
  providers: [CompaniesService, AdminKeyGuard],
  exports: [CompaniesService],
})
export class CompaniesModule {}
