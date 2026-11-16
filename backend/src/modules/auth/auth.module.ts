import { Module } from '@nestjs/common';
import { SupabaseAuthGuard } from '../../common/guards/supabase-auth.guard';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

/* AuthModule — login/session feature: guard + profile lookup.
   AuthService is exported so other modules (officers, admin) read
   the caller's profile through the one shared implementation. */
@Module({
  controllers: [AuthController],
  providers: [AuthService, SupabaseAuthGuard],
  exports: [AuthService],
})
export class AuthModule {}
