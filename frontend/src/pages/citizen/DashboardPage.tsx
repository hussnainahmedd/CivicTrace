import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { motion, type Variants } from 'framer-motion';
import { useAuth } from '../../store/AuthContext';
import { fetchRole, revalidateRole } from '../../features/auth/routeByRole';
import {
  readCachedRole,
  sessionKeyForToken,
} from '../../features/auth/roleCache';
import { listMyComplaints } from '../../services/complaints';
import {
  ACTIVE_STATUSES,
  CATEGORY_LABELS,
  STATUS_META,
  type Complaint,
} from '../../types/complaint';
import Brand from '../../components/common/Brand';
import { ArrowRelay } from '../../components/common/micro';
import LogoMark from '../../components/common/Logo';

/*
  Citizen dashboard — the page a citizen lands on after login
  (the CMC civic pattern from the page map). Everything on it is
  the citizen's REAL data: stats computed from their own complaints
  in Supabase, and the My Complaints list below them. A citizen with
  no reports gets a designed empty state, never invented numbers.
  If migration 002 has not been run yet, the page says the reports
  database is pending instead of faking an empty list.
*/

const riseVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 180, damping: 24 },
  },
};

const staggerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};

function timeGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso));
}

type RoleState = 'pending' | 'citizen' | 'officer' | 'admin' | 'unknown';

