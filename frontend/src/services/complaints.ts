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
