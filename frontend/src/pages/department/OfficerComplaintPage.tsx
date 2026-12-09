import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { motion, type Variants } from 'framer-motion';
import { useAuth } from '../../store/AuthContext';
import {
  fetchOfficerComplaint,
  updateOfficerComplaintStatus,
  type OfficerComplaintDetailData,
} from '../../services/api';
import {
  CATEGORY_LABELS,
  STATUS_META,
  type ComplaintStatus,
} from '../../types/complaint';
import Brand from '../../components/common/Brand';
import LogoMark from '../../components/common/Logo';
import PageLoading from '../../components/common/PageLoading';

/*
  Officer complaint view — Day 3 of the daily build. One complaint
  from the officer's own department: the report itself, the stored
  AI analysis, the recorded status history, and the action panel.
  The panel only offers legal next moves, and the backend checks
  the move again before saving — an illegal jump comes back as a
  409, never as a quietly wrong timeline. Migration 004's trigger
  writes the history row, so what the citizen sees and what the
  audit trail says can never disagree.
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

const ACTION_META: Partial<
  Record<
    ComplaintStatus,
    { label: string; description: string; tone: 'forward' | 'danger' }
  >
> = {
  reviewed: {
    label: 'Mark Reviewed',
    description: 'You have checked the report and it belongs in this department.',
    tone: 'forward',
  },
  assigned: {
    label: 'Mark Assigned',
    description: 'The work is assigned and ready to start.',
    tone: 'forward',
  },
  in_progress: {
    label: 'Start work',
    description: 'The department is actively working on this problem.',
    tone: 'forward',
  },
  resolved: {
    label: 'Mark Resolved',
    description: 'The department says the problem is fixed. The citizen verifies next.',
    tone: 'forward',
  },
  rejected: {
    label: 'Reject report',
    description: 'Close this report as not actionable.',
    tone: 'danger',
  },
  duplicate: {
    label: 'Mark Duplicate',
    description: 'Close this report because another complaint already tracks it.',
    tone: 'danger',
  },
};

const CLOSED_NOTES: Partial<Record<ComplaintStatus, string>> = {
  resolved:
    'This report is Resolved and waiting for the citizen to verify the fix. No officer action is available until the citizen verifies or reopens it.',
  verified:
    'The citizen verified this fix. The report is closed — its full timeline stays on record.',
  rejected:
    'This report was rejected and is closed for officer actions. The citizen can file a fresh report if the problem is still there.',
  duplicate:
    'This report was marked as a duplicate and is closed for officer actions. The original complaint keeps the timeline.',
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

function pct(confidence: number): string {
  return `${Math.round(confidence * 100)}%`;
}

type PageState = 'loading' | 'ready' | 'forbidden' | 'not_found' | 'unavailable';

export default function OfficerComplaintPage() {
  const { user, loading, accessToken, signOut } = useAuth();
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const [state, setState] = useState<PageState>('loading');
  const [detail, setDetail] = useState<OfficerComplaintDetailData | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState<ComplaintStatus | null>(
    null,
  );
  const [confirmStatus, setConfirmStatus] = useState<ComplaintStatus | null>(
    null,
  );
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!accessToken || !id) return;
    let cancelled = false;
    setState('loading');
    void fetchOfficerComplaint(accessToken, id).then((result) => {
      if (cancelled) return;
      if (!result.ok) {
        setState(
          result.reason === 'forbidden'
            ? 'forbidden'
            : result.reason === 'not_found'
              ? 'not_found'
              : 'unavailable',
        );
        return;
      }
      setDetail(result.data);
      setState('ready');
    });
    return () => {
      cancelled = true;
    };
  }, [accessToken, id]);

  // The session is still restoring — the branded loading shell
  // paints at once instead of a bare line on a white page.
  if (loading) return <PageLoading />;

  if (!user) return <Navigate to="/login" replace />;

  async function handleSignOut() {
    await signOut();
    navigate('/login', { replace: true });
  }

  async function refreshDetail() {
    if (!accessToken || !id) return;
    const result = await fetchOfficerComplaint(accessToken, id);
    if (result.ok) {
      setDetail(result.data);
      setState('ready');
    }
  }

  async function handleStatus(nextStatus: ComplaintStatus) {
    if (!accessToken || !id || updatingStatus) return;
    setUpdatingStatus(nextStatus);
    setActionError(null);
    setActionNotice(null);

    const result = await updateOfficerComplaintStatus(
      accessToken,
      id,
      nextStatus,
    );
    setUpdatingStatus(null);

    if (result.ok) {
      setDetail(result.data);
      setConfirmStatus(null);
      setActionNotice(
        `Moved to ${STATUS_META[nextStatus].label}. The citizen's timeline now shows this step.`,
      );
      return;
    }
    if (result.reason === 'forbidden') {
      setState('forbidden');
      return;
    }
    if (result.reason === 'not_found') {
      setState('not_found');
      return;
    }
    if (result.reason === 'conflict') {
      setActionError(
        result.message ??
          'That move is not allowed from the current status. The page has been refreshed with the latest status.',
      );
      void refreshDetail();
      return;
    }
    setActionError(
      result.message ??
        'The status could not be saved. The backend may still be waking up — try again in a moment.',
    );
  }

  const complaint = detail?.complaint ?? null;
  const meta = complaint ? STATUS_META[complaint.status] : null;
  const analysis = complaint?.ai_analysis ?? null;
  const suggestion = analysis?.suggestion ?? null;
  const suggestionDiffers =
    suggestion !== null && complaint !== null && suggestion.category !== complaint.category;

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
          <Link
            to="/officer"
            className="text-sm font-semibold text-brand transition-colors hover:text-brand-dark"
          >
            ← Department queue
          </Link>
        </motion.div>

        {state === 'loading' && (
          <div className="mt-8 space-y-4" aria-hidden>
            <div className="h-9 w-2/3 animate-pulse rounded-lg bg-line/80" />
            <div className="h-5 w-1/3 animate-pulse rounded-lg bg-line/60" />
            <div className="h-72 animate-pulse rounded-2xl bg-line/50" />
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
            <h1 className="mt-4 text-xl font-extrabold tracking-tight text-ink">
              This complaint view is for department officers
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
              Your account doesn't carry the officer role, so the
              department API refused the request — exactly as it should.
            </p>
            <Link
              to="/dashboard"
              className="mt-6 inline-block rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white transition-all hover:bg-navy active:scale-[0.97]"
            >
              Go to your dashboard
            </Link>
          </motion.div>
        )}

        {state === 'not_found' && (
          <motion.div
            variants={riseVariants}
            className="mt-10 rounded-2xl border border-line bg-white px-6 py-12 text-center shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)]"
          >
            <div className="mx-auto w-fit opacity-90">
              <LogoMark size={52} />
            </div>
            <h1 className="mt-4 text-xl font-extrabold tracking-tight text-ink">
              Not in your department queue
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
              This complaint either doesn't exist or belongs to another
              department. Officers only ever open their own department's
              reports.
            </p>
            <Link
              to="/officer"
              className="mt-6 inline-block rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white transition-all hover:bg-navy active:scale-[0.97]"
            >
              Back to the queue
            </Link>
          </motion.div>
        )}

        {state === 'unavailable' && (
          <motion.div
            variants={riseVariants}
            className="mt-10 rounded-2xl border border-line bg-white px-6 py-12 text-center shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)]"
          >
            <h1 className="text-xl font-extrabold tracking-tight text-ink">
              This complaint didn't answer
            </h1>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
              The backend may still be waking up (the free tier sleeps
              when idle). Give it a moment and refresh.
            </p>
          </motion.div>
        )}

        {state === 'ready' && detail && complaint && meta && (
          <>
            <motion.div variants={riseVariants} className="mt-5">
              <p className="eyebrow text-brand">{detail.department} · Officer view</p>
              <div className="mt-2 flex flex-wrap items-start justify-between gap-3">
                <h1 className="min-w-0 flex-1 text-balance text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
                  {complaint.title}
                </h1>
                <span
                  className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${meta.chip}`}
                >
                  {meta.label}
                </span>
              </div>
              <p className="mt-2 text-sm text-muted">
                {CATEGORY_LABELS[complaint.category] ?? complaint.category}
                {' · '}
                {complaint.department}
                {complaint.area_label ? ` · ${complaint.area_label}` : ''}
                {' · Filed '}
                {formatDateTime(complaint.created_at)}
              </p>
            </motion.div>

            <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.35fr_1fr]">
              <div className="space-y-6">
                <motion.section
                  variants={riseVariants}
                  aria-label="Report details"
                  className="rounded-2xl border border-line bg-white p-5 shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)] sm:p-6"
                >
                  <h2 className="text-base font-extrabold tracking-tight text-ink">
                    The report
                  </h2>

                  {detail.photoUrl ? (
                    <img
                      src={detail.photoUrl}
                      alt="Photo attached to this report"
                      className="mt-4 h-64 w-full rounded-xl object-cover"
                    />
                  ) : detail.photoAccess === 'unavailable' ? (
                    <p className="mt-4 rounded-xl bg-paper px-4 py-3 text-sm leading-relaxed text-muted">
                      A photo is attached, but officer photo previews
                      aren't switched on yet — photo storage is still
                      owner-folder only, so this page cannot show it.
                      The written report and location below are complete.
                    </p>
                  ) : (
                    <p className="mt-4 rounded-xl bg-paper px-4 py-3 text-sm text-muted">
                      No photo was attached to this report.
                    </p>
                  )}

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
                        Category
                      </dt>
                      <dd className="font-medium text-ink">
                        {CATEGORY_LABELS[complaint.category] ??
                          complaint.category}
                      </dd>
                    </div>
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
                    <div className="flex gap-3">
                      <dt className="w-24 shrink-0 font-semibold text-muted">
                        Updated
                      </dt>
                      <dd className="font-medium text-ink">
                        {formatDateTime(complaint.updated_at)}
                      </dd>
                    </div>
                    <div className="flex gap-3">
                      <dt className="w-24 shrink-0 font-semibold text-muted">
                        Report ID
                      </dt>
                      <dd className="break-all font-medium text-ink">
                        {complaint.id}
                      </dd>
                    </div>
                  </dl>
                </motion.section>

                <motion.section
                  variants={riseVariants}
                  aria-label="AI analysis"
                  className="rounded-2xl border border-line bg-white p-5 shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)] sm:p-6"
                >
                  <p className="eyebrow text-brand">AI analysis</p>
                  <h2 className="mt-1 text-base font-extrabold tracking-tight text-ink">
                    What the AI saw
                  </h2>

                  {analysis ? (
                    <div className="mt-4">
                      {analysis.roadDamage.count === 0 &&
                        analysis.litter.count === 0 && (
                          <p className="text-sm leading-relaxed text-muted">
                            The models didn't spot road damage or litter
                            clearly in the photo, so they made no
                            suggestion. The report stands as filed.
                          </p>
                        )}

                      {analysis.roadDamage.count > 0 && (
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wide text-muted">
                            Road damage model
                          </p>
                          <ul className="mt-1.5 space-y-1">
                            {analysis.roadDamage.detections.map((d, i) => (
                              <li
                                key={`${d.label}-${i}`}
                                className="text-sm text-ink"
                              >
                                {d.display}{' '}
                                <span className="font-semibold text-brand-dark">
                                  {pct(d.confidence)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {analysis.litter.count > 0 && (
                        <div className="mt-3">
                          <p className="text-xs font-bold uppercase tracking-wide text-muted">
                            Litter model
                          </p>
                          <ul className="mt-1.5 space-y-1">
                            {analysis.litter.detections.map((d, i) => (
                              <li
                                key={`${d.label}-${i}`}
                                className="text-sm text-ink"
                              >
                                {d.display}{' '}
                                <span className="font-semibold text-brand-dark">
                                  {pct(d.confidence)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {suggestion && (
                        <div className="mt-4 rounded-xl bg-brand-tint px-4 py-3">
                          <p className="text-sm font-bold text-brand-dark">
                            Suggested:{' '}
                            {CATEGORY_LABELS[suggestion.category] ??
                              suggestion.category}{' '}
                            → {suggestion.department}
                          </p>
                          <p className="mt-1 text-sm leading-relaxed text-brand-dark/80">
                            {suggestion.reason}
                          </p>
                          <p className="mt-2 text-xs leading-relaxed text-brand-dark/70">
                            {suggestionDiffers
                              ? 'This differs from the filed category. Status actions do not change the category or department — the suggestion is evidence for your review, not an instruction.'
                              : 'This matches the filed category.'}
                          </p>
                        </div>
                      )}

                      <p className="mt-4 border-t border-line/80 pt-3 text-xs leading-relaxed text-muted">
                        Analysed {formatDateTime(analysis.analyzedAt)}.
                        CivicTrace's models were trained on public
                        road-damage and litter photos (mAP50 0.46 / 0.52
                        on international validation sets — not Islamabad
                        photos). A suggestion is a hint; the officer
                        decides.
                      </p>
                    </div>
                  ) : (
                    <p className="mt-4 text-sm leading-relaxed text-muted">
                      {complaint.status === 'submitted'
                        ? 'AI analysis has not run yet. It runs from the citizen’s tracking page after filing, when a photo is attached.'
                        : complaint.status === 'ai_analysed'
                          ? 'This report is marked AI Analysed, but the stored result is not available.'
                          : 'No stored AI analysis is attached to this report.'}
                    </p>
                  )}
                </motion.section>

                <motion.section
                  variants={riseVariants}
                  aria-label="Recorded status history"
                  className="rounded-2xl border border-line bg-white p-5 shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)] sm:p-6"
                >
                  <h2 className="text-base font-extrabold tracking-tight text-ink">
                    Recorded history
                  </h2>
                  {detail.historyUnavailable ? (
                    <p className="mt-4 text-sm leading-relaxed text-muted">
                      The complaint itself loaded, but its recorded
                      history couldn't be read right now. The current
                      status above is still the database's answer.
                    </p>
                  ) : detail.history.length === 0 ? (
                    <p className="mt-4 text-sm leading-relaxed text-muted">
                      No recorded changes are stored for this report yet.
                    </p>
                  ) : (
                    <ol className="mt-5">
                      {detail.history.map((entry, index) => {
                        const toMeta = STATUS_META[entry.to_status];
                        return (
                          <li
                            key={entry.id}
                            className="relative flex gap-3.5 pb-6 last:pb-0"
                          >
                            {index < detail.history.length - 1 && (
                              <span
                                aria-hidden
                                className="absolute left-[7px] top-5 h-[calc(100%-16px)] w-0.5 bg-line"
                              />
                            )}
                            <span
                              aria-hidden
                              className={`relative z-10 mt-1 h-4 w-4 shrink-0 rounded-full border-2 border-white ${toMeta.dot}`}
                            />
                            <div>
                              <p className="text-sm font-bold text-ink">
                                {entry.from_status
                                  ? `${STATUS_META[entry.from_status].label} → ${toMeta.label}`
                                  : `Filed as ${toMeta.label}`}
                              </p>
                              <p className="mt-0.5 text-xs text-muted">
                                {formatDateTime(entry.created_at)}
                              </p>
                              {entry.note && (
                                <p className="mt-1 text-sm leading-relaxed text-muted">
                                  {entry.note}
                                </p>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </motion.section>
              </div>

              <motion.aside
                variants={riseVariants}
                aria-label="Officer actions"
                className="rounded-2xl border border-line bg-white p-5 shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)] sm:p-6 lg:sticky lg:top-24"
              >
                <h2 className="text-base font-extrabold tracking-tight text-ink">
                  Officer actions
                </h2>
                <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-paper px-4 py-3">
                  <span className="text-sm font-semibold text-muted">
                    Current status
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${meta.chip}`}
                  >
                    {meta.label}
                  </span>
                </div>

                {actionNotice && (
                  <p className="mt-4 rounded-xl bg-brand-tint px-4 py-3 text-sm font-medium leading-relaxed text-brand-dark">
                    {actionNotice}
                  </p>
                )}
                {actionError && (
                  <p className="mt-4 rounded-xl bg-[#f7e3e2] px-4 py-3 text-sm font-medium leading-relaxed text-status-red">
                    {actionError}
                  </p>
                )}

                {detail.allowedNextStatuses.length === 0 ? (
                  <p className="mt-4 text-sm leading-relaxed text-muted">
                    {CLOSED_NOTES[complaint.status] ??
                      'No officer action is available from this status.'}
                  </p>
                ) : confirmStatus ? (
                  <div className="mt-4 rounded-xl border border-status-red/30 bg-[#f7e3e2]/60 px-4 py-4">
                    <p className="text-sm font-bold text-status-red">
                      Mark this report as {STATUS_META[confirmStatus].label}?
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-status-red/90">
                      This closes the report for officer actions, and the
                      citizen will see the new status on their timeline.
                    </p>
                    <div className="mt-3 flex gap-2">
                      <button
                        type="button"
                        disabled={updatingStatus !== null}
                        onClick={() => void handleStatus(confirmStatus)}
                        className="rounded-lg bg-status-red px-3.5 py-2 text-sm font-bold text-white transition-all hover:brightness-95 active:scale-[0.97] disabled:opacity-50"
                      >
                        {updatingStatus === confirmStatus
                          ? 'Saving…'
                          : `Confirm ${STATUS_META[confirmStatus].label}`}
                      </button>
                      <button
                        type="button"
                        disabled={updatingStatus !== null}
                        onClick={() => setConfirmStatus(null)}
                        className="rounded-lg border border-line bg-white px-3.5 py-2 text-sm font-semibold text-ink transition-all hover:border-muted/50 active:scale-[0.97] disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 space-y-2.5">
                    {detail.allowedNextStatuses.map((status) => {
                      const action = ACTION_META[status];
                      if (!action) return null;
                      const danger = action.tone === 'danger';
                      return (
                        <button
                          key={status}
                          type="button"
                          disabled={updatingStatus !== null}
                          onClick={() =>
                            danger
                              ? setConfirmStatus(status)
                              : void handleStatus(status)
                          }
                          className={`w-full rounded-xl px-4 py-3 text-left transition-all active:scale-[0.99] disabled:opacity-50 ${
                            danger
                              ? 'border border-status-red/30 bg-white text-status-red hover:bg-[#f7e3e2]/60'
                              : 'bg-ink text-white hover:bg-navy'
                          }`}
                        >
                          <span className="block text-sm font-bold">
                            {updatingStatus === status
                              ? 'Saving…'
                              : action.label}
                          </span>
                          <span
                            className={`mt-0.5 block text-xs leading-relaxed ${
                              danger ? 'text-status-red/80' : 'text-white/75'
                            }`}
                          >
                            {action.description}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <p className="mt-4 border-t border-line/80 pt-3 text-xs leading-relaxed text-muted">
                  Only legal next moves are shown. The backend checks the
                  move again before saving, and the database records it
                  in the history. Status actions never edit the
                  citizen's words, photo, category or department.
                </p>
              </motion.aside>
            </div>

            <motion.p
              variants={riseVariants}
              className="mt-8 text-center text-xs text-muted"
            >
              CivicTrace · Demonstration platform — the departments are
              proposed; the complaints in this queue are real reports.
            </motion.p>
          </>
        )}
      </motion.main>
    </div>
  );
}
