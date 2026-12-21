import type { NavigateFunction } from 'react-router-dom';
import { fetchMyProfile } from '../../services/api';
import {
  clearCachedRole,
  readCachedRole,
  readRoleHint,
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
 * A cached role for this exact session answers instantly with no
 * network; failing that, the persisted per-user role hint (last
 * confirmed role on this browser) also answers instantly — both
 * are unconfirmed and the caller revalidates in the background.
 * Only when neither exists is the backend asked (bounded — see
 * fetchMyProfile); a successful answer is cached + hinted for
 * the next visit. fetchMyProfile never throws.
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
    // misses here. The hint is the next line: keyed by user id,
    // it survives sign-out, so a returning admin routes straight
    // to /admin even while the backend is still waking.
    const cached = readCachedRole(userId, sessionKey);
    if (cached) return { role: cached.role, fromCache: true };
    const hint = readRoleHint(userId);
    if (hint) return { role: hint, fromCache: true };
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
 * cache or the persisted hint, the role is re-read in the
 * background and the user is moved to the right home if the fresh
 * role differs — a hint must never overrule a fresh network read.
 *
 * First-ever sign-in on this browser (no cache, no hint) with the
 * backend asleep: instead of giving up after one 5 s read and
 * dumping the user on the citizen dashboard, keep retrying with
 * backoff for up to ~90 s while the caller shows its routing /
 * busy shell. A first-time admin then still lands on /admin once
 * Render wakes. Only after that window does the honest citizen
 * fallback (with its background re-check) take over.
 */
export async function navigateAfterSignIn(
  navigate: NavigateFunction,
  accessToken: string | null,
  userId?: string | null,
): Promise<void> {
  const first = await fetchRole(accessToken, userId);
  let role = first.role;
  if (!role && accessToken && userId) {
    const deadline = Date.now() + 90_000;
    const delays = [2_000, 3_000, 5_000, 8_000, 12_000, 15_000];
    for (let attempt = 0; Date.now() < deadline; attempt++) {
      const delay = delays[Math.min(attempt, delays.length - 1)];
      await new Promise((resolve) =>
        window.setTimeout(resolve, Math.min(delay, deadline - Date.now())),
      );
      if (Date.now() >= deadline) break;
      const profile = await fetchMyProfile(accessToken);
      if (profile) {
        writeCachedRole(
          userId,
          profile.role,
          profile.department,
          sessionKeyForToken(accessToken),
        );
        role = profile.role;
        break;
      }
    }
  }
  navigate(routeForRole(role), { replace: true });
  if (first.fromCache && accessToken && userId) {
    void revalidateRole(accessToken, userId).then((fresh) => {
      if (fresh && fresh !== role) {
        navigate(routeForRole(fresh), { replace: true });
      }
    });
  }
}
