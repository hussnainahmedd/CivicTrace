import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../../store/AuthContext';
import GoogleButton from '../../features/auth/GoogleButton';
import EmailAuthForm from '../../features/auth/EmailAuthForm';
import PhoneAuthForm from '../../features/auth/PhoneAuthForm';
import MapPanel from '../../components/map/MapPanel';

/*
  Login page — Smart Save-style split screen: the sign-in panel on the
  left, a real 3D Islamabad map on the right.
  Methods (owner's decision, 2026-11-12): Google · email with password
  OR one-time code · phone number with SMS code. No GitHub — this
  platform is for citizens, not only students and coders.
*/

type Method = 'email' | 'phone';

function BrandMark() {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand">
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden>
          <path
            fill="#ffffff"
            d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5z"
          />
        </svg>
      </div>
      <div>
        <p className="text-lg font-extrabold tracking-tight text-ink">
          CIVIC<span className="text-brand">TRACE</span>
        </p>
        <p className="eyebrow text-muted">Islamabad · Civic Intelligence</p>
      </div>
    </div>
  );
}

export default function LoginPage() {
  const { user, loading, demoMode } = useAuth();
  const [method, setMethod] = useState<Method>('email');

  if (!loading && user) return <Navigate to="/dashboard" replace />;

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* ---- Sign-in panel ---- */}
      <div className="flex w-full flex-col justify-center px-5 py-10 sm:px-10 lg:w-[540px] lg:shrink-0 lg:px-14">
        <div className="mx-auto w-full max-w-md">
          <BrandMark />

          <div className="mt-10">
            <p className="eyebrow text-brand">Citizen access</p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink">
              Sign in to CivicTrace
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Report civic problems with photo evidence, track every update
              from the department, and verify the fix yourself.
            </p>
          </div>

          {demoMode && (
            <div className="mt-5 rounded-lg border border-dashed border-status-amber/60 bg-status-amber/5 px-3.5 py-2.5 text-xs font-medium text-status-amber">
              Demo mode — the Supabase project is not connected yet, so
              sign-in is simulated and every code is shown on screen.
            </div>
          )}

          <div className="mt-7">
            <GoogleButton />
          </div>

          <div className="my-6 flex items-center gap-3" aria-hidden>
            <span className="h-px flex-1 bg-line" />
            <span className="text-xs font-medium text-muted">
              or continue with
            </span>
            <span className="h-px flex-1 bg-line" />
          </div>

          {/* Email / phone method toggle */}
          <div
            className="mb-5 grid grid-cols-2 rounded-lg border border-line bg-white p-1"
            role="tablist"
            aria-label="Sign-in method"
          >
            {(
              [
                { key: 'email', label: 'Email' },
                { key: 'phone', label: 'Phone number' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                role="tab"
                aria-selected={method === tab.key}
                onClick={() => setMethod(tab.key)}
                className={`relative rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                  method === tab.key ? 'text-white' : 'text-muted hover:text-ink'
                }`}
              >
                {method === tab.key && (
                  <motion.span
                    layoutId="method-pill"
                    className="absolute inset-0 rounded-md bg-navy"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            ))}
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={method}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18 }}
            >
              {method === 'email' ? <EmailAuthForm /> : <PhoneAuthForm />}
            </motion.div>
          </AnimatePresence>

          <div className="mt-8 border-t border-line pt-5">
            <p className="text-xs leading-relaxed text-muted">
              <span className="font-semibold text-ink">
                Department officers &amp; admins:
              </span>{' '}
              sign in with the email and password issued by your
              administrator — officer accounts are not created publicly.
            </p>
            <p className="mt-3 text-xs text-muted">
              Demo build for a university semester project. Demonstration
              data is always labelled as simulated.
            </p>
          </div>
        </div>
      </div>

      {/* ---- 3D map panel (desktop) ---- */}
      <div className="relative hidden flex-1 lg:block">
        <MapPanel />
        <div className="pointer-events-none absolute left-6 top-6 max-w-sm rounded-xl bg-ink/85 p-5 text-white backdrop-blur-sm">
          <p className="eyebrow text-white/70">The platform</p>
          <p className="mt-2 text-xl font-bold leading-snug">
            Make Islamabad better, together.
          </p>
          <ol className="mt-3 space-y-1.5 text-sm text-white/85">
            <li>
              <span className="font-semibold text-white">1 · Report</span>{' '}
              with photo evidence
            </li>
            <li>
              <span className="font-semibold text-white">2 · Track</span>{' '}
              each department update
            </li>
            <li>
              <span className="font-semibold text-white">3 · Verify</span>{' '}
              the resolution yourself
            </li>
          </ol>
        </div>
      </div>
    </div>
  );
}
