import { useEffect, useRef, useState } from 'react';
import { motion, type Variants } from 'framer-motion';
import { updateComplaintCategory } from '../../services/complaints';
import {
  analyzeComplaint,
  type AiAnalyzeOutcome,
} from '../../services/aiAnalysis';
import {
  CATEGORY_LABELS,
  type Complaint,
} from '../../types/complaint';
import type { AiAnalysis } from '../../types/aiAnalysis';

/*
  AI suggestion card (Day 2 of the daily builds, 2026-11-17 — the
  Phase B the report form waited for). It lives on the tracking
  page, where the citizen lands after filing: while the complaint
  is Submitted and carries a photo, the card asks the backend to
  run the two YOLO11n models on that photo, then shows what they
  saw and the category/department they suggest. The citizen's own
  choice always wins — a suggestion only lands if they tap "Use
  this suggestion". When the models see nothing clearly, the card
  says exactly that instead of guessing; when the AI service is
  down or not connected yet, it says that too, with a retry.
*/

const riseVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 180, damping: 24 },
  },
};

/** Below this confidence neither model saw anything clearly enough. */
const SUGGESTION_MIN_CONFIDENCE = 0.35;

type Phase =
  | 'stored'
  | 'analyzing'
  | 'ready'
  | 'unavailable'
  | 'migration-pending'
  | 'no-photo'
  | 'missing-result'
  | 'error';

interface AiSuggestionCardProps {
  complaint: Complaint;
  accessToken: string | null;
  onComplaintUpdated: (next: Complaint) => void;
}

function pct(confidence: number): string {
  return `${Math.round(confidence * 100)}%`;
}

