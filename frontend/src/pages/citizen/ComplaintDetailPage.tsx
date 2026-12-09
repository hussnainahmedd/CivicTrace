import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { motion, type Variants } from 'framer-motion';
import { useAuth } from '../../store/AuthContext';
import { getComplaint, getComplaintPhotoUrl } from '../../services/complaints';
import { verifyComplaint } from '../../services/api';
import {
  CATEGORY_LABELS,
  LIFECYCLE_STEPS,
  STATUS_META,
  type Complaint,
  type ComplaintStatus,
} from '../../types/complaint';
import AiSuggestionCard from '../../components/complaints/AiSuggestionCard';
import Brand from '../../components/common/Brand';
import LogoMark from '../../components/common/Logo';
import PageLoading from '../../components/common/PageLoading';

/*
  Complaint tracking — one complaint's public timeline
  (built 2026-11-16, the landing page after a report is filed).
  Shows the real row from public.complaints: its status on the
  lifecycle (Submitted → AI Analysed → Reviewed → Assigned →
  In Progress → Resolved → Verified), the photo, the pin and the
  department that owns it. RLS means a citizen only ever sees
  their own complaints here — anyone else's id reads as
  "not found", honestly. Statuses off the main path (rejected,
  duplicate, reopened, under review) are shown as what they are,
  never dressed up as progress.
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

function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(iso));
}

/** Where a status sits on the main lifecycle, for the timeline. */
function lifecycleIndex(status: ComplaintStatus): number {
  const index = LIFECYCLE_STEPS.indexOf(status);
  if (index >= 0) return index;
  if (status === 'under_review') return LIFECYCLE_STEPS.indexOf('reviewed');
  if (status === 'reopened') return LIFECYCLE_STEPS.indexOf('in_progress');
  return 0; // rejected / duplicate — the journey stopped at the start
}

const OFF_PATH_NOTES: Partial<Record<ComplaintStatus, string>> = {
  rejected:
    'This report was rejected by the reviewing officer. If the problem is still there, you can file a fresh report with more detail.',
  duplicate:
    'This report was marked as a duplicate of another complaint — the original keeps the timeline, so the problem is still being tracked.',
  reopened:
    'You reopened this report after a resolution — it is back in the department’s queue.',
  under_review:
    'An officer is reviewing this report before it is assigned.',
};

