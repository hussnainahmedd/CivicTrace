import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { AuthenticatedUser } from '../guards/supabase-auth.guard';

/*
  @CurrentUser() — a custom parameter decorator (Week 9 building
  blocks). Controllers use it to receive the verified user that
  SupabaseAuthGuard attached to the request, fully typed.
*/
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedUser => {
    const request = context.switchToHttp().getRequest<{
      user: AuthenticatedUser;
    }>();
    return request.user;
  },
);
