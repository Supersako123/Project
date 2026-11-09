import { Body, Controller, HttpCode, Param, Post } from '@nestjs/common';
import { ParseCompanySlugPipe } from '../common/pipes/parse-company-slug.pipe.js';
import { AskQuestionDto } from './dto/ask-question.dto.js';
import { ChatService } from './chat.service.js';

@Controller('companies/:company/chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  @HttpCode(200)
  ask(
    @Param('company', ParseCompanySlugPipe) company: string,
    @Body() askQuestionDto: AskQuestionDto,
  ) {
    return this.chatService.ask(company, askQuestionDto.question);
  }
}
