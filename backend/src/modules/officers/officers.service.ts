import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AuthenticatedUser } from '../../common/guards/supabase-auth.guard';
import { AuthService, type Profile } from '../auth/auth.service';
import type { AiAnalysis } from '../ai-analysis/dto/analysis.dto';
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
  /** The stored AI suggestion result (migration 005); null until analysed. */
  ai_analysis: AiAnalysis | null;
  created_at: string;
  updated_at: string;
}

export interface OfficerQueue {
  department: string | null;
  complaints: OfficerComplaint[];
}

export interface OfficerStatusHistory {
  id: string;
  complaint_id: string;
  from_status: ComplaintStatus | null;
  to_status: ComplaintStatus;
  changed_by: string | null;
  note: string | null;
  created_at: string;
}

export interface OfficerComplaintDetail {
  department: string;
  complaint: OfficerComplaint;
  history: OfficerStatusHistory[];
  /** True when the complaint read worked but its history rows did not. */
  historyUnavailable: boolean;
  /** The only status moves this officer may make from the current status. */
  allowedNextStatuses: ComplaintStatus[];
  /** Short-lived signed photo URL when storage lets this officer read it. */
  photoUrl: string | null;
  photoAccess: 'signed' | 'no_photo' | 'unavailable';
}

const COMPLAINT_SELECT =
  'id, user_id, title, description, category, department, status, latitude, longitude, area_label, photo_url, ai_analysis, created_at, updated_at';

const STATUS_LABELS: Record<ComplaintStatus, string> = {
  submitted: 'Submitted',
  ai_analysed: 'AI Analysed',
  reviewed: 'Reviewed',
  assigned: 'Assigned',
  in_progress: 'In Progress',
  resolved: 'Resolved',
  verified: 'Verified',
  rejected: 'Rejected',
  reopened: 'Reopened',
  duplicate: 'Duplicate',
  under_review: 'Under Review',
};

/*
  The officer's legal moves (Day 3). The main path is deliberately
  step-by-step — Reviewed before Assigned, Assigned before work
  starts, work started before Resolved — so the public timeline can
  never skip a stage. Reject and Duplicate close a report from any
  working stage. Resolved waits for the citizen (Day 4 verification),
  and Verified / Rejected / Duplicate are closed: no officer move
  reopens them from here.
*/
const OFFICER_TRANSITIONS: Record<ComplaintStatus, ComplaintStatus[]> = {
  submitted: ['reviewed', 'rejected', 'duplicate'],
  ai_analysed: ['reviewed', 'rejected', 'duplicate'],
  reviewed: ['assigned', 'rejected', 'duplicate'],
  assigned: ['in_progress', 'rejected', 'duplicate'],
  in_progress: ['resolved', 'rejected', 'duplicate'],
  resolved: [],
  verified: [],
  rejected: [],
  reopened: ['reviewed', 'assigned', 'in_progress', 'resolved', 'rejected', 'duplicate'],
  duplicate: [],
  under_review: ['reviewed', 'assigned', 'rejected', 'duplicate'],
};

