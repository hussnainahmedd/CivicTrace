import type { NavigateFunction } from 'react-router-dom';
import { fetchMyProfile } from '../../services/api';

/*
  Role-based landing after sign-in (2026-12-09 fix). The old code
  navigated every successful sign-in to /dashboard and let the
  dashboard redirect officers/admins afterwards — so an admin saw
  the citizen dashboard first and waited 5–10 s for the hop. Now the
  role is read FIRST (existing GET /api/auth/me via fetchMyProfile)
  and the user lands directly on their own home.

  Safety nets: if the role cannot be read (no token, backend asleep,
  timeout) the fallback is /dashboard, where DashboardPage still
  redirects officers/admins once the role resolves — and a successful
  sign-in never leaves the user stuck on the login page.
*/

/** Home route for a role: admins to the console, officers to the queue, everyone else to the citizen dashboard. */
export function routeForRole(role: string | null | undefined): string {
  if (role === 'admin') return '/admin';
  if (role === 'officer') return '/officer';
  return '/dashboard';
}

/** How long to wait for the role before falling back (the Render free-tier backend can be slow to wake). */
const ROLE_FETCH_TIMEOUT_MS = 8000;

/**
 * Read the caller's role (null when it cannot be read in time).
 * fetchMyProfile never throws — it returns null on any failure.
 */
export async function fetchRole(
  accessToken: string | null,
): Promise<string | null> {
  if (!accessToken) return null;
  const profile = await Promise.race([
    fetchMyProfile(accessToken),
    new Promise<null>((resolve) =>
      setTimeout(() => resolve(null), ROLE_FETCH_TIMEOUT_MS),
    ),
  ]);
  return profile?.role ?? null;
}

/**
 * After a successful sign-in, navigate straight to that role's home.
 * Always navigates somewhere — never leaves the user on the login
 * page after a successful sign-in.
 */
export async function navigateAfterSignIn(
  navigate: NavigateFunction,
  accessToken: string | null,
): Promise<void> {
  const role = await fetchRole(accessToken);
  navigate(routeForRole(role), { replace: true });
}
