import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AuthenticatedUser } from '../../common/guards/supabase-auth.guard';
import { AuthService } from '../auth/auth.service';
import type { CreateUserDto, UpdateUserDto } from './dto/users.dto';

export interface AdminOverview {
  totals: {
    complaints: number;
    active: number;
    resolvedAwaitingVerification: number;
    verified: number;
    closed: number;
  };
  byStatus: Record<string, number>;
  byDepartment: { department: string; total: number; active: number; resolved: number }[];
  byCategory: { category: string; total: number }[];
  averageResolutionHours: number | null;
  hotspots: { area: string; total: number }[];
  recent: {
    id: string;
    title: string;
    category: string;
    department: string;
    status: string;
    area_label: string | null;
    created_at: string;
  }[];
}

export interface AdminUser {
  id: string;
  email: string | null;
  full_name: string | null;
  role: 'citizen' | 'officer' | 'admin';
  department: string | null;
  created_at: string;
}

export interface DeletedAdminUser {
  id: string;
  email: string | null;
  role: 'citizen' | 'officer' | 'admin';
  /** Reports filed by this account, removed with it by the cascade. */
  complaintsRemoved: number;
  /** Photo files removed from the `complaint-photos` bucket with the account. */
  photosRemoved: number;
  /** Full bucket paths that could not be removed (reported, never fatal). */
  photosFailed: string[];
  /** True when the bucket folder listing failed, so files not tied to a
   * complaint row may still remain in storage. */
  photosListIncomplete: boolean;
}

const ACTIVE_STATUSES = new Set([
  'submitted',
  'ai_analysed',
  'reviewed',
  'assigned',
  'in_progress',
  'reopened',
  'under_review',
]);
const CLOSED_STATUSES = new Set(['verified', 'rejected', 'duplicate']);

/*
  AdminService — the cross-department control view (Day 6), its
  analytics (Day 8) and user management (Day 7).

  Overview/analytics read through the CALLER's token: migration
  004's admin policies let an admin read every complaint and its
  history, so RLS stays the authorization. The role check here is
  the second lock.

  User management needs the Supabase service role (creating auth
  users and changing other people's roles is deliberately outside
  RLS). Until the owner sets SUPABASE_SERVICE_ROLE_KEY on this
  backend's Render environment, those endpoints answer 503 with
  exactly that instruction — never a fake success.
*/
@Injectable()
export class AdminService {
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

