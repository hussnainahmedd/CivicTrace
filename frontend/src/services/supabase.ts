import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/*
  Supabase client (Week 14 — frontend <-> backend communication).
  CivicTrace uses Supabase Auth for Google, email (password + OTP) and
  phone OTP sign-in, and Supabase Postgres for application data.

  The URL and anon key come from the project's .env file
  (see .env.example). The anon key is safe to expose in the browser —
  Row Level Security on the tables decides what it can actually reach.

  When the keys are not filled in yet, the app runs in a clearly
  labelled demo mode so every flow can still be demonstrated.
*/

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as
  | string
  | undefined;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl as string, supabaseAnonKey as string, {
      auth: {
        /*
          Session rule (owner, 2026-11-18): the sign-in lives in
          sessionStorage, so it lasts for the tab only — close the
          tab (or the browser) and you are signed out, like a
          session cookie. supabase-js would otherwise persist the
          session in localStorage and keep the citizen signed in
          across visits, which the owner explicitly does not want.
          The OAuth redirect still completes because the flow stays
          inside the same tab.
        */
        storage: window.sessionStorage,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
