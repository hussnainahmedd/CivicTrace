import { useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { motion, type Variants } from 'framer-motion';
import { useAuth } from '../../store/AuthContext';
import { fetchOfficerQueue } from '../../services/api';
import PageLoading from '../../components/common/PageLoading';
import {
  CATEGORY_LABELS,
  STATUS_META,
  type Complaint,
  type ComplaintStatus,
} from '../../types/complaint';
import Brand from '../../components/common/Brand';
import LogoMark from '../../components/common/Logo';

/*
  Department queue — the officer's work list (Day 1 of the daily
  build, 2026-11-16). Every complaint routed to the officer's own
  department, served by the NestJS backend (GET /api/officer/queue):
  the backend proves the officer role and migration 004's RLS
  policies scope the rows to the department in the database itself.
  A citizen who wanders here gets an honest "officers only" state —
  the API answers 403 and the page says so, it never fakes a queue.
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

type Bucket = 'all' | 'needs_action' | 'in_progress' | 'resolved' | 'closed';

const BUCKETS: { key: Bucket; label: string; statuses: ComplaintStatus[] | null }[] = [
  { key: 'all', label: 'All', statuses: null },
  {
    key: 'needs_action',
    label: 'Needs action',
    statuses: ['submitted', 'ai_analysed', 'reviewed', 'reopened', 'under_review'],
  },
  { key: 'in_progress', label: 'In progress', statuses: ['assigned', 'in_progress'] },
  { key: 'resolved', label: 'Resolved', statuses: ['resolved', 'verified'] },
  { key: 'closed', label: 'Closed', statuses: ['rejected', 'duplicate'] },
];

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso));
}

type PageState =
  | 'loading'
  | 'ready'
  | 'forbidden'
  | 'no_department'
  | 'unavailable';

export default function QueuePage() {
  const { user, loading, accessToken, signOut } = useAuth();
  const navigate = useNavigate();
  const [state, setState] = useState<PageState>('loading');
  const [department, setDepartment] = useState<string | null>(null);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [bucket, setBucket] = useState<Bucket>('all');
  // Re-fetch trigger for the "Try again" button on the unavailable
  // state — the queue call is bounded (see fetchWithTimeout), so a
  // sleeping backend lands here within seconds instead of holding
  // the skeleton rows for half a minute.
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    if (!accessToken) return;
    let cancelled = false;
    void fetchOfficerQueue(accessToken).then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        setState(result.reason === 'forbidden' ? 'forbidden' : 'unavailable');
        return;
      }
      setDepartment(result.data.department);
      setComplaints(result.data.complaints);
      setState(result.data.department ? 'ready' : 'no_department');
    });
    return () => {
      cancelled = true;
    };
  }, [accessToken, retryTick]);

  const counts = useMemo(() => {
    const by = (statuses: ComplaintStatus[] | null) =>
      statuses === null
        ? complaints.length
        : complaints.filter((c) => statuses.includes(c.status)).length;
    return Object.fromEntries(BUCKETS.map((b) => [b.key, by(b.statuses)])) as Record<
      Bucket,
      number
    >;
  }, [complaints]);

  const visible = useMemo(() => {
    const active = BUCKETS.find((b) => b.key === bucket);
    if (!active || active.statuses === null) return complaints;
    return complaints.filter((c) => active.statuses!.includes(c.status));
  }, [complaints, bucket]);

  // The session is still restoring — the branded loading shell
  // paints at once instead of a bare line on a white page.
  if (loading) return <PageLoading />;

  if (!user) return <Navigate to="/login" replace />;

  async function handleSignOut() {
    await signOut();
    navigate('/login', { replace: true });
  }

  const today = new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());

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
            <span className="rounded-full bg-navy/10 px-2.5 py-1 text-xs font-semibold text-navy">
              officer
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
        <motion.div variants={riseVariants}>
          <p className="eyebrow text-brand">{today} · Department queue</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight text-ink sm:text-[2.75rem]">
            {department ?? 'Your department'}
          </h1>
          <p className="mt-2 max-w-lg text-base leading-relaxed text-muted">
            Every complaint citizens routed to your department — newest
            first. Open one to review it and move it along the public
            timeline. Only your department's reports exist here; the
            database itself enforces that.
          </p>
        </motion.div>

        {state === 'loading' && (
          <div className="mt-8 space-y-3" aria-hidden>
            {[0, 1, 2].map((i) => (
              <div
                key={i}
                className="h-20 animate-pulse rounded-2xl border border-line bg-white"
              />
            ))}
          </div>
        )}

        {state === 'forbidden' && (
          <motion.div
            variants={riseVariants}
            className="mt-10 rounded-2xl border border-line bg-white px-6 py-12 text-center shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)]"
          >
            <div className="mx-auto w-fit opacity-90">
              <LogoMark size={52} />
            </div>
            <h2 className="mt-4 text-xl font-extrabold tracking-tight text-ink">
              This queue is for department officers
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
              Your account doesn't carry the officer role, so the
              department API refused the request — exactly as it
              should. Citizens track their own reports on the
              dashboard.
            </p>
            <Link
              to="/dashboard"
              className="mt-6 inline-block rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white transition-all hover:bg-navy active:scale-[0.97]"
            >
              Go to your dashboard
            </Link>
          </motion.div>
        )}

        {state === 'no_department' && (
          <motion.div
            variants={riseVariants}
            className="mt-10 rounded-2xl border border-line bg-white px-6 py-12 text-center shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)]"
          >
            <h2 className="text-xl font-extrabold tracking-tight text-ink">
              No department assigned yet
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
              Your account has the officer role, but no department is
              written on your profile yet — so there is no queue to
              show. Departments are assigned by the admin (the user
              management build); until then this page stays empty, on
              purpose.
            </p>
          </motion.div>
        )}

        {state === 'unavailable' && (
          <motion.div
            variants={riseVariants}
            className="mt-10 rounded-2xl border border-line bg-white px-6 py-12 text-center shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)]"
          >
            <h2 className="text-xl font-extrabold tracking-tight text-ink">
              The queue didn't answer
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
              The backend may still be waking up (the free tier sleeps
              when idle) or migration 004 hasn't run yet. Give it a
              moment and try again.
            </p>
            <button
              type="button"
              onClick={() => {
                setState('loading');
                setRetryTick((t) => t + 1);
              }}
              className="mt-6 inline-block rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white transition-all hover:bg-navy active:scale-[0.97]"
            >
              Try again
            </button>
          </motion.div>
        )}

        {state === 'ready' && (
          <>
            <motion.section
              variants={riseVariants}
              aria-label="Queue summary"
              className="mt-8 grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-white shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)] lg:grid-cols-4"
            >
              {BUCKETS.filter((b) => b.key !== 'closed').map((b, i) => (
                <div
                  key={b.key}
                  className={`px-5 py-5 ${i > 0 ? 'border-l border-line/80' : ''} ${
                    i >= 2 ? 'max-lg:border-t max-lg:border-line/80' : ''
                  } ${i === 2 ? 'max-lg:border-l-0' : ''}`}
                >
                  <p className="text-[2rem] font-extrabold leading-none text-ink">
                    {counts[b.key]}
                  </p>
                  <p className="mt-1.5 text-xs font-semibold leading-snug text-muted">
                    {b.key === 'all' ? 'Total in department' : b.label}
                  </p>
                </div>
              ))}
            </motion.section>

            <motion.div
              variants={riseVariants}
              className="mt-6 flex flex-wrap gap-2"
              role="tablist"
              aria-label="Filter the queue"
            >
              {BUCKETS.map((b) => (
                <button
                  key={b.key}
                  role="tab"
                  aria-selected={bucket === b.key}
                  onClick={() => setBucket(b.key)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-all active:scale-[0.97] ${
                    bucket === b.key
                      ? 'bg-ink text-white'
                      : 'border border-line bg-white text-muted hover:border-muted/50 hover:text-ink'
                  }`}
                >
                  {b.label} · {counts[b.key]}
                </button>
              ))}
            </motion.div>

            <motion.section
              variants={riseVariants}
              aria-label="Department complaints"
              className="mt-4 overflow-hidden rounded-2xl border border-line bg-white shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)]"
            >
              {visible.length === 0 ? (
                <div className="px-5 py-12 text-center sm:px-6">
                  <div className="mx-auto w-fit opacity-90">
                    <LogoMark size={52} />
                  </div>
                  <h3 className="mt-4 text-lg font-extrabold tracking-tight text-ink">
                    {complaints.length === 0
                      ? 'Nothing routed here yet'
                      : 'Nothing in this bucket'}
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted">
                    {complaints.length === 0
                      ? `When a citizen files a report that routes to ${department}, it lands in this queue.`
                      : 'Try another bucket — the work is filed under a different stage.'}
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-line/70">
                  {visible.map((complaint) => {
                    const meta = STATUS_META[complaint.status];
                    return (
                      <li key={complaint.id}>
                        <Link
                          to={`/officer/complaints/${complaint.id}`}
                          className="flex items-center gap-3.5 px-5 py-4 transition-colors hover:bg-paper/80 sm:px-6"
                          aria-label={`Open complaint: ${complaint.title}`}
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
                              {complaint.area_label
                                ? ` · ${complaint.area_label}`
                                : ''}
                              {' · Filed '}
                              {formatDate(complaint.created_at)}
                            </p>
                          </div>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wide ${meta.chip}`}
                          >
                            {meta.label}
                          </span>
                          <span aria-hidden className="shrink-0 text-lg leading-none text-muted">
                            ›
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </motion.section>
          </>
        )}

        <motion.p
          variants={riseVariants}
          className="mt-8 text-center text-xs text-muted"
        >
          CivicTrace · Demonstration platform — the departments are
          proposed; the complaints in this queue are real reports.
        </motion.p>
      </motion.main>
    </div>
  );
}
