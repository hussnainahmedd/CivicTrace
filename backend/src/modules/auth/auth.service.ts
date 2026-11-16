import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient } from '@supabase/supabase-js';
import type { AuthenticatedUser } from '../../common/guards/supabase-auth.guard';

export interface Profile {
  id: string;
  email: string | null;
  phone: string | null;
  full_name: string | null;
  role: 'citizen' | 'officer' | 'admin';
  /** The department an officer serves (migration 004); null otherwise. */
  department: string | null;
  created_at: string;
}

/*
  AuthService — Week 8 (providers/services). Reads the caller's profile
  from Supabase Postgres using the caller's own access token, so Row
  Level Security does the authorization: the database itself will only
  ever return the row that belongs to the signed-in user.
*/
@Injectable()
export class AuthService {
  constructor(private readonly config: ConfigService) {}

  async getProfile(user: AuthenticatedUser): Promise<Profile | null> {
    const supabaseUrl = this.config.get<string>('SUPABASE_URL');
    const anonKey = this.config.get<string>('SUPABASE_ANON_KEY');
    if (!supabaseUrl || !anonKey) return null;

    const client = createClient(supabaseUrl, anonKey, {
      global: {
        headers: { Authorization: `Bearer ${user.accessToken}` },
      },
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data, error } = await client
      .from('profiles')
      .select('id, email, phone, full_name, role, department, created_at')
      .eq('id', user.id)
      .maybeSingle();

    if (error) return null;
    return data as Profile | null;
  }
}
