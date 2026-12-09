import type { NavigateFunction } from 'react-router-dom';
import { fetchMyProfile } from '../../services/api';
import {
  clearCachedRole,
  readCachedRole,
  writeCachedRole,
} from './roleCache';

export { clearCachedRole };

/*
  Role-based landing after sign-in (2026-12-09 fix, speed pass
  2026-12-09). The old code navigated every successful sign-in to
  /dashboard and let the dashboard redirect officers/admins
  afterwards — so an admin saw the citizen dashboard first and
  waited 5–10 s for the hop. Now the role is read FIRST (existing
  GET /api/auth/me via fetchMyProfile) and the user lands directly
  on their own home.

  Speed pass: the role is cached in sessionStorage per user id, so
  a repeat visit routes instantly even while the Render backend is
  asleep — the fresh role is revalidated in the background
  (revalidateRole). The network read itself is bounded at 5 s
  inside fetchMyProfile; a sleeping backend falls back to
  /dashboard, where DashboardPage still redirects officers/admins
  once the role resolves — and a successful sign-in never leaves
  the user stuck on the login page.
*/

/** Home route for a role: admins to the console, officers to the queue, everyone else to the citizen dashboard. */
export function routeForRole(role: string | null | undefined): string {
  if (role === 'admin') return '/admin';
  if (role === 'officer') return '/officer';
  return '/dashboard';
}

/**
 * Read the caller's role (null when it cannot be read in time).
 * A cached role for this user answers instantly with no network;
 * otherwise the backend is asked (bounded — see fetchMyProfile)
 * and a successful answer is cached for the next visit.
 * fetchMyProfile never throws — it returns null on any failure.
 */
export async function fetchRole(
  accessToken: string | null,
  userId?: string | null,
): Promise<string | null> {
  if (!accessToken) return null;
  if (userId) {
    const cached = readCachedRole(userId);
    if (cached) return cached.role;
  }
  const profile = await fetchMyProfile(accessToken);
  if (profile && userId) {
    writeCachedRole(userId, profile.role, profile.department);
  }
  return profile?.role ?? null;
}

/**
 * Re-read the role in the background after an instant cached route,
 * so a role the admin changed since the last sign-in is picked up
 * without making the user wait. Returns the fresh role, or null
 * when it could not be read (the cached role stays in force).
 */
export async function revalidateRole(
  accessToken: string | null,
  userId: string | null | undefined,
): Promise<string | null> {
  if (!accessToken || !userId) return null;
  const profile = await fetchMyProfile(accessToken);
  if (!profile) return null;
  writeCachedRole(userId, profile.role, profile.department);
  return profile.role;
}

/**
 * After a successful sign-in, navigate straight to that role's home.
 * Always navigates somewhere — never leaves the user on the login
 * page after a successful sign-in.
 */
export async function navigateAfterSignIn(
  navigate: NavigateFunction,
  accessToken: string | null,
  userId?: string | null,
): Promise<void> {
  const role = await fetchRole(accessToken, userId);
  navigate(routeForRole(role), { replace: true });
}
