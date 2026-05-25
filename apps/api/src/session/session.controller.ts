import { Controller, Post, Get, Body, Param } from '@nestjs/common';
import { SessionService } from './session.service';
import type { AnswerDto } from './dto/answer.dto';

@Controller('api/session')
export class SessionController {
  constructor(private readonly sessionService: SessionService) {}

  @Post('start')
  start() {
    return this.sessionService.startSession();
  }

  @Post('answer')
  answer(@Body() dto: AnswerDto) {
    return this.sessionService.saveAnswer(dto);
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.sessionService.getSession(id);
  }
}
