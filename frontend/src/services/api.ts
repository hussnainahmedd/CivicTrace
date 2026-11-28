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
    const response = await fetch(`${apiBaseUrl}/api/auth/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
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
    const response = await fetch(`${apiBaseUrl}${path}`, {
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
