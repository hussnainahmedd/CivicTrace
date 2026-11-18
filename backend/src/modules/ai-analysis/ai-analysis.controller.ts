import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import {
  SupabaseAuthGuard,
  type AuthenticatedUser,
} from '../../common/guards/supabase-auth.guard';
import { AiAnalysisService } from './ai-analysis.service';
import type {
  AiServiceStatus,
  AnalyzeResult,
} from './dto/analysis.dto';

/*
  AiAnalysisController — the AI suggestion card's backend (Day 2).
  GET  /ai/status          — is the Python AI service configured/reachable?
  POST /ai/analyze/:id     — run the models on one complaint's photo,
                             store the result, advance Submitted ->
                             AI Analysed. Guard first (401 without a
                             token); RLS proves the complaint is the
                             caller's own (a foreign id is a 404).
*/
@Controller('ai')
@UseGuards(SupabaseAuthGuard)
export class AiAnalysisController {
  constructor(private readonly aiAnalysisService: AiAnalysisService) {}

  @Get('status')
  async status(): Promise<AiServiceStatus> {
    return this.aiAnalysisService.getStatus();
  }

  @Post('analyze/:id')
  async analyze(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AnalyzeResult> {
    return this.aiAnalysisService.analyzeComplaint(user, id);
  }
}
