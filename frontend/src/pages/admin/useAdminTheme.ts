import { useCallback, useState } from 'react';

/*
  Admin console theme (2026-12-10, owner's direction): the /admin
  console ships dark and the topbar toggle switches it to bright.
  The choice is a UI preference, so it lives in localStorage (not
  sessionStorage — the auth session is tab-only by the owner's
  rule, but a theme preference should survive a reload). Default
  is dark, the look the owner approved. The value is applied as
  data-admin-theme on the console root; the token sets in
  styles/index.css do the rest.
*/

export type AdminTheme = 'dark' | 'light';

const STORAGE_KEY = 'civictrace.admin-theme';

export function readAdminTheme(): AdminTheme {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'light'
      ? 'light'
      : 'dark';
  } catch {
    return 'dark';
  }
}

export function useAdminTheme(): [AdminTheme, () => void] {
  const [theme, setTheme] = useState<AdminTheme>(readAdminTheme);
  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: AdminTheme = prev === 'dark' ? 'light' : 'dark';
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Storage unavailable — the toggle still works for this
        // visit, the choice just doesn't survive a reload.
      }
      return next;
    });
  }, []);
  return [theme, toggleTheme];
}
