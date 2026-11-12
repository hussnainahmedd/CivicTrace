/*
  API service — Week 14 (communication between frontend and backend
  using REST APIs). The frontend sends the Supabase access token to the
  NestJS backend, whose guard verifies it before returning data.

  Routing: the API always lives under /api on the same origin —
  locally that is http://localhost:3000 (set VITE_API_BASE_URL), and on
  Vercel the project routes /api/* to the backend service, so the
  variable is left unset there and calls stay same-origin.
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
