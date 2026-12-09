import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { isSupabaseConfigured, supabase } from '../../services/supabase';
import { useAuth } from '../../store/AuthContext';
import { FormError } from './authUi';

/*
  Google sign-in — one tap through Supabase Auth's Google provider.
  In demo mode it simulates the same round-trip so the flow can be
  shown before the Google OAuth client is connected.
*/

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
      <path
        fill="#4285F4"
        d="M23.5 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.4 3.58v2.97h3.88c2.27-2.09 3.57-5.17 3.57-8.74z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.88-2.97c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.07A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.32A7.2 7.2 0 0 1 4.91 12c0-.81.14-1.59.38-2.32V6.61H1.28a12 12 0 0 0 0 10.78l4.01-3.07z"
      />
      <path
        fill="#EA4335"
        d="M12 4.73c1.76 0 3.34.61 4.58 1.8l3.44-3.44A11.99 11.99 0 0 0 12 0a12 12 0 0 0-10.72 6.61l4.01 3.07C6.23 6.84 8.88 4.73 12 4.73z"
      />
    </svg>
  );
}

export default function GoogleButton() {
  const navigate = useNavigate();
  const { demoMode, startDemoSession } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setError(null);
    setLoading(true);
    try {
      if (isSupabaseConfigured && supabase) {
        const { error: oauthError } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          // Return to the login page, not /dashboard: LoginPage reads
          // the role first and sends admins/officers straight to their
          // own home instead of flashing the citizen dashboard.
          options: { redirectTo: `${window.location.origin}/login` },
        });
        if (oauthError) throw oauthError;
        return; // Browser is leaving for Google.
      }
      // Demo mode: simulate the Google round-trip.
      await new Promise((resolve) => setTimeout(resolve, 900));
      startDemoSession('demo.citizen@gmail.com', 'google');
      navigate('/dashboard');
    } catch {
      setError('Google sign-in could not be started. Please try again.');
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <motion.button
        type="button"
        onClick={handleClick}
        disabled={loading}
        whileTap={{ scale: 0.98 }}
        className="flex w-full items-center justify-center gap-3 rounded-full border border-line bg-white px-4 py-3 text-sm font-semibold text-ink transition-all hover:border-muted/50 active:scale-[0.98] disabled:opacity-60"
      >
        {loading ? (
          <span
            aria-hidden
            className="h-4 w-4 animate-spin rounded-full border-2 border-ink/20 border-t-ink"
          />
        ) : (
          <GoogleMark />
        )}
        Continue with Google
      </motion.button>
      {demoMode && (
        <p className="text-center text-xs text-muted">
          Demo mode — Google connects for real once the project keys are
          added.
        </p>
      )}
      <FormError message={error} />
    </div>
  );
}
