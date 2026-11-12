import {
    CanActivate,
    ExecutionContext,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createRemoteJWKSet, jwtVerify, type JWTPayload } from 'jose';

/*
  SupabaseAuthGuard — Week 9 (Guards + authentication/authorization).
  Authentication for this API is "prove who you are with a Supabase
  access token": the frontend signs in through Supabase Auth (Google,
  email, phone) and sends the resulting JWT as a Bearer token. This
  guard verifies the token's signature against the project's JWKS
  signing keys (with the legacy shared-secret HS256 setup as a
  fallback) before any protected controller runs. Verified claims are
  attached to the request as `request.user`.
*/

export interface AuthenticatedUser {
  id: string;
  email: string | null;
  phone: string | null;
  /** Supabase token role — 'authenticated' for signed-in users. */
  tokenRole: string | null;
  accessToken: string;
}

type Jwks = ReturnType<typeof createRemoteJWKSet>;

@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  private jwks: Jwks | null = null;

  constructor(private readonly config: ConfigService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      headers: Record<string, string | undefined>;
      user?: AuthenticatedUser;
    }>();

    const header = request.headers['authorization'];
    const token =
      header && header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) throw new UnauthorizedException('Missing access token.');

    const supabaseUrl = this.config.get<string>('SUPABASE_URL');
    if (!supabaseUrl) {
      throw new UnauthorizedException(
        'Authentication is not configured on this server.',
      );
    }

    let payload: JWTPayload;
    try {
      payload = await this.verify(token, supabaseUrl);
    } catch {
      throw new UnauthorizedException('Invalid or expired access token.');
    }

    if (!payload.sub) {
      throw new UnauthorizedException('Token carries no user id.');
    }

    const claims = payload as JWTPayload & {
      email?: string;
      phone?: string;
      role?: string;
    };

    request.user = {
      id: payload.sub,
      email: claims.email ?? null,
      phone: claims.phone ?? null,
      tokenRole: claims.role ?? null,
      accessToken: token,
    };
    return true;
  }

  private async verify(token: string, supabaseUrl: string): Promise<JWTPayload> {
    const issuer = `${supabaseUrl}/auth/v1`;
    const jwtSecret = this.config.get<string>('SUPABASE_JWT_SECRET');

    // Legacy projects: shared-secret HS256 tokens.
    if (jwtSecret) {
      const { payload } = await jwtVerify(
        token,
        new TextEncoder().encode(jwtSecret),
        { issuer, audience: 'authenticated', algorithms: ['HS256'] },
      );
      return payload;
    }

    // Current projects: asymmetric signing keys published over JWKS.
    if (!this.jwks) {
      this.jwks = createRemoteJWKSet(
        new URL(`${supabaseUrl}/auth/v1/.well-known/jwks.json`),
      );
    }
    const { payload } = await jwtVerify(token, this.jwks, {
      issuer,
      audience: 'authenticated',
    });
    return payload;
  }
}
