import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';
import { CreateCompanyDto } from './dto/create-company.dto.js';

@Injectable()
export class CompaniesService {
  constructor(private readonly databaseService: DatabaseService) {}

  async create(createCompanyDto: CreateCompanyDto) {
    const company = await this.databaseService.createCompany(
      createCompanyDto.slug,
      createCompanyDto.displayName,
    );
    if (!company)
      throw new ConflictException('A company with this slug already exists.');
    return company;
  }

  async findOne(slug: string) {
    const company = await this.databaseService.findCompanyBySlug(slug);
    if (!company) throw new NotFoundException('Company not found.');
    const suggestions = await this.databaseService.findSuggestions(company.id);
    return { ...company, suggestions };
  }
}