export default function ComplaintDetailPage() {
  const { user, accessToken, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [state, setState] = useState<'loading' | 'ready' | 'missing' | 'unavailable'>(
    'loading',
  );
  const [complaint, setComplaint] = useState<Complaint | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [verifyBusy, setVerifyBusy] = useState<'confirm' | 'dispute' | null>(
    null,
  );
  const [confirmDispute, setConfirmDispute] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifyNotice, setVerifyNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!user || !id) return;
    let cancelled = false;
    void getComplaint(id).then(async (result) => {
      if (cancelled) return;
      if (result.unavailable) {
        setState('unavailable');
        return;
      }
      if (!result.complaint) {
        setState('missing');
        return;
      }
      setComplaint(result.complaint);
      setState('ready');
      if (result.complaint.photo_url) {
        const url = await getComplaintPhotoUrl(result.complaint.photo_url);
        if (!cancelled) setPhotoUrl(url);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [user, id]);

  // The session is still restoring — the branded loading shell
  // paints at once instead of a bare line on a white page.
  if (loading) return <PageLoading />;

  if (!user) return <Navigate to="/login" replace />;

  async function handleSignOut() {
    await signOut();
    navigate('/login', { replace: true });
  }

  async function handleVerify(action: 'confirm' | 'dispute') {
    if (!complaint || !accessToken || verifyBusy) return;
    setVerifyBusy(action);
    setVerifyError(null);
    const result = await verifyComplaint(accessToken, complaint.id, action);
    setVerifyBusy(null);
    if (result.ok) {
      setComplaint({ ...complaint, status: result.data.status });
      setConfirmDispute(false);
      setVerifyNotice(
        action === 'confirm'
          ? 'Verified — thank you. This report is now closed with your confirmation on record.'
          : 'Reopened — the department can see this report again, with your dispute on the timeline.',
      );
      return;
    }
    if (result.reason === 'conflict') {
      const fresh = await getComplaint(complaint.id);
      if (fresh.complaint) setComplaint(fresh.complaint);
      setVerifyError(
        result.message ??
          'This complaint changed while you were deciding — its current state is shown now.',
      );
      return;
    }
    setVerifyError(
      result.message ??
        'Your verdict could not be saved — please try again in a moment.',
    );
  }

  const meta = complaint ? STATUS_META[complaint.status] : null;
  const currentStep = complaint ? lifecycleIndex(complaint.status) : 0;
  const offPathNote = complaint ? OFF_PATH_NOTES[complaint.status] : undefined;
  const stopped =
    complaint?.status === 'rejected' || complaint?.status === 'duplicate';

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
        className="mx-auto w-full max-w-3xl px-5 py-9 sm:px-8 lg:py-11"
      >
        <motion.div variants={riseVariants}>
          <Link
            to="/dashboard"
            className="text-sm font-semibold text-brand transition-colors hover:text-brand-dark"
          >
            ← Your dashboard
          </Link>
        </motion.div>

        {state === 'loading' && (
          <div className="mt-8 space-y-4" aria-hidden>
            <div className="h-9 w-2/3 animate-pulse rounded-lg bg-line/80" />
            <div className="h-5 w-1/3 animate-pulse rounded-lg bg-line/60" />
            <div className="h-64 animate-pulse rounded-2xl bg-line/50" />
          </div>
        )}

        {state === 'unavailable' && (
          <motion.div variants={riseVariants} className="mt-10 text-center">
            <h1 className="text-2xl font-extrabold tracking-tight text-ink">
              This complaint can't be read right now
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
              The reports database didn't answer. Your complaint itself
              is safe — try again in a moment.
            </p>
          </motion.div>
        )}

        {state === 'missing' && (
          <motion.div variants={riseVariants} className="mt-10 text-center">
            <div className="mx-auto w-fit opacity-90">
              <LogoMark size={52} />
            </div>
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-ink">
              We couldn't find this complaint
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
              It may have been removed, or it belongs to another
              citizen — you can only open your own reports.
            </p>
            <Link
              to="/dashboard"
              className="mt-6 inline-block rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white transition-all hover:bg-navy active:scale-[0.97]"
            >
              Back to your dashboard
            </Link>
          </motion.div>
        )}

        {state === 'ready' && complaint && meta && (
          <>
            <motion.div variants={riseVariants} className="mt-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h1 className="min-w-0 flex-1 text-balance text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                  {complaint.title}
                </h1>
                <span
                  className={`shrink-0 rounded-full px-3 py-1.5 font-mono text-xs font-bold uppercase tracking-wide ${meta.chip}`}
                >
                  {meta.label}
                </span>
              </div>
              <p className="mt-2 font-mono text-sm text-muted">
                {CATEGORY_LABELS[complaint.category] ?? complaint.category}
                {' · '}
                {complaint.department}
                {complaint.area_label ? ` · ${complaint.area_label}` : ''}
                {' · Filed '}
                {formatDateTime(complaint.created_at)}
              </p>
            </motion.div>

            {offPathNote && (
              <motion.p
                variants={riseVariants}
                className={`mt-5 rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  stopped
                    ? 'bg-[#f7e3e2] text-status-red'
                    : 'bg-[#fbf3df] text-status-amber'
                }`}
              >
                {offPathNote}
              </motion.p>
            )}

            {verifyNotice && (
              <motion.p
                variants={riseVariants}
                role="status"
                className="mt-5 rounded-2xl bg-brand-tint px-4 py-3 text-sm font-medium leading-relaxed text-brand-dark"
              >
                {verifyNotice}
              </motion.p>
            )}

            {complaint.status === 'resolved' && (
              <motion.section
                variants={riseVariants}
                aria-label="Verify the fix"
                className="mt-5 rounded-2xl border border-brand/30 bg-brand-tint/60 p-5 sm:p-6"
              >
                <h2 className="text-base font-extrabold tracking-tight text-ink">
                  The department marked this resolved
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  Your verdict closes the loop. Confirm the fix is
                  real, or send the report back if the work isn't
                  done — either way, it goes on the public timeline.
                </p>
                {verifyError && (
                  <p role="alert" className="mt-3 text-sm font-medium text-status-red">
                    {verifyError}
                  </p>
                )}
                {confirmDispute ? (
                  <div className="mt-4 rounded-xl border border-line bg-white p-4">
                    <p className="text-sm leading-relaxed text-ink">
                      Send this back to {complaint.department}? The
                      report reopens in their queue, and your dispute
                      is recorded on the timeline.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        disabled={verifyBusy !== null}
                        onClick={() => void handleVerify('dispute')}
                        className="rounded-xl bg-status-red px-4 py-2.5 text-sm font-bold text-white transition-all hover:brightness-110 active:scale-[0.97] disabled:opacity-50"
                      >
                        {verifyBusy === 'dispute'
                          ? 'Reopening…'
                          : 'Yes, still not fixed'}
                      </button>
                      <button
                        type="button"
                        disabled={verifyBusy !== null}
                        onClick={() => setConfirmDispute(false)}
                        className="rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink transition-all hover:border-muted/50 active:scale-[0.97] disabled:opacity-50"
                      >
                        Go back
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      disabled={verifyBusy !== null}
                      onClick={() => void handleVerify('confirm')}
                      className="rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white shadow-[0_12px_24px_-10px_rgb(8_126_120/0.7)] transition-all hover:bg-brand-dark active:scale-[0.97] disabled:opacity-50"
                    >
                      {verifyBusy === 'confirm'
                        ? 'Confirming…'
                        : '✓ Confirm resolved'}
                    </button>
                    <button
                      type="button"
                      disabled={verifyBusy !== null}
                      onClick={() => setConfirmDispute(true)}
                      className="rounded-xl border border-status-red/40 bg-white px-5 py-3 text-sm font-bold text-status-red transition-all hover:bg-[#f7e3e2] active:scale-[0.97] disabled:opacity-50"
                    >
                      Still not fixed
                    </button>
                  </div>
                )}
              </motion.section>
            )}

            {complaint.status === 'verified' && !verifyNotice && (
              <motion.p
                variants={riseVariants}
                className="mt-5 rounded-2xl bg-brand-tint px-4 py-3 text-sm leading-relaxed text-brand-dark"
              >
                Verified by you — this report is closed, with the
                full timeline preserved below.
              </motion.p>
            )}

            {/* AI suggestion card (Day 2): analyses the photo once
                while the complaint is Submitted, then shows the
                stored result — or says honestly why there is none.
                Keyed by complaint id so each report gets a fresh
                one-run analysis. */}
            <motion.div variants={riseVariants} className="mt-6">
              <AiSuggestionCard
                key={complaint.id}
                complaint={complaint}
                accessToken={accessToken}
                onComplaintUpdated={setComplaint}
              />
            </motion.div>

            <div className="mt-6 grid items-start gap-6 md:grid-cols-[1fr_1.2fr]">
              {/* Timeline */}
              <motion.section
                variants={riseVariants}
                aria-label="Tracking timeline"
                className="rounded-2xl border border-line bg-white p-5 shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)] sm:p-6"
              >
                <h2 className="text-base font-extrabold tracking-tight text-ink">
                  Tracking timeline
                </h2>
                <ol className="mt-5">
                  {LIFECYCLE_STEPS.map((step, index) => {
                    const done = index < currentStep;
                    const current = index === currentStep;
                    const stepMeta = STATUS_META[step];
                    return (
                      <li key={step} className="relative flex gap-3.5 pb-6 last:pb-0">
                        {index < LIFECYCLE_STEPS.length - 1 && (
                          <span
                            aria-hidden
                            className={`absolute left-[7px] top-5 h-[calc(100%-16px)] w-0.5 ${
                              done ? 'bg-brand' : 'bg-line'
                            }`}
                          />
                        )}
                        <span
                          aria-hidden
                          className={`relative z-10 mt-1 h-4 w-4 shrink-0 rounded-full border-2 ${
                            done
                              ? 'border-brand bg-brand'
                              : current
                                ? 'border-brand bg-white ring-4 ring-brand/20'
                                : 'border-line bg-white'
                          }`}
                        />
                        <div>
                          <p
                            className={`text-sm font-bold ${
                              done || current ? 'text-ink' : 'text-muted'
                            }`}
                          >
                            {stepMeta.label}
                            {current && !stopped && (
                              <span className="ml-2 rounded-full bg-brand-tint px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-dark">
                                Now
                              </span>
                            )}
                          </p>
                          {step === 'submitted' && (
                            <p className="mt-0.5 text-xs text-muted">
                              {formatDateTime(complaint.created_at)}
                            </p>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
                <p className="mt-2 text-xs leading-relaxed text-muted">
                  Last updated {formatDateTime(complaint.updated_at)}.
                  Steps light up as the department works — nothing here
                  is decorative.
                </p>
              </motion.section>

              {/* Details */}
              <motion.section
                variants={riseVariants}
                aria-label="Report details"
                className="rounded-2xl border border-line bg-white p-5 shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)] sm:p-6"
              >
                <h2 className="text-base font-extrabold tracking-tight text-ink">
                  The report
                </h2>

                {photoUrl ? (
                  <img
                    src={photoUrl}
                    alt="Photo attached to this report"
                    className="mt-4 h-52 w-full rounded-xl object-cover"
                  />
                ) : complaint.photo_url ? (
                  <p className="mt-4 rounded-xl bg-paper px-4 py-3 text-sm text-muted">
                    A photo is attached, but it can't be loaded right
                    now — photo storage may still be switching on.
                  </p>
                ) : null}

                {complaint.description ? (
                  <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-ink">
                    {complaint.description}
                  </p>
                ) : (
                  <p className="mt-4 text-sm italic text-muted">
                    No description was added.
                  </p>
                )}

                <dl className="mt-5 space-y-2.5 border-t border-line/80 pt-4 text-sm">
                  <div className="flex gap-3">
                    <dt className="w-24 shrink-0 font-semibold text-muted">
                      Department
                    </dt>
                    <dd className="font-medium text-ink">
                      {complaint.department}
                    </dd>
                  </div>
                  <div className="flex gap-3">
                    <dt className="w-24 shrink-0 font-semibold text-muted">
                      Area
                    </dt>
                    <dd className="font-medium text-ink">
                      {complaint.area_label ?? '—'}
                    </dd>
                  </div>
                  <div className="flex gap-3">
                    <dt className="w-24 shrink-0 font-semibold text-muted">
                      Location
                    </dt>
                    <dd className="font-medium text-ink">
                      {complaint.latitude != null &&
                      complaint.longitude != null ? (
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${complaint.latitude}&mlon=${complaint.longitude}#map=17/${complaint.latitude}/${complaint.longitude}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-brand underline decoration-brand/40 underline-offset-2 transition-colors hover:text-brand-dark"
                        >
                          {complaint.latitude.toFixed(5)},{' '}
                          {complaint.longitude.toFixed(5)} · Open in maps ↗
                        </a>
                      ) : (
                        '—'
                      )}
                    </dd>
                  </div>
                </dl>
              </motion.section>
            </div>

            <motion.p
              variants={riseVariants}
              className="mt-8 text-center text-xs text-muted"
            >
              CivicTrace · Demonstration platform — this timeline is
              your real report; the departments are proposed.
            </motion.p>
          </>
        )}
      </motion.main>
    </div>
  );
}