/*
  OfficersService — the department side of CivicTrace (Day 1 queue,
  Day 3 detail + status actions). Every query runs through a Supabase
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
      .select(COMPLAINT_SELECT)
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

  /** One complaint from the officer's own department — or a 404.
      RLS already hides other departments' rows; the department
      filter keeps the answer honest even before RLS is consulted. */
  private async fetchDepartmentComplaint(
    client: SupabaseClient,
    department: string,
    complaintId: string,
  ): Promise<OfficerComplaint> {
    const { data, error } = await client
      .from('complaints')
      .select(COMPLAINT_SELECT)
      .eq('id', complaintId)
      .eq('department', department)
      .maybeSingle();

    if (error) {
      if (error.message.includes('ai_analysis')) {
        throw new ServiceUnavailableException(
          'Migration 005 (the ai_analysis column) has not run yet — the owner runs it in the Supabase SQL Editor.',
        );
      }
      throw new ServiceUnavailableException(
        'The complaints database did not answer.',
      );
    }
    if (!data) {
      throw new NotFoundException(
        'No complaint with that id is in your department queue.',
      );
    }
    return data as OfficerComplaint;
  }

  /** The recorded status history (migration 004's trigger writes it;
      nobody edits it by hand). A history read failure never hides
      the complaint itself — it is reported alongside it. */
  private async fetchHistory(
    client: SupabaseClient,
    complaintId: string,
  ): Promise<{ history: OfficerStatusHistory[]; historyUnavailable: boolean }> {
    const { data, error } = await client
      .from('complaint_status_history')
      .select('id, complaint_id, from_status, to_status, changed_by, note, created_at')
      .eq('complaint_id', complaintId)
      .order('created_at', { ascending: true });

    if (error) return { history: [], historyUnavailable: true };
    return {
      history: (data ?? []) as OfficerStatusHistory[],
      historyUnavailable: false,
    };
  }

  /** A short-lived signed photo URL, when storage lets this officer
      read the file. The bucket is owner-folder only today (migration
      003), so an officer read can honestly come back unavailable —
      the detail page says so instead of faking a preview. */
  private async signedPhotoUrl(
    client: SupabaseClient,
    complaint: OfficerComplaint,
  ): Promise<{
    photoUrl: string | null;
    photoAccess: OfficerComplaintDetail['photoAccess'];
  }> {
    if (!complaint.photo_url) {
      return { photoUrl: null, photoAccess: 'no_photo' };
    }
    if (complaint.photo_url.startsWith('http')) {
      return { photoUrl: complaint.photo_url, photoAccess: 'signed' };
    }
    const { data, error } = await client.storage
      .from('complaint-photos')
      .createSignedUrl(complaint.photo_url, 3600);
    if (error || !data?.signedUrl) {
      return { photoUrl: null, photoAccess: 'unavailable' };
    }
    return { photoUrl: data.signedUrl, photoAccess: 'signed' };
  }

  private async buildDetail(
    client: SupabaseClient,
    department: string,
    complaint: OfficerComplaint,
  ): Promise<OfficerComplaintDetail> {
    const [{ history, historyUnavailable }, photo] = await Promise.all([
      this.fetchHistory(client, complaint.id),
      this.signedPhotoUrl(client, complaint),
    ]);
    return {
      department,
      complaint,
      history,
      historyUnavailable,
      allowedNextStatuses: OFFICER_TRANSITIONS[complaint.status],
      photoUrl: photo.photoUrl,
      photoAccess: photo.photoAccess,
    };
  }

  /** GET /officer/complaints/:id — the officer's read-only detail:
      the complaint, its recorded history, the legal next moves and
      a signed photo URL when storage allows one. */
  async getComplaintDetail(
    user: AuthenticatedUser,
    complaintId: string,
  ): Promise<OfficerComplaintDetail> {
    const { profile, client } = await this.requireOfficer(user);
    const department = profile.department;
    if (!department) {
      throw new NotFoundException(
        'No complaint with that id is in your department queue.',
      );
    }
    const complaint = await this.fetchDepartmentComplaint(
      client,
      department,
      complaintId,
    );
    return this.buildDetail(client, department, complaint);
  }

  /** PATCH /officer/complaints/:id/status — one validated status
      move. The transition table above is the law; migration 004's
      trigger writes the history row, so the audit trail can never
      disagree with the complaint. The update also re-checks the
      current status, so two officers acting at once cannot both
      win — the second gets a 409 and refreshes. */
  async updateComplaintStatus(
    user: AuthenticatedUser,
    complaintId: string,
    nextStatus: ComplaintStatus,
  ): Promise<OfficerComplaintDetail> {
    const { profile, client } = await this.requireOfficer(user);
    const department = profile.department;
    if (!department) {
      throw new NotFoundException(
        'No complaint with that id is in your department queue.',
      );
    }

    const current = await this.fetchDepartmentComplaint(
      client,
      department,
      complaintId,
    );
    const allowed = OFFICER_TRANSITIONS[current.status];
    if (!allowed.includes(nextStatus)) {
      const allowedText = allowed.length
        ? allowed.map((status) => STATUS_LABELS[status]).join(', ')
        : 'none — this report is closed for officer actions';
      throw new ConflictException(
        `A complaint at ${STATUS_LABELS[current.status]} cannot move to ${STATUS_LABELS[nextStatus]}. Allowed next steps: ${allowedText}.`,
      );
    }

    const { data, error } = await client
      .from('complaints')
      .update({ status: nextStatus })
      .eq('id', complaintId)
      .eq('department', department)
      .eq('status', current.status)
      .select(COMPLAINT_SELECT)
      .maybeSingle();

    if (error) {
      throw new ServiceUnavailableException(
        'The status could not be saved. The complaints database did not answer.',
      );
    }
    if (!data) {
      throw new ConflictException(
        'This complaint changed while you were acting on it. Refresh and try again.',
      );
    }
    return this.buildDetail(client, department, data as OfficerComplaint);
  }
}