  private serviceClient(): SupabaseClient | null {
    const supabaseUrl = this.config.get<string>('SUPABASE_URL');
    const serviceKey = this.config.get<string>('SUPABASE_SERVICE_ROLE_KEY');
    if (!supabaseUrl || !serviceKey) return null;
    return createClient(supabaseUrl, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  private async requireAdmin(user: AuthenticatedUser): Promise<SupabaseClient> {
    const client = this.clientFor(user);
    if (!client) {
      throw new ServiceUnavailableException('The database is not configured.');
    }
    const profile = await this.authService.getProfile(user);
    if (!profile) {
      throw new ServiceUnavailableException(
        'Your profile could not be read — try again in a moment.',
      );
    }
    if (profile.role !== 'admin') {
      throw new ForbiddenException('This area is for administrators.');
    }
    return client;
  }

  /** Cross-department totals + analytics, from real rows only. */
  async getOverview(user: AuthenticatedUser): Promise<AdminOverview> {
    const client = await this.requireAdmin(user);

    const { data: complaints, error } = await client
      .from('complaints')
      .select('id, title, category, department, status, area_label, created_at')
      .order('created_at', { ascending: false })
      .limit(1000);
    if (error) {
      throw new InternalServerErrorException(
        'The complaints database did not answer.',
      );
    }
    const rows = complaints ?? [];

    const { data: history } = await client
      .from('complaint_status_history')
      .select('complaint_id, to_status, created_at')
      .in('to_status', ['resolved', 'verified'])
      .order('created_at', { ascending: true })
      .limit(2000);

    const byStatus: Record<string, number> = {};
    const departmentMap = new Map<string, { total: number; active: number; resolved: number }>();
    const categoryMap = new Map<string, number>();
    const areaMap = new Map<string, number>();
    for (const row of rows) {
      byStatus[row.status] = (byStatus[row.status] ?? 0) + 1;
      const dept = departmentMap.get(row.department) ?? { total: 0, active: 0, resolved: 0 };
      dept.total += 1;
      if (ACTIVE_STATUSES.has(row.status)) dept.active += 1;
      if (row.status === 'resolved' || row.status === 'verified') dept.resolved += 1;
      departmentMap.set(row.department, dept);
      categoryMap.set(row.category, (categoryMap.get(row.category) ?? 0) + 1);
      if (row.area_label) {
        areaMap.set(row.area_label, (areaMap.get(row.area_label) ?? 0) + 1);
      }
    }

    const createdById = new Map(rows.map((r) => [r.id, r.created_at]));
    const firstResolved = new Map<string, string>();
    for (const entry of history ?? []) {
      if (!firstResolved.has(entry.complaint_id)) {
        firstResolved.set(entry.complaint_id, entry.created_at);
      }
    }
    const durations: number[] = [];
    for (const [complaintId, resolvedAt] of firstResolved) {
      const createdAt = createdById.get(complaintId);
      if (!createdAt) continue;
      const hours =
        (new Date(resolvedAt).getTime() - new Date(createdAt).getTime()) / 3_600_000;
      if (Number.isFinite(hours) && hours >= 0) durations.push(hours);
    }

    return {
      totals: {
        complaints: rows.length,
        active: rows.filter((r) => ACTIVE_STATUSES.has(r.status)).length,
        resolvedAwaitingVerification: byStatus['resolved'] ?? 0,
        verified: byStatus['verified'] ?? 0,
        closed: rows.filter((r) => CLOSED_STATUSES.has(r.status)).length,
      },
      byStatus,
      byDepartment: [...departmentMap.entries()]
        .map(([department, counts]) => ({ department, ...counts }))
        .sort((a, b) => b.total - a.total),
      byCategory: [...categoryMap.entries()]
        .map(([category, total]) => ({ category, total }))
        .sort((a, b) => b.total - a.total),
      averageResolutionHours:
        durations.length > 0
          ? Math.round((durations.reduce((sum, h) => sum + h, 0) / durations.length) * 10) / 10
          : null,
      hotspots: [...areaMap.entries()]
        .map(([area, total]) => ({ area, total }))
        .sort((a, b) => b.total - a.total)
        .slice(0, 5),
      recent: rows.slice(0, 10),
    };
  }

  private requireServiceClient(): SupabaseClient {
    const client = this.serviceClient();
    if (!client) {
      throw new ServiceUnavailableException(
        'User management is not switched on yet — the owner sets SUPABASE_SERVICE_ROLE_KEY on this backend (Render environment) to enable it.',
      );
    }
    return client;
  }

  async listUsers(user: AuthenticatedUser): Promise<{ users: AdminUser[] }> {
    await this.requireAdmin(user);
    const client = this.requireServiceClient();
    const { data, error } = await client
      .from('profiles')
      .select('id, email, full_name, role, department, created_at')
      .order('created_at', { ascending: true })
      .limit(200);
    if (error) {
      throw new InternalServerErrorException('The profiles database did not answer.');
    }
    return { users: (data ?? []) as AdminUser[] };
  }

  async createUser(
    user: AuthenticatedUser,
    body: CreateUserDto,
  ): Promise<{ user: AdminUser }> {
    await this.requireAdmin(user);
    if (body.role === 'officer' && !body.department) {
      throw new BadRequestException('An officer account needs a department.');
    }
    const client = this.requireServiceClient();

    const { data: created, error: createError } = await client.auth.admin.createUser({
      email: body.email,
      password: body.password,
      email_confirm: true,
    });
    if (createError || !created.user) {
      throw new BadRequestException(
        createError?.message ?? 'The account could not be created.',
      );
    }

    // Migration 001's trigger creates the citizen profile; the
    // admin's role/department assignment lands on top of it.
    const { data: profile, error: profileError } = await client
      .from('profiles')
      .update({
        role: body.role,
        department: body.role === 'officer' ? body.department : null,
      })
      .eq('id', created.user.id)
      .select('id, email, full_name, role, department, created_at')
      .maybeSingle();
    if (profileError || !profile) {
      throw new InternalServerErrorException(
        'The account was created, but its role could not be assigned — assign it from the user list.',
      );
    }
    return { user: profile as AdminUser };
  }

  async updateUser(
    user: AuthenticatedUser,
    userId: string,
    body: UpdateUserDto,
  ): Promise<{ user: AdminUser }> {
    await this.requireAdmin(user);
    if (body.role === 'officer' && !body.department) {
      throw new BadRequestException('An officer account needs a department.');
    }
    const client = this.requireServiceClient();
    const { data: profile, error } = await client
      .from('profiles')
      .update({
        role: body.role,
        department: body.role === 'officer' ? body.department : null,
      })
      .eq('id', userId)
      .select('id, email, full_name, role, department, created_at')
      .maybeSingle();
    if (error) {
      throw new InternalServerErrorException('The user could not be updated.');
    }
    if (!profile) {
      throw new NotFoundException('No user with that id.');
    }
    return { user: profile as AdminUser };
  }

  /**
   * Turn a stored photo_url into a `complaint-photos` bucket path.
   * photo_url normally stores the path itself (`<user-id>/<file>`);
   * older rows may store a full signed URL, so the bucket segment is
   * extracted from those instead. Returns null for anything that is
   * not a bucket file (blank, or a URL with no bucket segment).
   */
  private storagePhotoPath(value: string | null): string | null {
    if (!value) return null;
    const trimmed = value.trim();
    if (!trimmed) return null;
    if (!trimmed.startsWith('http')) return trimmed;
    const marker = '/complaint-photos/';
    const idx = trimmed.indexOf(marker);
    if (idx === -1) return null;
    const path = trimmed.slice(idx + marker.length).split('?')[0];
    if (!path) return null;
    try {
      return decodeURIComponent(path);
    } catch {
      return path;
    }
  }

  /**
   * Remove every photo file a user owns from the `complaint-photos`
   * bucket, via the service-role storage client. Sources: the
   * photo_url values on the user's complaint rows, plus a listing of
   * the user's own folder (`<user-id>/...` per migration 003) to
   * catch files no complaint row points at any more. This never
   * throws and never blocks the account delete: a failed listing or
   * a failed removal is reported back (photosFailed /
   * photosListIncomplete) and the delete still completes. Files
   * whose path is under the user's folder but no longer listed are
   * already gone, so they need no removal call.
   */
  private async removeUserPhotos(
    client: SupabaseClient,
    userId: string,
    complaintPhotoUrls: (string | null)[],
  ): Promise<{
    photosRemoved: number;
    photosFailed: string[];
    photosListIncomplete: boolean;
  }> {
    const fromComplaints = new Set<string>();
    for (const url of complaintPhotoUrls) {
      const path = this.storagePhotoPath(url);
      if (path) fromComplaints.add(path);
    }

    let listed: Set<string> | null = null;
    try {
      const { data, error } = await client.storage
        .from('complaint-photos')
        .list(userId, { limit: 1000 });
      if (!error) {
        listed = new Set(
          (data ?? [])
            .filter(
              (entry) =>
                entry &&
                typeof entry.name === 'string' &&
                entry.name &&
                // Folders list with metadata null; only files are removed.
                (entry as { metadata?: unknown }).metadata !== null,
            )
            .map((entry) => `${userId}/${entry.name}`),
        );
      }
    } catch {
      listed = null;
    }
    const photosListIncomplete = listed === null;

    const toRemove = new Set<string>();
    if (listed) {
      for (const path of listed) toRemove.add(path);
      for (const path of fromComplaints) {
        // A path under the user's own folder that is no longer listed
        // is already gone — nothing to remove. A path outside the
        // folder can't be verified by the listing, so try it anyway.
        if (listed.has(path) || !path.startsWith(`${userId}/`)) {
          toRemove.add(path);
        }
      }
    } else {
      for (const path of fromComplaints) toRemove.add(path);
    }

    const photosFailed: string[] = [];
    let photosRemoved = 0;
    await Promise.allSettled(
      [...toRemove].map(async (path) => {
        try {
          const { error } = await client.storage
            .from('complaint-photos')
            .remove([path]);
          if (error) photosFailed.push(path);
          else photosRemoved += 1;
        } catch {
          photosFailed.push(path);
        }
      }),
    );
    return { photosRemoved, photosFailed, photosListIncomplete };
  }

  /**
   * Delete an account and everything filed under it. Deleting the
   * auth user cascade-deletes the profile row, the user's
   * complaints, and those complaints' history rows (migrations
   * 001/002/004) — so the counts are taken first and returned, so
   * the console can report honestly what went with the account.
   * The user's photo files are removed from the `complaint-photos`
   * bucket first (see removeUserPhotos); a storage failure never
   * blocks the delete, it is reported in the returned counts.
   *
   * Guards: an admin can never delete their own account (403), and
   * the last remaining admin account cannot be deleted (409) —
   * promote another admin first.
   */
  async deleteUser(
    user: AuthenticatedUser,
    userId: string,
  ): Promise<{ deleted: DeletedAdminUser }> {
    await this.requireAdmin(user);
    if (userId === user.id) {
      throw new ForbiddenException(
        'You cannot delete your own account — ask another admin to remove it.',
      );
    }
    const client = this.requireServiceClient();

    const { data: target, error: targetError } = await client
      .from('profiles')
      .select('id, email, role')
      .eq('id', userId)
      .maybeSingle();
    if (targetError) {
      throw new InternalServerErrorException('The user could not be read.');
    }
    if (!target) {
      throw new NotFoundException('No user with that id.');
    }

    if (target.role === 'admin') {
      const { count: adminCount, error: adminCountError } = await client
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('role', 'admin');
      if (adminCountError) {
        throw new InternalServerErrorException('The user could not be read.');
      }
      if ((adminCount ?? 0) <= 1) {
        throw new ConflictException(
          'This is the last admin account — promote another admin before deleting it.',
        );
      }
    }

    const {
      data: complaintRows,
      count: complaintsRemoved,
      error: complaintsError,
    } = await client
      .from('complaints')
      .select('id, photo_url', { count: 'exact' })
      .eq('user_id', userId);
    if (complaintsError) {
      throw new InternalServerErrorException('The user could not be read.');
    }

    // Photos first, while the complaint rows (and their paths) still
    // exist. A storage failure never blocks the account delete — it
    // is reported in the returned counts instead.
    const photoCleanup = await this.removeUserPhotos(
      client,
      userId,
      (complaintRows ?? []).map((row) => row.photo_url ?? null),
    );

    const { error: deleteError } = await client.auth.admin.deleteUser(userId);
    if (deleteError) {
      throw new InternalServerErrorException(
        deleteError.message ?? 'The user could not be deleted.',
      );
    }
    return {
      deleted: {
        id: target.id,
        email: target.email,
        role: target.role as DeletedAdminUser['role'],
        complaintsRemoved: complaintsRemoved ?? 0,
        photosRemoved: photoCleanup.photosRemoved,
        photosFailed: photoCleanup.photosFailed,
        photosListIncomplete: photoCleanup.photosListIncomplete,
      },
    };
  }
}
