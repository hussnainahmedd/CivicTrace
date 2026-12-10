import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
    type ReactNode,
} from 'react';
import { isSupabaseConfigured, supabase } from '../services/supabase';
import { clearCachedRole } from '../features/auth/roleCache';

/*
  AuthContext — Week 13 (Context API for state management).
  One shared place for "who is signed in" across the whole app.
  The real session comes from Supabase Auth; in demo mode (project keys
  not filled in yet) a clearly labelled demo session is kept locally so
  the flows can still be demonstrated end to end.
*/

export interface AuthUser {
  id: string;
  /** Email address or phone number the user signed in with. */
  label: string;
  /** How they signed in: google | password | email-otp | phone-otp | demo */
  method: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  /** Supabase access token for calling the NestJS API (null in demo mode). */
  accessToken: string | null;
  loading: boolean;
  demoMode: boolean;
  startDemoSession: (label: string, method: string) => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const DEMO_SESSION_KEY = 'civictrace.demoSession';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      if (isSupabaseConfigured && supabase) {
        const { data } = await supabase.auth.getSession();
        if (!cancelled) {
          const sessionUser = data.session?.user;
          setAccessToken(data.session?.access_token ?? null);
          setUser(
            sessionUser
              ? {
                  id: sessionUser.id,
                  label:
                    sessionUser.email ??
                    sessionUser.phone ??
                    'CivicTrace user',
                  method: sessionUser.app_metadata?.provider ?? 'supabase',
                }
              : null,
          );
          setLoading(false);
        }

        const { data: listener } = supabase.auth.onAuthStateChange(
          (_event, session) => {
            const sessionUser = session?.user;
            // The session is gone — from any cause, not just the
            // Sign out button — so the cached role goes with it.
            // A later sign-in must never reuse the old session's
            // role, even for the same account.
            if (!session) clearCachedRole();
            setAccessToken(session?.access_token ?? null);
            setUser(
              sessionUser
                ? {
                    id: sessionUser.id,
                    label:
                      sessionUser.email ??
                      sessionUser.phone ??
                      'CivicTrace user',
                    method: sessionUser.app_metadata?.provider ?? 'supabase',
                  }
                : null,
            );
          },
        );
        return () => listener.subscription.unsubscribe();
      }

      // Demo mode: restore the labelled demo session, if one exists.
      // Session storage, same rule as the real session: tab only.
      const raw = window.sessionStorage.getItem(DEMO_SESSION_KEY);
      if (!cancelled) {
        setUser(raw ? (JSON.parse(raw) as AuthUser) : null);
        setLoading(false);
      }
      return undefined;
    }

    const cleanup = restoreSession();
    return () => {
      cancelled = true;
      void cleanup.then((fn) => fn?.());
    };
  }, []);

  const startDemoSession = useCallback((label: string, method: string) => {
    const demoUser: AuthUser = { id: 'demo-user', label, method };
    window.sessionStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(demoUser));
    setUser(demoUser);
  }, []);

  const signOut = useCallback(async () => {
    window.sessionStorage.removeItem(DEMO_SESSION_KEY);
    // The role belongs to the signed-out account — a different
    // account signing in later in this tab must never reuse it.
    clearCachedRole();
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    setAccessToken(null);
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      accessToken,
      loading,
      demoMode: !isSupabaseConfigured,
      startDemoSession,
      signOut,
    }),
    [user, accessToken, loading, startDemoSession, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>.');
  return context;
}
