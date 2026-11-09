import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { CompaniesService } from './companies.service.js';
import { ParseCompanySlugPipe } from '../common/pipes/parse-company-slug.pipe.js';
import { CreateCompanyDto } from './dto/create-company.dto.js';
import { AdminKeyGuard } from '../common/guards/admin-key.guard.js';

@Controller('companies')
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Post()
  @UseGuards(AdminKeyGuard)
  create(@Body() createCompanyDto: CreateCompanyDto) {
    return this.companiesService.create(createCompanyDto);
  }

  @Get(':slug')
  findOne(@Param('slug', ParseCompanySlugPipe) slug: string) {
    return this.companiesService.findOne(slug);
  }
}
