import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  type Variants,
} from 'framer-motion';
import { useAuth } from '../../store/AuthContext';
import GoogleButton from '../../features/auth/GoogleButton';
import EmailAuthForm from '../../features/auth/EmailAuthForm';
import PhoneAuthForm from '../../features/auth/PhoneAuthForm';
import { navigateAfterSignIn } from '../../features/auth/routeByRole';
import { wakeBackend } from '../../services/api';
import TopoBackdrop from '../../components/common/TopoBackdrop';
import LogoMark from '../../components/common/Logo';

/*
  The two maps are lazy: MapLibre is the heaviest dependency in the
  app, and it used to ship inside the login chunk — so the sign-in
  form waited on the map library before it could paint. Now the
  form paints first and the maps arrive after, into the same slots
  (the static placeholders below hold their space).
*/
const MapPanel = lazy(() => import('../../components/map/MapPanel'));
const MiniMapCard = lazy(
  () => import('../../components/map/MiniMapCard'),
);

/* Static placeholder while a map chunk arrives — the same navy
   sector-grid look the map cards use underneath, no library. */
function MapPlaceholder({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={`relative overflow-hidden rounded-2xl border border-line bg-navy ${className ?? ''}`}
    >
      <div
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            'linear-gradient(#ffffff14 1px, transparent 1px), linear-gradient(90deg, #ffffff14 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />
      <div className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-ink/85 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-white/90">
        Live map · Islamabad
      </div>
    </div>
  );
}

/*
  Login page — Smart Save-style split screen: the sign-in panel on the
  left, a real 3D Islamabad map on the right.
  Methods (owner's decision, 2026-11-12): Google · email with password
  OR one-time code · phone number with SMS code. No GitHub — this
  platform is for citizens, not only students and coders.

  The panel is choreographed, not static (owner's redesign direction,
  2026-11-12): a spring-cascade entrance, a living mini 3D map inside
  the column, ambient Margalla-contour linework with a pointer glow,
  the form lifted into a card, and a Report → Track → Verify ticker
  that cycles on a timer. All loops respect prefers-reduced-motion.
*/

type Method = 'email' | 'phone';

const columnVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.085, delayChildren: 0.1 } },
};

const riseVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 200, damping: 23 },
  },
};

function BrandMark() {
  return (
    <div className="flex items-center gap-3">
      <motion.div
        initial={{ y: -18, opacity: 0, scale: 0.6 }}
        animate={{ y: 0, opacity: 1, scale: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 15, delay: 0.2 }}
        className="relative flex items-center justify-center"
      >
        <LogoMark size={42} />
        <motion.span
          aria-hidden
          className="absolute inset-0 rounded-full border-2 border-brand"
          initial={{ opacity: 0.55, scale: 1 }}
          animate={{ opacity: 0, scale: 1.6 }}
          transition={{ duration: 1.1, delay: 0.55, ease: 'easeOut' }}
        />
      </motion.div>
      <div>
        <p className="text-lg font-extrabold tracking-tight text-ink">
          CIVIC<span className="text-brand">TRACE</span>
        </p>
        <p className="eyebrow text-muted">Islamabad · Civic Intelligence</p>
      </div>
    </div>
  );
}

const STEPS = [
  { n: '1', title: 'Report', desc: 'Report with photo evidence' },
  { n: '2', title: 'Track', desc: 'Track each department update' },
  { n: '3', title: 'Verify', desc: 'Verify the resolution yourself' },
] as const;

