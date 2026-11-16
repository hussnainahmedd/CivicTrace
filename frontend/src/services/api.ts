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
