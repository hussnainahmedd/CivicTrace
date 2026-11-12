import { Module } from '@nestjs/common';
import { SupabaseAuthGuard } from '../../common/guards/supabase-auth.guard';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

/* AuthModule — login/session feature: guard + profile lookup. */
@Module({
  controllers: [AuthController],
  providers: [AuthService, SupabaseAuthGuard],
})
export class AuthModule {}