function StepsTicker() {
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    const id = setInterval(
      () => setActive((a) => (a + 1) % STEPS.length),
      2600,
    );
    return () => clearInterval(id);
  }, [reduceMotion]);

  return (
    <div className="grid grid-cols-3 gap-2">
      {STEPS.map((step, i) => {
        const on = reduceMotion || i === active;
        return (
          <div
            key={step.n}
            className={`rounded-xl border px-3 py-2.5 transition-colors duration-500 ${
              on
                ? 'border-brand/30 bg-brand-tint/60'
                : 'border-line bg-white/50'
            }`}
          >
            <p
              className={`text-[11px] font-bold tracking-wide ${
                on ? 'text-brand' : 'text-muted'
              }`}
            >
              {step.n} · {step.title}
            </p>
            <p className="mt-0.5 text-[11px] leading-snug text-muted">
              {step.desc}
            </p>
            <div className="mt-2 h-0.5 overflow-hidden rounded bg-line/70">
              {on &&
                (reduceMotion ? (
                  <div className="h-full w-full bg-brand/50" />
                ) : (
                  <motion.div
                    key={active}
                    className="h-full bg-brand"
                    initial={{ width: '0%' }}
                    animate={{ width: '100%' }}
                    transition={{ duration: 2.6, ease: 'linear' }}
                  />
                ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function LoginPage() {
  const { user, loading, accessToken, demoMode } = useAuth();
  const navigate = useNavigate();
  const [method, setMethod] = useState<Method>('email');
  const reduceMotion = useReducedMotion();
  const routingRef = useRef(false);
  const [routing, setRouting] = useState(false);

  // Start waking the sleeping Render backend now, while the user
  // is still signing in — by the time the role is read it should
  // be warm. Fire-and-forget, once per page load.
  useEffect(() => {
    wakeBackend();
  }, []);

  // Google returns here with #access_token=… in the URL — a session
  // IS arriving, so show the routing shell at once instead of the
  // sign-in form flashing for a second and then flipping blank.
  const oauthReturn =
    typeof window !== 'undefined' &&
    window.location.hash.includes('access_token');

  // A signed-in user landing here — e.g. returning from Google OAuth,
  // which redirects to /login — goes straight to their own home.
  // Never the citizen dashboard first, whatever their role is.
  useEffect(() => {
    if (loading || !user || routingRef.current) return;
    // Wait for the access token to arrive with the session (real mode);
    // demo sessions have no token by design.
    if (!accessToken && !demoMode) return;
    routingRef.current = true;
    setRouting(true);
    void navigateAfterSignIn(navigate, accessToken, user.id);
  }, [loading, user, accessToken, demoMode, navigate]);

  if (routing || (!loading && user) || (loading && oauthReturn)) {
    // The routing shell — a real screen (logo, spinner, one honest
    // line), not a bare line of grey text on white, which reads as
    // a blank page while the role is being read.
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-5">
        <LogoMark size={52} />
        <p className="mt-5 text-lg font-extrabold tracking-tight text-ink">
          CIVIC<span className="text-brand">TRACE</span>
        </p>
        <span
          aria-hidden
          className="mt-6 h-7 w-7 animate-spin rounded-full border-[3px] border-brand/20 border-t-brand"
        />
        <p className="mt-4 text-sm font-medium text-muted">
          Signing you in…
        </p>
        <p className="mt-1 text-xs text-muted">
          Taking you to your console.
        </p>
      </div>
    );
  }

  // Pointer glow that trails the cursor across the paper column.
  const mx = useMotionValue(-500);
  const my = useMotionValue(-500);
  const gx = useSpring(mx, { stiffness: 60, damping: 20 });
  const gy = useSpring(my, { stiffness: 60, damping: 20 });
  const glow = useMotionTemplate`radial-gradient(480px circle at ${gx}px ${gy}px, rgb(8 126 120 / 0.08), transparent 65%)`;

  return (
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[2fr_2fr]">
      {/* ---- Sign-in panel ---- */}
      <div
        className="relative flex w-full flex-col justify-center overflow-hidden px-5 py-10 sm:px-10 lg:px-14"
        onMouseMove={(e) => {
          if (reduceMotion) return;
          const rect = e.currentTarget.getBoundingClientRect();
          mx.set(e.clientX - rect.left);
          my.set(e.clientY - rect.top);
        }}
      >
        <TopoBackdrop />
        <motion.div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{ background: glow }}
        />

        <motion.div
          className="relative z-10 mx-auto w-full max-w-md lg:max-w-lg"
          variants={columnVariants}
          initial="hidden"
          animate="show"
        >
          <motion.div variants={riseVariants}>
            <BrandMark />
          </motion.div>

          <motion.div variants={riseVariants} className="mt-9">
            <p className="eyebrow flex items-center gap-2.5 text-brand">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden />
              Citizen access
            </p>
            <h1 className="mt-3 text-[2rem] font-extrabold leading-[1.05] tracking-tight text-ink">
              Sign in to{' '}
              <span className="font-display font-bold text-brand">
                CivicTrace
              </span>
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              Report civic problems with photo evidence, track every update
              from the department, and verify the fix yourself.
            </p>
          </motion.div>

          <motion.div variants={riseVariants} className="mt-6">
            <Suspense
              fallback={<MapPlaceholder className="h-44 w-full sm:h-48" />}
            >
              <MiniMapCard />
            </Suspense>
          </motion.div>

          {demoMode && (
            <motion.div
              variants={riseVariants}
              className="mt-5 rounded-lg border border-dashed border-status-amber/60 bg-status-amber/5 px-3.5 py-2.5 text-xs font-medium text-status-amber"
            >
              Demo mode — the Supabase project is not connected yet, so
              sign-in is simulated and every code is shown on screen.
            </motion.div>
          )}

          {/* ---- Auth card ---- */}
          <motion.div
            variants={riseVariants}
            className="ct-trace mt-6 rounded-[20px] border border-line bg-white p-5 shadow-[0_24px_50px_-24px_rgb(23_43_58/0.28)] sm:p-6"
          >
            <GoogleButton />

            <div className="my-5 flex items-center gap-3" aria-hidden>
              <span className="h-px flex-1 bg-line" />
              <span className="text-xs font-medium text-muted">
                or continue with
              </span>
              <span className="h-px flex-1 bg-line" />
            </div>

            {/* Email / phone method toggle */}
            <div
              className="mb-5 grid grid-cols-2 rounded-full border border-line bg-paper p-1"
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
                  className={`relative rounded-full px-3 py-2 text-sm font-medium transition-colors ${
                    method === tab.key
                      ? 'text-white'
                      : 'text-muted hover:text-ink'
                  }`}
                >
                  {method === tab.key && (
                    <motion.span
                      layoutId="method-pill"
                      className="absolute inset-0 rounded-full bg-brand"
                      transition={{
                        type: 'spring',
                        stiffness: 420,
                        damping: 34,
                      }}
                    />
                  )}
                  <span className={`relative z-10 inline-block ${method === tab.key ? 'ct-hop' : ''}`}>{tab.label}</span>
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
          </motion.div>

          <motion.div variants={riseVariants} className="mt-5">
            <StepsTicker />
          </motion.div>

          <motion.div
            variants={riseVariants}
            className="mt-7 border-t border-line pt-5"
          >
            <p className="text-xs leading-relaxed text-muted">
              <span className="font-semibold text-ink">
                Department officers &amp; admins:
              </span>{' '}
              sign in with the email and password issued by your
              administrator — officer accounts are not created publicly.
            </p>
            <p className="mt-3 text-xs text-muted">
              CivicTrace is an independent platform, not a government
              service. Simulated data is always labelled as simulated.
            </p>
          </motion.div>
        </motion.div>
      </div>

      {/* ---- 3D map panel (desktop) ---- */}
      <div className="relative hidden lg:block">
        <Suspense fallback={<MapPlaceholder className="h-full w-full" />}>
          <MapPanel />
        </Suspense>
        <div className="pointer-events-none absolute left-6 top-6 max-w-sm rounded-2xl bg-ink/85 p-5 text-white backdrop-blur-sm">
          <p className="eyebrow text-white/70">The platform</p>
          <p className="mt-2 text-xl font-bold leading-snug">
            Make Islamabad better,{' '}
            <span className="font-display font-bold text-[#5ec4bb]">
              together.
            </span>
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
