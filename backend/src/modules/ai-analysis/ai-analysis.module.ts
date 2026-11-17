import { Module } from '@nestjs/common';
import { AiAnalysisController } from './ai-analysis.controller';
import { AiAnalysisService } from './ai-analysis.service';

/*
  AiAnalysisModule — Week 8 (modules + dependency injection).
  No feature imports: the service needs only the global ConfigService
  and the caller's token (Supabase client built per request, so RLS
  applies); the guard supplies the verified user.
*/
@Module({
  controllers: [AiAnalysisController],
  providers: [AiAnalysisService],
})
export class AiAnalysisModule {}
