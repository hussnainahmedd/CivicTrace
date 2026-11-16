import {
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AuthenticatedUser } from '../../common/guards/supabase-auth.guard';
import { AuthService, type Profile } from '../auth/auth.service';
import type { ComplaintStatus } from './dto/queue-query.dto';

export interface OfficerComplaint {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: string;
  department: string;
  status: ComplaintStatus;
  latitude: number | null;
  longitude: number | null;
  area_label: string | null;
  photo_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface OfficerQueue {
  department: string | null;
  complaints: OfficerComplaint[];
}

/*
  OfficersService — the department side of CivicTrace (Day 1 of the
  daily build, 2026-11-16). Every query runs through a Supabase
  client carrying the CALLER's access token, so Row Level Security
  (migration 004) enforces the department scope in the database
  itself; the role check here is the second lock, not the only one.
  An officer only ever receives complaints whose department equals
  the department on their own profile.
*/
@Injectable()
export class OfficersService {
  constructor(
    private readonly config: ConfigService,
    private readonly authService: AuthService,
  ) {}

  private clientFor(user: AuthenticatedUser): SupabaseClient | null {
    const supabaseUrl = this.config.get<string>('SUPABASE_URL');
    const anonKey = this.config.get<string>('SUPABASE_ANON_KEY');
    if (!supabaseUrl || !anonKey) return null;
    return createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${user.accessToken}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  /** The caller's profile, proven to be an officer — or a 403. */
  private async requireOfficer(
    user: AuthenticatedUser,
  ): Promise<{ profile: Profile; client: SupabaseClient }> {
    const profile = await this.authService.getProfile(user);
    if (!profile || profile.role !== 'officer') {
      throw new ForbiddenException(
        'This area is for department officers. Your account does not carry the officer role.',
      );
    }
    const client = this.clientFor(user);
    if (!client) {
      throw new ForbiddenException('The database is not configured.');
    }
    return { profile, client };
  }

  /** The department queue: every complaint routed to the officer's
      department, newest first, optionally filtered to one status. */
  async getQueue(
    user: AuthenticatedUser,
    status?: ComplaintStatus,
  ): Promise<OfficerQueue> {
    const { profile, client } = await this.requireOfficer(user);
    if (!profile.department) {
      return { department: null, complaints: [] };
    }

    let query = client
      .from('complaints')
      .select(
        'id, user_id, title, description, category, department, status, latitude, longitude, area_label, photo_url, created_at, updated_at',
      )
      .eq('department', profile.department)
      .order('created_at', { ascending: false });
    if (status) query = query.eq('status', status);

    const { data, error } = await query;
    if (error) {
      throw new ForbiddenException(
        'The complaints database did not answer. If migration 004 has not run yet, the officer policies do not exist.',
      );
    }
    return {
      department: profile.department,
      complaints: (data ?? []) as OfficerComplaint[],
    };
  }
}
