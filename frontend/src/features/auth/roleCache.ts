/*
  Role cache — the signed-in user's role, kept in sessionStorage for
  the tab only (the same rule as the session itself: close the tab
  and it is gone). The role is read on almost every protected page
  and on every sign-in; without a cache each visit waits on
  GET /api/auth/me, which takes 30–50 s when the Render backend is
  asleep. With the cache, repeat visits route instantly and the
  fresh role is revalidated in the background, so a role changed by
  the admin is still picked up without a new sign-in.

  The cache is keyed by user id: signing in as a different account
  in the same tab never reuses the previous account's role.
*/

const ROLE_CACHE_KEY = 'civictrace.role.v1';

export interface CachedRole {
  userId: string;
  role: string;
  department: string | null;
}

export function readCachedRole(userId: string): CachedRole | null {
  try {
    const raw = window.sessionStorage.getItem(ROLE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedRole;
    if (parsed.userId !== userId || typeof parsed.role !== 'string') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function writeCachedRole(
  userId: string,
  role: string,
  department: string | null,
): void {
  try {
    window.sessionStorage.setItem(
      ROLE_CACHE_KEY,
      JSON.stringify({ userId, role, department } satisfies CachedRole),
    );
  } catch {
    // Storage full or unavailable — the fetch still works, the
    // next visit just waits on the network again.
  }
}

export function clearCachedRole(): void {
  try {
    window.sessionStorage.removeItem(ROLE_CACHE_KEY);
  } catch {
    // Nothing to do — the cache is best-effort.
  }
}
