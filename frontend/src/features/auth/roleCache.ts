/*
  Role cache — the signed-in user's role, kept in sessionStorage for
  the tab only (the same rule as the session itself: close the tab
  and it is gone). The role is read on almost every protected page
  and on every sign-in; without a cache each visit waits on
  GET /api/auth/me, which takes 30–50 s when the Render backend is
  asleep. With the cache, repeat visits route instantly and the
  fresh role is revalidated in the background, so a role changed by
  the admin is still picked up without a new sign-in.

  SESSION BINDING (2026-12-10): the cached role is valid ONLY for
  the exact session it was read under. The entry carries a
  fingerprint of the access token it was read with, and a lookup
  only hits when BOTH the user id AND the token fingerprint match.
  A new sign-in, a token refresh, or a different user all change
  the fingerprint, so a stale entry from an old session can never
  route anyone — the lookup simply misses and the role is read
  fresh from the database. The token itself is never stored here,
  only the fingerprint. The database profile (via /api/auth/me) is
  the only source of truth: the role is never read from JWT claims,
  user_metadata, localStorage, or cookies, and no role data ever
  goes into localStorage (it would leak across tabs).
*/

const ROLE_CACHE_KEY = 'civictrace.role.v1';

export interface CachedRole {
  userId: string;
  role: string;
  department: string | null;
  /** Fingerprint of the access token the role was read with. */
  sessionKey: string;
}

/**
 * Short non-cryptographic fingerprint (djb2) of an access token.
 * Only the fingerprint is stored — never the token itself.
 */
export function sessionKeyForToken(accessToken: string | null): string | null {
  if (!accessToken) return null;
  let hash = 5381;
  for (let i = 0; i < accessToken.length; i++) {
    hash = ((hash << 5) + hash + accessToken.charCodeAt(i)) >>> 0;
  }
  return hash.toString(36);
}

export function readCachedRole(
  userId: string,
  sessionKey: string | null,
): CachedRole | null {
  try {
    if (!sessionKey) return null;
    const raw = window.sessionStorage.getItem(ROLE_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedRole;
    if (
      parsed.userId !== userId ||
      parsed.sessionKey !== sessionKey ||
      typeof parsed.role !== 'string'
    ) {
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
  sessionKey: string | null,
): void {
  try {
    if (!sessionKey) return;
    window.sessionStorage.setItem(
      ROLE_CACHE_KEY,
      JSON.stringify({
        userId,
        role,
        department,
        sessionKey,
      } satisfies CachedRole),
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
