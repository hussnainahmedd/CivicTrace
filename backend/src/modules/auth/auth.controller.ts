import { Controller, Get, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import {
    SupabaseAuthGuard,
    type AuthenticatedUser,
} from '../../common/guards/supabase-auth.guard';
import { AuthService, type Profile } from './auth.service';

export interface MeResponse {
  user: { id: string; email: string | null; phone: string | null };
  profile: Profile | null;
}

/*
  AuthController — the login page's backend endpoint.
  GET /auth/me is protected by SupabaseAuthGuard: no valid token, no
  answer (401). With a token it returns the verified identity plus the
  caller's profile — including the role that drives authorization.
*/
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('me')
  @UseGuards(SupabaseAuthGuard)
  async me(@CurrentUser() user: AuthenticatedUser): Promise<MeResponse> {
    const profile = await this.authService.getProfile(user);
    return {
      user: { id: user.id, email: user.email, phone: user.phone },
      profile,
    };
  }
}
