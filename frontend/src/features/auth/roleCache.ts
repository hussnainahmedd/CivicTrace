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
  the only source of truth: the role is never read from JWT claims
  or user_metadata.

  ROLE HINT (2026-12-21): the session binding above has one bad
  side effect — EVERY new sign-in misses the cache, so a returning
  admin whose backend is asleep (Render free tier, ~60 s wake)
  waited on /api/auth/me, timed out, and landed on the citizen
  dashboard in a "checking…" state. To fix that, the last
  CONFIRMED role is also kept as a routing hint in localStorage,
  keyed by Supabase user id (civictrace.role-hint.<userId>), so it
  survives sign-out and tab close. On the next sign-in the hint
  routes instantly (admin → /admin) and the fresh role is
  revalidated in the background; a different fresh role corrects
  the route and rewrites the hint. The hint is ONLY a routing
  hint, never authorization: it grants nothing, every API call is
  still backend-guarded, and /admin data still 403s for
  non-admins. Keying by user id means a different account signing
  in on the same browser never inherits another user's hint.
  Tradeoff accepted: the hint reveals that this browser once
  signed in as that role — the same exposure as a remembered
  email field — in exchange for never dumping a returning admin
  on the citizen dashboard while the backend wakes.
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
  // Every confirmed role also refreshes the persisted routing
  // hint, so the next sign-in routes instantly even while the
  // backend is asleep. Only fresh network reads reach this
  // function — a hint is never written from another hint.
  writeRoleHint(userId, role);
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
  // The persisted role hint is deliberately NOT cleared on
  // sign-out: surviving sign-out is its whole point. It is keyed
  // by user id, so it can only ever route its own account.
}

/* ---------- Persisted role hint (routing only, 2026-12-21) ---------- */

const ROLE_HINT_PREFIX = 'civictrace.role-hint.';
const KNOWN_ROLES = new Set(['citizen', 'officer', 'admin']);

/**
 * Last confirmed role for this exact user id, or null when this
 * browser has never confirmed one. Routing hint only — callers
 * must revalidate against /api/auth/me in the background and
 * correct the route if the fresh role differs.
 */
export function readRoleHint(userId: string): string | null {
  try {
    const role = window.localStorage.getItem(ROLE_HINT_PREFIX + userId);
    return role && KNOWN_ROLES.has(role) ? role : null;
  } catch {
    return null;
  }
}

export function writeRoleHint(userId: string, role: string): void {
  try {
    if (!KNOWN_ROLES.has(role)) return;
    window.localStorage.setItem(ROLE_HINT_PREFIX + userId, role);
  } catch {
    // Storage unavailable — next sign-in just waits on the network.
  }
}
