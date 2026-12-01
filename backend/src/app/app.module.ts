import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from '../modules/auth/auth.module';
import { AiAnalysisModule } from '../modules/ai-analysis/ai-analysis.module';
import { OfficersModule } from '../modules/officers/officers.module';
import { ComplaintsModule } from '../modules/complaints/complaints.module';
import { AdminModule } from '../modules/admin/admin.module';
import { AppController } from './app.controller';

/*
  AppModule — Week 8 (NestJS dependency injection): the root module
  that wires configuration and every feature module together.
*/
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    AuthModule,
    OfficersModule,
    AiAnalysisModule,
    ComplaintsModule,
    AdminModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
