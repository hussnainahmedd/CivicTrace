import type { NavigateFunction } from 'react-router-dom';
import { fetchMyProfile } from '../../services/api';
import {
  clearCachedRole,
  readCachedRole,
  sessionKeyForToken,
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

  Self-healing (2026-12-10): the backend itself went down (Render
  503 hibernate-wake-error) and every role read failed — so a
  cache-hit route is NEVER trusted blindly: after a cached route,
  the role is re-read in the background and the user is moved to
  the right home if the fresh role differs. A cached role is a
  shortcut for speed, not the truth.
*/

/** Home route for a role: admins to the console, officers to the queue, everyone else to the citizen dashboard. */
export function routeForRole(role: string | null | undefined): string {
  if (role === 'admin') return '/admin';
  if (role === 'officer') return '/officer';
  return '/dashboard';
}

export interface RoleRead {
  role: string | null;
  /**
   * True when the role came from the sessionStorage cache and no
   * network call was made — the caller must treat it as
   * unconfirmed and revalidate it in the background.
   */
  fromCache: boolean;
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
): Promise<RoleRead> {
  if (!accessToken) return { role: null, fromCache: false };
  const sessionKey = sessionKeyForToken(accessToken);
  if (userId) {
    // The cache only answers for the exact session (token) the
    // role was read under — a new sign-in or a token refresh
    // misses here and the role is read fresh from the database.
    const cached = readCachedRole(userId, sessionKey);
    if (cached) return { role: cached.role, fromCache: true };
  }
  const profile = await fetchMyProfile(accessToken);
  if (profile && userId) {
    writeCachedRole(userId, profile.role, profile.department, sessionKey);
  }
  return { role: profile?.role ?? null, fromCache: false };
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
  writeCachedRole(
    userId,
    profile.role,
    profile.department,
    sessionKeyForToken(accessToken),
  );
  return profile.role;
}

/**
 * After a successful sign-in, navigate straight to that role's home.
 * Always navigates somewhere — never leaves the user on the login
 * page after a successful sign-in. When the route came from the
 * cache, the role is re-read in the background and the user is
 * moved to the right home if the fresh role differs — a cached
 * role must never overrule a fresh network read.
 */
export async function navigateAfterSignIn(
  navigate: NavigateFunction,
  accessToken: string | null,
  userId?: string | null,
): Promise<void> {
  const { role, fromCache } = await fetchRole(accessToken, userId);
  navigate(routeForRole(role), { replace: true });
  if (fromCache && accessToken && userId) {
    void revalidateRole(accessToken, userId).then((fresh) => {
      if (fresh && fresh !== role) {
        navigate(routeForRole(fresh), { replace: true });
      }
    });
  }
}
