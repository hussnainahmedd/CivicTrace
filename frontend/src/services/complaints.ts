import { supabase } from './supabase';
import type { Complaint } from '../types/complaint';

/*
  complaints service — reads the signed-in citizen's own complaints
  from Supabase (RLS already restricts rows to the owner; the filter
  here just orders and scopes the query). If the complaints table
  does not exist yet (migration 002 not run), the service reports
  `unavailable` so the dashboard can say so honestly instead of
  pretending the citizen has no reports.
*/

export interface MyComplaintsResult {
  complaints: Complaint[];
  /** True when the complaints table could not be reached at all. */
  unavailable: boolean;
}

export async function listMyComplaints(
  userId: string,
): Promise<MyComplaintsResult> {
  if (!supabase) return { complaints: [], unavailable: false };

  const { data, error } = await supabase
    .from('complaints')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) return { complaints: [], unavailable: true };
  return { complaints: (data ?? []) as Complaint[], unavailable: false };
}

/** The photo bucket the owner creates in Supabase Storage (migration 003). */
export const COMPLAINT_PHOTOS_BUCKET = 'complaint-photos';

export interface NewComplaint {
  title: string;
  description: string | null;
  category: string;
  department: string;
  latitude: number;
  longitude: number;
  areaLabel: string | null;
  /** Storage path inside the complaint-photos bucket, if a photo was added. */
  photoPath: string | null;
}

export type CreateComplaintResult =
  | { complaint: Complaint; error: null }
  | { complaint: null; error: string };

/** Insert one complaint for the signed-in citizen (RLS enforces ownership). */
export async function createComplaint(
  userId: string,
  input: NewComplaint,
): Promise<CreateComplaintResult> {
  if (!supabase)
    return { complaint: null, error: 'Reporting is not connected yet.' };

  const { data, error } = await supabase
    .from('complaints')
    .insert({
      user_id: userId,
      title: input.title,
      description: input.description,
      category: input.category,
      department: input.department,
      latitude: input.latitude,
      longitude: input.longitude,
      area_label: input.areaLabel,
      photo_url: input.photoPath,
    })
    .select('*')
    .single();

  if (error) return { complaint: null, error: error.message };
  return { complaint: data as Complaint, error: null };
}

export interface GetComplaintResult {
  complaint: Complaint | null;
  /** True when the read itself failed (distinct from "not yours / not found"). */
  unavailable: boolean;
}

/**
 * Apply the AI suggestion: change the complaint's category and
 * department to the suggested ones. RLS allows a citizen to update
 * their own rows; the category/department check constraints in
 * migration 002 still apply, so only real values ever land.
 */
export async function updateComplaintCategory(
  complaintId: string,
  category: string,
  department: string,
): Promise<{ ok: boolean; error: string | null }> {
  if (!supabase) return { ok: false, error: 'Reporting is not connected yet.' };

  const { error } = await supabase
    .from('complaints')
    .update({ category, department })
    .eq('id', complaintId);

  if (error) return { ok: false, error: error.message };
  return { ok: true, error: null };
}

/** Read one of the citizen's own complaints by id (RLS hides everyone else's). */
export async function getComplaint(id: string): Promise<GetComplaintResult> {
  if (!supabase) return { complaint: null, unavailable: false };

  const { data, error } = await supabase
    .from('complaints')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) return { complaint: null, unavailable: true };
  return { complaint: (data as Complaint | null) ?? null, unavailable: false };
}

export type UploadPhotoResult =
  | { path: string; error: null }
  | { path: null; error: string };

/**
 * Upload a complaint photo under the citizen's own folder
 * (`<user-id>/<timestamp>-<name>`), which is what the bucket
 * policies in migration 003 check.
 */
export async function uploadComplaintPhoto(
  userId: string,
  file: File,
): Promise<UploadPhotoResult> {
  if (!supabase)
    return { path: null, error: 'Photo storage is not connected yet.' };

  const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
  const path = `${userId}/${Date.now()}-${safeName}`;
  const { error } = await supabase.storage
    .from(COMPLAINT_PHOTOS_BUCKET)
    .upload(path, file, { contentType: file.type, upsert: false });

  if (error) return { path: null, error: error.message };
  return { path, error: null };
}

/**
 * Resolve a stored photo path to a short-lived signed URL for display.
 * Values that are already full URLs pass through untouched.
 */
export async function getComplaintPhotoUrl(
  photoUrl: string,
): Promise<string | null> {
  if (photoUrl.startsWith('http')) return photoUrl;
  if (!supabase) return null;

  const { data } = await supabase.storage
    .from(COMPLAINT_PHOTOS_BUCKET)
    .createSignedUrl(photoUrl, 3600);
  return data?.signedUrl ?? null;
}