/*
  Dashboard shell — what paints while the role is still being
  resolved. It is the dashboard's own chrome (header, greeting
  and stat skeletons, list skeleton) with NO citizen-specific
  content: no greeting, no "My complaints", no numbers. An admin
  or officer waiting on a slow role read sees a loading dashboard,
  never another role's page — and the shell paints the moment the
  route mounts, instead of a bare "Loading your session…" line.
*/
function DashboardShell() {
  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex h-[68px] w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Brand />
          <div
            className="h-8 w-24 animate-pulse rounded-lg bg-line/70"
            aria-hidden
          />
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl px-5 py-9 sm:px-8 lg:py-11">
        <div className="flex items-center gap-2.5 text-sm font-medium text-muted">
          <span
            aria-hidden
            className="h-4 w-4 animate-spin rounded-full border-2 border-brand/20 border-t-brand"
          />
          Loading your session…
        </div>
        <div className="mt-6 space-y-3" aria-hidden>
          <div className="h-4 w-40 animate-pulse rounded bg-line/70" />
          <div className="h-10 w-72 max-w-full animate-pulse rounded-lg bg-line/80" />
          <div className="h-5 w-96 max-w-full animate-pulse rounded bg-line/60" />
        </div>
        <div className="mt-8 grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-white lg:grid-cols-4">
          {[
            'Total reports',
            'In progress',
            'Resolved',
            'Awaiting your verification',
          ].map((label, i) => (
            <div
              key={label}
              className={`px-5 py-5 ${i > 0 ? 'border-l border-line/80' : ''} ${
                i >= 2 ? 'max-lg:border-t max-lg:border-line/80' : ''
              } ${i === 2 ? 'max-lg:border-l-0' : ''}`}
            >
              <div className="h-9 w-12 animate-pulse rounded-md bg-line/70" />
              <p className="mt-1.5 text-xs font-semibold leading-snug text-muted">
                {label}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-6 space-y-3" aria-hidden>
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="flex items-center gap-3.5 rounded-2xl border border-line bg-white px-5 py-4"
            >
              <div className="h-2.5 w-2.5 animate-pulse rounded-full bg-line" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-2/3 animate-pulse rounded bg-line/80" />
                <div className="h-3 w-1/3 animate-pulse rounded bg-line/60" />
              </div>
              <div className="h-6 w-20 animate-pulse rounded-full bg-line/70" />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export default function DashboardPage() {
  const { user, loading, accessToken, signOut } = useAuth();
  const navigate = useNavigate();
  // The role starts unknown and resolves in the background — the
  // page paints its shell immediately and fills in, instead of
  // sitting blank until the backend answers. 'unknown' means the
  // role could not be read (timeout / sleeping backend): the
  // citizen view is the safe fallback, and a background re-check
  // still routes an officer/admin home if the role turns out to
  // be one.
  const [role, setRole] = useState<RoleState>('pending');
  // True only once a network read has returned the role. A role
  // that came from the cache — or an 'unknown' fallback after a
  // failed read — is NOT confirmed, and the re-check below keeps
  // asking until one succeeds. (2026-12-10: the backend went down
  // with a Render hibernate-wake-error and every role read failed;
  // the old code only re-checked an 'unknown' role, so a cached
  // 'citizen' was trusted forever with no retry at all.)
  const [roleConfirmed, setRoleConfirmed] = useState(false);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [dataState, setDataState] = useState<'loading' | 'ready' | 'unavailable'>(
    'loading',
  );

  useEffect(() => {
    // The session is still restoring — there is no user and no
    // token to read a role for yet. (The old code resolved the
    // role immediately when the token was null, which flashed the
    // citizen page to every admin/officer before the role was
    // known at all.)
    if (loading) return;
    if (!user || !accessToken) {
      // Demo mode has no backend profile to read — the demo user
      // is a citizen, so there is nothing to wait for.
      setRole('unknown');
      return;
    }
    // A new token means a new session: whatever was confirmed
    // under the old token is unconfirmed until a fresh read says
    // otherwise, so the re-check below restarts.
    setRoleConfirmed(false);
    // The cache only answers for this exact session (token) — a
    // sign-in or a token refresh misses here and the role is read
    // fresh from the database.
    const cached = readCachedRole(user.id, sessionKeyForToken(accessToken));
    if (cached) {
      // Instant route from the cache — no network wait at all —
      // and the fresh role is revalidated in the background. The
      // cached role is NOT confirmed: if this one-shot re-check
      // cannot reach the server, the interval below keeps asking
      // until it can — a stale cache never settles the role.
      setRole(cached.role as RoleState);
      let cancelled = false;
      void revalidateRole(accessToken, user.id).then((fresh) => {
        if (!cancelled && fresh) {
          setRole(fresh as RoleState);
          setRoleConfirmed(true);
        }
      });
      return () => {
        cancelled = true;
      };
    }
    // No session cache — fetchRole still answers instantly from
    // the persisted per-user role hint when this browser has one
    // (returning admin → straight to /admin, never this citizen
    // view), and only asks the network when there is no hint.
    // A hint/cache answer is unconfirmed: revalidate it, and the
    // interval below keeps asking until a fresh read lands.
    let cancelled = false;
    void fetchRole(accessToken, user.id).then(
      ({ role: fetchedRole, fromCache }) => {
        if (cancelled) return;
        if (fetchedRole && !fromCache) {
          setRole(fetchedRole as RoleState);
          setRoleConfirmed(true);
          return;
        }
        if (fetchedRole) {
          setRole(fetchedRole as RoleState);
          void revalidateRole(accessToken, user.id).then((fresh) => {
            if (!cancelled && fresh) {
              setRole(fresh as RoleState);
              setRoleConfirmed(true);
            }
          });
          return;
        }
        // Role unreadable and no hint — fall back to the citizen
        // view instead of hanging. The re-check interval below
        // keeps asking in the background, so an officer/admin is
        // still routed home as soon as the backend answers.
        setRole('unknown');
      },
    );
    return () => {
      cancelled = true;
    };
  }, [loading, user, accessToken]);

  // While the role is not confirmed by a fresh network read —
  // unreadable ('unknown') OR served from the cache — keep
  // re-checking in the background so an officer/admin is still
  // routed home as soon as the backend answers, instead of
  // sitting on a stale role forever. A confirmed citizen's
  // re-check returns 'citizen' and the interval stops itself.
  useEffect(() => {
    if (loading || !user || !accessToken || roleConfirmed) return;
    const id = window.setInterval(() => {
      void revalidateRole(accessToken, user.id).then((fresh) => {
        if (fresh) {
          setRole(fresh as RoleState);
          setRoleConfirmed(true);
        }
      });
    }, 15000);
    return () => window.clearInterval(id);
  }, [loading, user, accessToken, roleConfirmed]);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    void listMyComplaints(user.id).then((result) => {
      if (cancelled) return;
      setComplaints(result.complaints);
      setDataState(result.unavailable ? 'unavailable' : 'ready');
    });
    return () => {
      cancelled = true;
    };
  }, [user]);

  const stats = useMemo(() => {
    const total = complaints.length;
    const active = complaints.filter((c) =>
      ACTIVE_STATUSES.includes(c.status),
    ).length;
    const resolved = complaints.filter(
      (c) => c.status === 'resolved' || c.status === 'verified',
    ).length;
    const awaiting = complaints.filter((c) => c.status === 'resolved').length;
    return { total, active, resolved, awaiting };
  }, [complaints]);

  // The shell paints while the session or the role is resolving —
  // never a blank page. Officers and admins are sent home by the
  // role, not by waiting on the citizen page first.
  if (loading || role === 'pending') return <DashboardShell />;

  if (!user) return <Navigate to="/login" replace />;

  if (role === 'officer') return <Navigate to="/officer" replace />;

  if (role === 'admin') return <Navigate to="/admin" replace />;

  async function handleSignOut() {
    await signOut();
    navigate('/login', { replace: true });
  }

  const today = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());

  const statBlocks = [
    { label: 'Total reports', value: stats.total },
    { label: 'In progress', value: stats.active },
    { label: 'Resolved', value: stats.resolved },
    { label: 'Awaiting your verification', value: stats.awaiting },
  ];

  return (
    <div className="min-h-screen bg-paper">
      <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur-md">
        <div className="mx-auto flex h-[68px] w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
          <Link to="/" aria-label="CivicTrace home">
            <Brand />
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-muted md:block">
              {user.label}
            </span>
            <span className="rounded-full bg-brand-tint px-2.5 py-1 text-xs font-semibold text-brand-dark">
              {role === 'unknown' ? 'checking…' : role}
            </span>
            <button
              onClick={handleSignOut}
              className="rounded-lg border border-line bg-white px-3 py-1.5 text-sm font-medium text-ink transition-all hover:border-muted/50 active:scale-[0.97]"
            >
              Sign out
            </button>
          </div>
        </div>
      </header>

      <motion.main
        variants={staggerVariants}
        initial="hidden"
        animate="show"
        className="mx-auto w-full max-w-6xl px-5 py-9 sm:px-8 lg:py-11"
      >
        {/* The role could not be confirmed — the server isn't
            answering — so this citizen view is a fallback, not a
            verdict. Say so, and keep retrying in the background. */}
        {role === 'unknown' && (
          <motion.div
            variants={riseVariants}
            className="mb-6 rounded-xl border border-status-amber/40 bg-status-amber/5 px-4 py-3 text-sm leading-relaxed text-status-amber"
            role="status"
          >
            We couldn&apos;t confirm your account type yet — the server
            isn&apos;t answering. Checking again in the background; your
            reports below are still yours.
          </motion.div>
        )}
        {/* Greeting */}
        <motion.div variants={riseVariants}>
          <p className="eyebrow text-brand"><span className="ct-brackets">{today}</span></p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-ink sm:text-[2.75rem]">
            {timeGreeting()}.
          </h1>
          <p className="mt-2 max-w-lg text-base leading-relaxed text-muted">
            Everything you have reported to the city — and everything
            still moving — lives here.
          </p>
        </motion.div>

        {/* Stats — computed from his real complaints */}
        <motion.section
          variants={riseVariants}
          aria-label="Your report statistics"
          className="ct-trace mt-8 grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-white shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)] lg:grid-cols-4"
        >
          {statBlocks.map((stat, i) => (
            <div
              key={stat.label}
              className={`px-5 py-5 ${i > 0 ? 'border-l border-line/80' : ''} ${
                i >= 2 ? 'max-lg:border-t max-lg:border-line/80' : ''
              } ${i === 2 ? 'max-lg:border-l-0' : ''}`}
            >
              {dataState === 'loading' ? (
                <div className="h-9 w-12 animate-pulse rounded-md bg-line/70" />
              ) : (
                <p className="text-[2rem] font-mono font-extrabold leading-none text-ink">
                  {dataState === 'unavailable' ? '—' : stat.value}
                </p>
              )}
              <p className="mt-1.5 text-xs font-semibold leading-snug text-muted">
                {stat.label}
              </p>
            </div>
          ))}
        </motion.section>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.65fr_1fr]">
          {/* My complaints */}
          <motion.section
            variants={riseVariants}
            aria-label="My complaints"
            className="ct-trace overflow-hidden rounded-2xl border border-line bg-white shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)]"
          >
            <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-6">
              <h2 className="text-base font-extrabold tracking-tight text-ink">
                My complaints
              </h2>
              {dataState === 'ready' && (
                <span className="rounded-full bg-brand-tint px-2.5 py-1 text-xs font-bold text-brand-dark">
                  {complaints.length} total
                </span>
              )}
            </div>

            {dataState === 'loading' && (
              <div className="space-y-3 px-5 py-5 sm:px-6" aria-hidden>
                {[0, 1, 2].map((i) => (
                  <div key={i} className="flex items-center gap-3.5">
                    <div className="h-2.5 w-2.5 animate-pulse rounded-full bg-line" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 w-2/3 animate-pulse rounded bg-line/80" />
                      <div className="h-3 w-1/3 animate-pulse rounded bg-line/60" />
                    </div>
                    <div className="h-6 w-20 animate-pulse rounded-full bg-line/70" />
                  </div>
                ))}
              </div>
            )}

            {dataState === 'unavailable' && (
              <div className="px-5 py-10 text-center sm:px-6">
                <p className="mx-auto max-w-sm text-sm leading-relaxed text-muted">
                  Your reports database isn't switched on yet — the
                  complaints table (migration 002) still needs to be
                  created in Supabase. Once it runs, everything you file
                  will appear here.
                </p>
              </div>
            )}

            {dataState === 'ready' && complaints.length === 0 && (
              <div className="px-5 py-12 text-center sm:px-6">
                <div className="mx-auto w-fit opacity-90">
                  <LogoMark size={52} />
                </div>
                <h3 className="mt-4 text-lg font-extrabold tracking-tight text-ink">
                  No reports yet
                </h3>
                <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted">
                  The first pothole, streetlight or garbage pile you
                  report will live here — with its full public timeline.
                </p>
                <Link
                  to="/report"
                  className="mt-5 inline-block rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white shadow-[0_14px_28px_-12px_rgb(8_126_120/0.7)] transition-all hover:bg-brand-dark active:scale-[0.97]"
                >
                  Report your first problem
                </Link>
              </div>
            )}

            {dataState === 'ready' && complaints.length > 0 && (
              <ul className="divide-y divide-line/70">
                {complaints.map((complaint) => {
                  const meta = STATUS_META[complaint.status];
                  return (
                    <li key={complaint.id}>
                      <Link
                        to={`/complaints/${complaint.id}`}
                        className="flex items-center gap-3.5 px-5 py-4 transition-colors hover:bg-paper/70 sm:px-6"
                      >
                        <span
                          className={`h-2.5 w-2.5 shrink-0 rounded-full ${meta.dot}`}
                          aria-hidden
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-bold text-ink">
                            {complaint.title}
                          </p>
                          <p className="mt-0.5 truncate font-mono text-xs text-muted">
                            {CATEGORY_LABELS[complaint.category] ??
                              complaint.category}
                            {' · '}
                            {complaint.department}
                            {complaint.area_label
                              ? ` · ${complaint.area_label}`
                              : ''}
                            {' · '}
                            {formatDate(complaint.created_at)}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wide ${meta.chip}`}
                        >
                          {meta.label}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </motion.section>

          {/* Right rail */}
          <motion.div variants={riseVariants} className="space-y-6">
            <section className="ct-lift-tilt relative overflow-hidden rounded-2xl bg-brand p-6 text-white shadow-[0_22px_44px_-22px_rgb(8_126_120/0.8)]">
              <div className="absolute -bottom-7 -right-5 rotate-[14deg] opacity-[0.16]">
                <LogoMark size={128} />
              </div>
              <div className="relative">
                <h2 className="text-xl font-extrabold tracking-tight">
                  See something broken?
                </h2>
                <p className="mt-1.5 max-w-[26ch] text-sm leading-relaxed text-white/85">
                  A photo, a pin on the map, thirty seconds — the
                  department hears about it and you track it in the open.
                </p>
                <Link
                  to="/report"
                  className="group mt-5 inline-block rounded-xl bg-white px-5 py-3 text-sm font-bold text-brand-dark shadow-lg transition-all hover:bg-brand-tint active:scale-[0.97]"
                >
                  Report a problem
                  <ArrowRelay />
                </Link>
              </div>
            </section>

            <section className="ct-trace ct-lift-tilt rounded-2xl border border-line bg-white p-6 shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)]">
              <div className="flex items-baseline justify-between">
                <h2 className="text-base font-extrabold tracking-tight text-ink">
                  Awaiting your verification
                </h2>
                <span className="font-mono text-2xl font-extrabold text-brand">
                  {dataState === 'ready' ? stats.awaiting : '—'}
                </span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                When a department marks one of your reports resolved, it
                waits here for your verdict — confirm the fix, or reopen
                it if the work isn't real.
              </p>
              {dataState === 'ready' && stats.awaiting > 0 && (
                <ul className="mt-4 space-y-2">
                  {complaints
                    .filter((c) => c.status === 'resolved')
                    .slice(0, 3)
                    .map((c) => (
                      <li key={c.id}>
                        <Link
                          to={`/complaints/${c.id}`}
                          className="flex items-center justify-between gap-3 rounded-xl bg-brand-tint px-3.5 py-2.5 text-sm font-semibold text-brand-dark transition-colors hover:bg-brand-tint/70"
                        >
                          <span className="min-w-0 truncate">{c.title}</span>
                          <span aria-hidden>Verify →</span>
                        </Link>
                      </li>
                    ))}
                </ul>
              )}
            </section>

            <Link
              to="/map"
              className="group ct-trace ct-lift-tilt flex items-center justify-between rounded-2xl border border-line bg-white px-6 py-5 shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)] hover:border-brand/40"
            >
              <div>
                <p className="text-sm font-extrabold text-ink">
                  The live map
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  Every report as a pin — location and status only
                </p>
              </div>
              <ArrowRelay className="ct-arrow-flush text-brand" />
            </Link>
          </motion.div>
        </div>

        <motion.p
          variants={riseVariants}
          className="mt-8 text-center text-xs text-muted"
        >
          CivicTrace — your real reports and their timelines live here,
          nobody else's.
        </motion.p>
      </motion.main>
    </div>
  );
}
