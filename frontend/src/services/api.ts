/*
  API service — Week 14 (communication between frontend and backend
  using REST APIs). The frontend sends the Supabase access token to the
  NestJS backend, whose guard verifies it before returning data.

  Routing: the API always lives under /api. Locally that is
  http://localhost:3000; in production the backend runs on Render
  as its own service (since 2026-11-16), so VITE_API_BASE_URL
  carries its origin (e.g. https://civictrace-backend.onrender.com)
  and calls are cross-origin — the backend's CORS allowlist
  includes this frontend's Vercel origin.
*/

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';

/*
  Wake-up ping (2026-12-21): the Render free-tier backend sleeps
  after ~15 min idle and takes ~60 s to wake. Firing a
  fire-and-forget health check when the landing or login page
  loads starts that wake while the user is still reading/signing
  in, so the role read and first data calls usually meet a warm
  backend. Once per page load, never blocks, failures ignored.
*/
let wakePingSent = false;
export function wakeBackend(): void {
  if (wakePingSent) return;
  wakePingSent = true;
  try {
    void fetch(`${apiBaseUrl}/api/health`, { method: 'GET' }).catch(
      () => undefined,
    );
  } catch {
    // Ignore — the real calls will wake it the slow way.
  }
}

/*
  Bounded fetch — a sleeping backend must never hold a page forever.
  The NestJS backend runs on Render's free tier, which sleeps when
  idle; its first call can take 30–50 s. Without a bound, every page
  that waits on the backend sits on its loading state for that whole
  time. With one, the call fails fast and the page shows its honest
  "didn't answer — try again" state instead. Warm backends answer in
  well under a second, so a 10 s bound never trips on a healthy call.
*/
const DEFAULT_FETCH_TIMEOUT_MS = 10000;

