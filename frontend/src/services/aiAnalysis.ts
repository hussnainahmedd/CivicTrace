/*
  AI analysis service — the frontend's calls to the NestJS backend
  for the AI suggestion card (Day 2, 2026-11-17). The browser never
  talks to the Python AI service directly: the backend fetches the
  photo, calls the models, stores the result and advances the
  complaint to `ai_analysed`. Every call carries the citizen's
  Supabase access token; the backend's guard rejects a missing one.
*/

import type { AiServiceStatus, AnalyzeResult } from '../types/aiAnalysis';

const apiBaseUrl =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';

export type AiAnalyzeOutcome =
  | { ok: true; data: AnalyzeResult }
  | {
      ok: false;
      reason:
        | 'no-photo'
        | 'past-ai-step'
        | 'migration-pending'
        | 'ai-unavailable'
        | 'not-found'
        | 'forbidden'
        | 'unavailable';
    };

/** POST /api/ai/analyze/:id — run the models on one complaint. */
export async function analyzeComplaint(
  accessToken: string,
  complaintId: string,
): Promise<AiAnalyzeOutcome> {
  try {
    const response = await fetch(
      `${apiBaseUrl}/api/ai/analyze/${complaintId}`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${accessToken}` },
      },
    );
    if (response.ok) {
      return { ok: true, data: (await response.json()) as AnalyzeResult };
    }
    const body = (await response.json().catch(() => null)) as {
      message?: string;
    } | null;
    const message = body?.message ?? '';
    if (response.status === 400) return { ok: false, reason: 'no-photo' };
    if (response.status === 403) return { ok: false, reason: 'forbidden' };
    if (response.status === 404) return { ok: false, reason: 'not-found' };
    if (response.status === 409) return { ok: false, reason: 'past-ai-step' };
    if (response.status === 503 && message.includes('Migration 005')) {
      return { ok: false, reason: 'migration-pending' };
    }
    if (response.status === 503) return { ok: false, reason: 'ai-unavailable' };
    return { ok: false, reason: 'unavailable' };
  } catch {
    return { ok: false, reason: 'unavailable' };
  }
}

/** GET /api/ai/status — is the AI service configured and reachable? */
export async function getAiStatus(
  accessToken: string,
): Promise<AiServiceStatus | null> {
  try {
    const response = await fetch(`${apiBaseUrl}/api/ai/status`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!response.ok) return null;
    return (await response.json()) as AiServiceStatus;
  } catch {
    return null;
  }
}