export default function AiSuggestionCard({
  complaint,
  accessToken,
  onComplaintUpdated,
}: AiSuggestionCardProps) {
  const [phase, setPhase] = useState<Phase | null>(null);
  const [analysis, setAnalysis] = useState<AiAnalysis | null>(
    complaint.ai_analysis,
  );
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);
  const runRef = useRef(false);

  async function runAnalysis() {
    if (!accessToken) return;
    setPhase('analyzing');
    const result: AiAnalyzeOutcome = await analyzeComplaint(
      accessToken,
      complaint.id,
    );
    if (result.ok) {
      setAnalysis(result.data.analysis);
      setPhase('ready');
      onComplaintUpdated({
        ...complaint,
        status: result.data.status as Complaint['status'],
        ai_analysis: result.data.analysis,
      });
      return;
    }
    if (result.reason === 'migration-pending') setPhase('migration-pending');
    else if (result.reason === 'no-photo') setPhase('no-photo');
    else if (
      result.reason === 'ai-unavailable' ||
      result.reason === 'unavailable'
    ) {
      setPhase('unavailable');
    } else setPhase('error');
  }

  // Decide the card's starting state once the complaint is known.
  // A stored analysis renders as-is (no token needed); a Submitted
  // complaint with a photo triggers one analysis run; anything past
  // the AI step without a stored result has nothing left to show.
  useEffect(() => {
    if (complaint.ai_analysis) {
      setAnalysis(complaint.ai_analysis);
      setPhase('stored');
      return;
    }
    if (!accessToken) {
      setPhase(null);
      return;
    }
    if (!complaint.photo_url) {
      setPhase('no-photo');
      return;
    }
    if (complaint.status === 'submitted' && !runRef.current) {
      runRef.current = true;
      void runAnalysis();
      return;
    }
    if (complaint.status === 'ai_analysed') {
      setPhase('missing-result');
      return;
    }
    setPhase(null);
    // The card decides once per complaint; re-running on every
    // parent render would re-fire the analysis.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [complaint.id]);

  if (phase === null) return null;

  async function handleApplySuggestion() {
    if (!analysis?.suggestion) return;
    setApplying(true);
    setApplyError(null);
    const result = await updateComplaintCategory(
      complaint.id,
      analysis.suggestion.category,
      analysis.suggestion.department,
    );
    setApplying(false);
    if (!result.ok) {
      setApplyError(
        'The suggestion could not be applied — please try again in a moment.',
      );
      return;
    }
    setApplied(true);
    onComplaintUpdated({
      ...complaint,
      category: analysis.suggestion.category,
      department: analysis.suggestion.department,
    });
  }

  const suggestion = analysis?.suggestion ?? null;
  const suggestionDiffers =
    suggestion !== null && suggestion.category !== complaint.category;
  const bestFaint = Math.max(
    analysis?.roadDamage.top_confidence ?? 0,
    analysis?.litter.top_confidence ?? 0,
  );

  return (
    <motion.section
      variants={riseVariants}
      aria-label="AI suggestion"
      className="rounded-2xl border border-line bg-white p-5 shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)] sm:p-6"
    >
      <p className="eyebrow text-brand">AI suggestion</p>
      <h2 className="mt-1 text-base font-extrabold tracking-tight text-ink">
        What the AI saw in your photo
      </h2>

      {phase === 'analyzing' && (
        <div className="mt-4 flex items-center gap-3">
          <span
            aria-hidden
            className="h-5 w-5 shrink-0 animate-spin rounded-full border-2 border-line border-t-brand"
          />
          <p className="text-sm leading-relaxed text-muted">
            The AI models are reading your photo — this takes a few
            seconds, longer if the service is waking up.
          </p>
        </div>
      )}

      {phase === 'unavailable' && (
        <div className="mt-4">
          <p className="text-sm leading-relaxed text-muted">
            The AI service isn&apos;t reachable right now — it may not
            be switched on yet, or it may be waking up from sleep.
            Your report is filed either way; nothing is lost.
          </p>
          <button
            type="button"
            onClick={() => void runAnalysis()}
            className="mt-3 rounded-lg border border-line px-3.5 py-2 text-sm font-semibold text-ink transition-all hover:border-muted/50 active:scale-[0.97]"
          >
            Try again
          </button>
        </div>
      )}

      {phase === 'migration-pending' && (
        <p className="mt-4 text-sm leading-relaxed text-muted">
          The AI read your photo, but its result can&apos;t be saved
          yet — the database update for this feature hasn&apos;t run.
          It will work once that update is in place.
        </p>
      )}

      {phase === 'no-photo' && (
        <p className="mt-4 text-sm leading-relaxed text-muted">
          No photo was attached to this report, so the AI had nothing
          to read. Add a photo next time and the models will check it.
        </p>
      )}

      {phase === 'missing-result' && (
        <div className="mt-4">
          <p className="text-sm leading-relaxed text-muted">
            This report was AI-analysed, but the stored result
            isn&apos;t available — it may have been filed before the
            result could be saved.
          </p>
          <button
            type="button"
            onClick={() => void runAnalysis()}
            className="mt-3 rounded-lg border border-line px-3.5 py-2 text-sm font-semibold text-ink transition-all hover:border-muted/50 active:scale-[0.97]"
          >
            Run the analysis again
          </button>
        </div>
      )}

      {phase === 'error' && (
        <div className="mt-4">
          <p className="text-sm leading-relaxed text-muted">
            The analysis didn&apos;t finish — something went wrong on
            the way. Your report itself is safe.
          </p>
          <button
            type="button"
            onClick={() => void runAnalysis()}
            className="mt-3 rounded-lg border border-line px-3.5 py-2 text-sm font-semibold text-ink transition-all hover:border-muted/50 active:scale-[0.97]"
          >
            Try again
          </button>
        </div>
      )}

      {(phase === 'ready' || phase === 'stored') && analysis && (
        <div className="mt-4">
          {/* Detections, per model */}
          {analysis.roadDamage.count === 0 &&
            analysis.litter.count === 0 && (
              <p className="text-sm leading-relaxed text-muted">
                The models didn&apos;t spot road damage or litter in
                this photo — so there&apos;s nothing to suggest. Your
                report stays exactly as you filed it.
              </p>
            )}

          {analysis.roadDamage.count > 0 && (
            <div className="mt-1">
              <p className="text-xs font-bold uppercase tracking-wide text-muted">
                Road damage model
              </p>
              <ul className="mt-1.5 space-y-1">
                {analysis.roadDamage.detections.map((d, i) => (
                  <li key={`${d.label}-${i}`} className="text-sm text-ink">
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
                  <li key={`${d.label}-${i}`} className="text-sm text-ink">
                    {d.display}{' '}
                    <span className="font-semibold text-brand-dark">
                      {pct(d.confidence)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Suggestion */}
          {suggestion && (
            <div className="mt-4 rounded-xl bg-brand-tint px-4 py-3">
              <p className="text-sm font-bold text-brand-dark">
                Suggested: {CATEGORY_LABELS[suggestion.category] ??
                  suggestion.category}{' '}
                → {suggestion.department}
              </p>
              <p className="mt-1 text-sm leading-relaxed text-brand-dark/80">
                {suggestion.reason}
              </p>
              {applied ? (
                <p className="mt-2 text-sm font-semibold text-brand-dark">
                  ✓ Applied — your report now routes to{' '}
                  {suggestion.department}.
                </p>
              ) : suggestionDiffers ? (
                <>
                  <button
                    type="button"
                    disabled={applying}
                    onClick={() => void handleApplySuggestion()}
                    className="mt-3 rounded-lg bg-brand px-3.5 py-2 text-sm font-bold text-white transition-all hover:bg-brand-dark active:scale-[0.97] disabled:opacity-50"
                  >
                    {applying ? 'Applying…' : 'Use this suggestion'}
                  </button>
                  <p className="mt-2 text-xs leading-relaxed text-brand-dark/70">
                    Your filed category stays until you apply it.
                  </p>
                </>
              ) : (
                <p className="mt-2 text-sm font-semibold text-brand-dark">
                  This matches the category you filed.
                </p>
              )}
              {applyError && (
                <p className="mt-2 text-sm font-medium text-status-red">
                  {applyError}
                </p>
              )}
            </div>
          )}

          {!suggestion && analysis.decision?.outcome === 'uncertain' && (
            <div className="mt-4 rounded-xl bg-[#fbf3df] px-4 py-3">
              <p className="text-sm font-bold text-status-amber">
                Too close to call — no suggestion
              </p>
              <p className="mt-1 text-sm leading-relaxed text-status-amber/90">
                {analysis.decision.reason} Your report stays exactly
                as you filed it.
              </p>
            </div>
          )}

          {!suggestion &&
            analysis.decision?.outcome !== 'uncertain' &&
            (analysis.roadDamage.count > 0 ||
              analysis.litter.count > 0) && (
              <p className="mt-4 text-sm leading-relaxed text-muted">
                The models saw something faint — best match{' '}
                {pct(bestFaint)}, below the{' '}
                {pct(SUGGESTION_MIN_CONFIDENCE)} bar for a suggestion —
                so nothing is suggested. Your report stays as you filed
                it.
              </p>
            )}

          <p className="mt-4 border-t border-line/80 pt-3 text-xs leading-relaxed text-muted">
            CivicTrace&apos;s AI models were trained on public
            road-damage and litter photos (mAP50 0.46 / 0.52 on
            international validation sets — not Islamabad photos). A
            suggestion is a hint, not a verdict; the department
            decides.
          </p>
        </div>
      )}
    </motion.section>
  );
}
