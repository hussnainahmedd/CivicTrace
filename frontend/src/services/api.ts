/*
  API service — Week 14 (communication between frontend and backend
  using REST APIs). The frontend sends the Supabase access token to the
  NestJS backend, whose guard verifies it before returning data.
*/

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL as string | undefined;

export interface MyProfile {
  id: string;
  email: string | null;
  phone: string | null;
  full_name: string | null;
  role: 'citizen' | 'officer' | 'admin';
}

/** GET /auth/me on the NestJS backend — returns the caller's profile
    (with the role that drives authorization), or null when the backend
    is not configured/reachable. */
export async function fetchMyProfile(
  accessToken: string,
): Promise<MyProfile | null> {
  if (!apiBaseUrl) return null;
  try {
    const response = await fetch(`${apiBaseUrl}/auth/me`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { profile: MyProfile | null };
    return data.profile;
  } catch {
    return null;
  }
}
