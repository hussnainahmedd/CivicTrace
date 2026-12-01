import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AuthenticatedUser } from '../../common/guards/supabase-auth.guard';
import type { VerificationAction } from './dto/verification.dto';

export interface VerificationResult {
  complaintId: string;
  action: VerificationAction;
  status: 'verified' | 'reopened';
}

export interface PublicMapComplaint {
  id: string;
  category: string;
  status: string;
  latitude: number;
  longitude: number;
  area_label: string | null;
  created_at: string;
}

export interface PublicMapFeed {
  complaints: PublicMapComplaint[];
}

/*
  ComplaintsService — the citizen's verdict (Day 4) and the public
  map feed (Day 5).

  Verification runs through a Supabase client carrying the
  CALLER's token, so RLS applies — and on top of that the service
  checks ownership explicitly, because officer/admin RLS can also
  read a complaint: only the citizen who filed it may verify it.
  Only a Resolved complaint can be verified; the update re-checks
  the status so a double-tap (or an officer acting at the same
  moment) cannot write a wrong timeline. Migration 004's trigger
  records the change in the status history.

  The public map feed reads the privacy-safe `public_complaint_map`
  view (migration 006): location + category + status only, never
  who reported it, never the title, description or photo.
*/
@Injectable()
export class ComplaintsService {
  constructor(private readonly config: ConfigService) {}

  private clientFor(user: AuthenticatedUser): SupabaseClient | null {
    const supabaseUrl = this.config.get<string>('SUPABASE_URL');
    const anonKey = this.config.get<string>('SUPABASE_ANON_KEY');
    if (!supabaseUrl || !anonKey) return null;
    return createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: `Bearer ${user.accessToken}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  private anonClient(): SupabaseClient | null {
    const supabaseUrl = this.config.get<string>('SUPABASE_URL');
    const anonKey = this.config.get<string>('SUPABASE_ANON_KEY');
    if (!supabaseUrl || !anonKey) return null;
    return createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  /** Confirm or dispute a Resolved complaint — owner only. */
  async verifyComplaint(
    user: AuthenticatedUser,
    complaintId: string,
    action: VerificationAction,
  ): Promise<VerificationResult> {
    const client = this.clientFor(user);
    if (!client) {
      throw new ServiceUnavailableException('The database is not configured.');
    }

    const { data: complaint, error } = await client
      .from('complaints')
      .select('id, user_id, status')
      .eq('id', complaintId)
      .maybeSingle();

    if (error) {
      throw new InternalServerErrorException(
        'The complaints database did not answer.',
      );
    }
    // RLS hides other citizens' rows; officer/admin reads can see
    // more, so ownership is checked explicitly — only the citizen
    // who filed the report gives the verdict.
    if (!complaint || complaint.user_id !== user.id) {
      throw new NotFoundException('No complaint with that id belongs to you.');
    }
    if (complaint.status !== 'resolved') {
      throw new ConflictException(
        'Only a Resolved complaint can be verified. This one has not reached that step yet.',
      );
    }

    const nextStatus = action === 'confirm' ? 'verified' : 'reopened';
    const { data: updated, error: updateError } = await client
      .from('complaints')
      .update({ status: nextStatus })
      .eq('id', complaintId)
      .eq('user_id', user.id)
      .eq('status', 'resolved')
      .select('id, status')
      .maybeSingle();

    if (updateError) {
      throw new InternalServerErrorException(
        'Your verdict could not be saved — please try again.',
      );
    }
    if (!updated) {
      throw new ConflictException(
        'This complaint changed while you were deciding — reload to see its current state.',
      );
    }

    return { complaintId, action, status: nextStatus };
  }

  /** The privacy-safe public feed behind the live map page. */
  async getPublicMap(): Promise<PublicMapFeed> {
    const client = this.anonClient();
    if (!client) {
      throw new ServiceUnavailableException('The database is not configured.');
    }

    const { data, error } = await client
      .from('public_complaint_map')
      .select('id, category, status, latitude, longitude, area_label, created_at')
      .order('created_at', { ascending: false })
      .limit(500);

    if (error) {
      const message = `${error.code ?? ''} ${error.message ?? ''}`;
      if (
        message.includes('public_complaint_map') ||
        message.includes('42P01') ||
        message.includes('42501') ||
        message.includes('PGRST205') ||
        message.includes('schema cache') ||
        message.includes('Could not find') ||
        message.includes('does not exist') ||
        message.includes('permission denied') ||
        message.includes('relation')
      ) {
        throw new ServiceUnavailableException(
          'The public map feed is not switched on yet — migration 006 creates it, and the owner runs it in the Supabase SQL Editor.',
        );
      }
      throw new ServiceUnavailableException(
        'The public map feed did not answer — try again in a moment.',
      );
    }

    return { complaints: (data ?? []) as PublicMapComplaint[] };
  }
}