export async function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit = {},
  timeoutMs: number = DEFAULT_FETCH_TIMEOUT_MS,
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(input, { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

export interface MyProfile {
  id: string;
  email: string | null;
  phone: string | null;
  full_name: string | null;
  role: 'citizen' | 'officer' | 'admin';
  /** The department an officer serves (migration 004); null otherwise. */
  department: string | null;
}

/** GET /api/auth/me on the NestJS backend — returns the caller's
    profile (with the role that drives authorization), or null when the
    backend is not reachable. */
export async function fetchMyProfile(
  accessToken: string,
): Promise<MyProfile | null> {
  try {
    // The role read is on the critical path of every sign-in and
    // every protected page — 5 s, then the caller falls back
    // (cached role, or the citizen view with a background re-check)
    // instead of holding a blank screen.
    const response = await fetchWithTimeout(
      `${apiBaseUrl}/api/auth/me`,
      {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
      5000,
    );
    if (!response.ok) return null;
    const data = (await response.json()) as { profile: MyProfile | null };
    return data.profile;
  } catch {
    return null;
  }
}

/* ---------- Officer API (department queue, Day 1 build) ---------- */

import type {
  Complaint,
  ComplaintStatus,
  ComplaintStatusHistory,
} from '../types/complaint';

export type OfficerFetch<T> =
  | { ok: true; data: T }
  | {
      ok: false;
      reason: 'forbidden' | 'not_found' | 'conflict' | 'invalid' | 'unavailable';
      message?: string;
    };

async function officerFetch<T>(
  accessToken: string,
  path: string,
  init?: { method?: string; body?: unknown },
): Promise<OfficerFetch<T>> {
  try {
    const response = await fetchWithTimeout(`${apiBaseUrl}${path}`, {
      method: init?.method ?? 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(init?.body ? { body: JSON.stringify(init.body) } : {}),
    });
    if (!response.ok) {
      let message: string | undefined;
      try {
        const body = (await response.json()) as { message?: string | string[] };
        message = Array.isArray(body.message)
          ? body.message.join(' ')
          : body.message;
      } catch {
        message = undefined;
      }
      if (response.status === 400)
        return { ok: false, reason: 'invalid', message };
      if (response.status === 403)
        return { ok: false, reason: 'forbidden', message };
      if (response.status === 404)
        return { ok: false, reason: 'not_found', message };
      if (response.status === 409)
        return { ok: false, reason: 'conflict', message };
      return { ok: false, reason: 'unavailable', message };
    }
    return { ok: true, data: (await response.json()) as T };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

export interface OfficerQueueData {
  department: string | null;
  complaints: Complaint[];
}

/** GET /api/officer/queue — the caller's department queue. The
    backend proves the officer role; RLS scopes the rows. */
export function fetchOfficerQueue(
  accessToken: string,
): Promise<OfficerFetch<OfficerQueueData>> {
  return officerFetch<OfficerQueueData>(accessToken, '/api/officer/queue');
}

export interface OfficerComplaintDetailData {
  department: string;
  complaint: Complaint;
  history: ComplaintStatusHistory[];
  historyUnavailable: boolean;
  allowedNextStatuses: ComplaintStatus[];
  photoUrl: string | null;
  photoAccess: 'signed' | 'no_photo' | 'unavailable';
}

/** GET /api/officer/complaints/:id — one complaint in the officer's
    department, with its recorded history and legal next moves. */
export function fetchOfficerComplaint(
  accessToken: string,
  complaintId: string,
): Promise<OfficerFetch<OfficerComplaintDetailData>> {
  return officerFetch<OfficerComplaintDetailData>(
    accessToken,
    `/api/officer/complaints/${complaintId}`,
  );
}

/** PATCH /api/officer/complaints/:id/status — one validated status
    move. The backend rejects illegal moves with 409; the database
    trigger records the change in the status history. */
export function updateOfficerComplaintStatus(
  accessToken: string,
  complaintId: string,
  status: ComplaintStatus,
): Promise<OfficerFetch<OfficerComplaintDetailData>> {
  return officerFetch<OfficerComplaintDetailData>(
    accessToken,
    `/api/officer/complaints/${complaintId}/status`,
    { method: 'PATCH', body: { status } },
  );
}

/* ---------- Citizen verification (Day 4) ---------- */

export interface VerificationData {
  complaintId: string;
  action: 'confirm' | 'dispute';
  status: 'verified' | 'reopened';
}

/** POST /api/complaints/:id/verification — the citizen's verdict
    on a Resolved complaint: confirm (→ Verified) or dispute
    (→ Reopened). The backend proves ownership and that the
    complaint is actually Resolved. */
export function verifyComplaint(
  accessToken: string,
  complaintId: string,
  action: 'confirm' | 'dispute',
): Promise<OfficerFetch<VerificationData>> {
  return officerFetch<VerificationData>(
    accessToken,
    `/api/complaints/${complaintId}/verification`,
    { method: 'POST', body: { action } },
  );
}

/* ---------- Public live map (Day 5) ---------- */

export interface PublicMapComplaint {
  id: string;
  category: string;
  status: ComplaintStatus;
  latitude: number;
  longitude: number;
  area_label: string | null;
  created_at: string;
}

export type PublicMapFetch =
  | { ok: true; complaints: PublicMapComplaint[] }
  | { ok: false; reason: 'pending' | 'unavailable'; message?: string };

/** GET /api/map/complaints — the privacy-safe public feed
    (location + category + status only, migration 006's view).
    No token: this is the public map. */
export async function fetchPublicMap(): Promise<PublicMapFetch> {
  try {
    const response = await fetchWithTimeout(
      `${apiBaseUrl}/api/map/complaints`,
      {},
      10000,
    );
    if (!response.ok) {
      let message: string | undefined;
      try {
        const body = (await response.json()) as { message?: string };
        message = body.message;
      } catch {
        message = undefined;
      }
      return {
        ok: false,
        reason: response.status === 503 ? 'pending' : 'unavailable',
        message,
      };
    }
    const data = (await response.json()) as {
      complaints: PublicMapComplaint[];
    };
    return { ok: true, complaints: data.complaints };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

/* ---------- Admin console + analytics (Days 6-8) ---------- */

export interface AdminOverviewData {
  totals: {
    complaints: number;
    active: number;
    resolvedAwaitingVerification: number;
    verified: number;
    closed: number;
  };
  byStatus: Record<string, number>;
  byDepartment: {
    department: string;
    total: number;
    active: number;
    resolved: number;
  }[];
  byCategory: { category: string; total: number }[];
  averageResolutionHours: number | null;
  hotspots: { area: string; total: number }[];
  recent: {
    id: string;
    title: string;
    category: string;
    department: string;
    status: ComplaintStatus;
    area_label: string | null;
    created_at: string;
  }[];
}

export interface AdminUserData {
  id: string;
  email: string | null;
  full_name: string | null;
  role: 'citizen' | 'officer' | 'admin';
  department: string | null;
  created_at: string;
}

export function fetchAdminOverview(
  accessToken: string,
): Promise<OfficerFetch<AdminOverviewData>> {
  return officerFetch<AdminOverviewData>(accessToken, '/api/admin/overview');
}

export function fetchAdminUsers(
  accessToken: string,
): Promise<OfficerFetch<{ users: AdminUserData[] }>> {
  return officerFetch<{ users: AdminUserData[] }>(
    accessToken,
    '/api/admin/users',
  );
}

export function createAdminUser(
  accessToken: string,
  body: {
    email: string;
    password: string;
    role: 'citizen' | 'officer' | 'admin';
    department?: string;
  },
): Promise<OfficerFetch<{ user: AdminUserData }>> {
  return officerFetch<{ user: AdminUserData }>(accessToken, '/api/admin/users', {
    method: 'POST',
    body,
  });
}

export function updateAdminUser(
  accessToken: string,
  userId: string,
  body: {
    role: 'citizen' | 'officer' | 'admin';
    department?: string | null;
  },
): Promise<OfficerFetch<{ user: AdminUserData }>> {
  return officerFetch<{ user: AdminUserData }>(
    accessToken,
    `/api/admin/users/${userId}`,
    { method: 'PATCH', body },
  );
}

export interface DeletedAdminUserData {
  id: string;
  email: string | null;
  role: 'citizen' | 'officer' | 'admin';
  /** Reports filed by this account, removed with it by the cascade. */
  complaintsRemoved: number;
  /** Photo files removed from the `complaint-photos` bucket. */
  photosRemoved: number;
  /** Full bucket paths that could not be removed (reported, never fatal). */
  photosFailed: string[];
  /** True when the bucket folder listing failed, so files not tied to a
   * complaint row may still remain in storage. */
  photosListIncomplete: boolean;
}

export function deleteAdminUser(
  accessToken: string,
  userId: string,
): Promise<OfficerFetch<{ deleted: DeletedAdminUserData }>> {
  return officerFetch<{ deleted: DeletedAdminUserData }>(
    accessToken,
    `/api/admin/users/${userId}`,
    { method: 'DELETE' },
  );
}
