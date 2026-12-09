import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  fetchPublicMap,
  type PublicMapComplaint,
} from '../../services/api';
import {
  CATEGORY_LABELS,
  STATUS_META,
  STATUS_PIN_COLORS,
  type ComplaintStatus,
} from '../../types/complaint';
import { CtaBand, Serif, SiteFooter, SiteHeader } from './LandingPage';

/*
  The live map itself is lazy: MapLibre is the heaviest dependency
  in the app, and the page shell (header, title, filters, legend)
  must paint before the map library arrives.
*/
const PublicMap = lazy(() => import('../../components/map/PublicMap'));

/*
  Live map page (Day 5, built 2026-12-01). Every complaint as a
  pin on the real Islamabad map, filterable by category and
  status. The feed is privacy-safe by construction (migration
  006's public_complaint_map view): location + category + status
  only — never who reported it, never the title or photo. Until
  the owner runs migration 006, the page says so honestly and the
  map still renders.
*/

const LEGEND: { label: string; color: string }[] = [
  { label: 'Needs action', color: STATUS_PIN_COLORS.submitted },
  { label: 'In progress', color: STATUS_PIN_COLORS.in_progress },
  { label: 'Resolved', color: STATUS_PIN_COLORS.resolved },
  { label: 'Verified', color: STATUS_PIN_COLORS.verified },
  { label: 'Reopened', color: STATUS_PIN_COLORS.reopened },
  { label: 'Closed', color: STATUS_PIN_COLORS.rejected },
];

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso));
}

export default function MapPage() {
  const [state, setState] = useState<'loading' | 'ready' | 'pending' | 'unavailable'>(
    'loading',
  );
  const [pendingMessage, setPendingMessage] = useState<string | null>(null);
  const [complaints, setComplaints] = useState<PublicMapComplaint[]>([]);
  const [category, setCategory] = useState<string>('all');
  const [status, setStatus] = useState<string>('all');
  const [selected, setSelected] = useState<PublicMapComplaint | null>(null);
  // Re-fetch trigger for the "Try again" button on the unavailable
  // state — the feed call is bounded (see fetchWithTimeout), so a
  // sleeping backend lands here within seconds instead of holding
  // the "Loading the feed…" line for half a minute.
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    document.title = 'Live map · CivicTrace';
  }, []);

  useEffect(() => {
    let cancelled = false;
    void fetchPublicMap().then((result) => {
      if (cancelled) return;
      if (result.ok) {
        setComplaints(result.complaints);
        setState('ready');
        return;
      }
      setPendingMessage(result.message ?? null);
      setState(result.reason);
    });
    return () => {
      cancelled = true;
    };
  }, [retryTick]);

  const categories = useMemo(
    () => [...new Set(complaints.map((c) => c.category))].sort(),
    [complaints],
  );
  const statuses = useMemo(
    () => [...new Set(complaints.map((c) => c.status))].sort(),
    [complaints],
  );
  const filtered = useMemo(
    () =>
      complaints.filter(
        (c) =>
          (category === 'all' || c.category === category) &&
          (status === 'all' || c.status === status),
      ),
    [complaints, category, status],
  );

  return (
    <div className="min-h-screen overflow-x-clip bg-paper">
      <div className="grain-overlay" aria-hidden />
      <SiteHeader />
      <main>
        <section className="mx-auto w-full max-w-6xl px-5 pb-6 pt-32 sm:px-8 sm:pt-36">
          <p className="eyebrow flex items-center gap-2.5 text-brand">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden />
            Live map
          </p>
          <h1 className="mt-3 max-w-3xl text-balance text-5xl font-extrabold leading-[1.02] tracking-tight text-ink sm:text-6xl">
            The city, <Serif>on the record.</Serif>
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted">
            Every report as a pin on the real Islamabad map — location,
            category and status only. Who reported it stays private;
            what the city is dealing with does not.
          </p>
        </section>

        <section className="mx-auto w-full max-w-6xl px-5 pb-24 sm:px-8">
          {state === 'pending' && (
            <p
              role="status"
              className="mb-4 rounded-2xl bg-[#fbf3df] px-4 py-3 text-sm leading-relaxed text-status-amber"
            >
              {pendingMessage ??
                'The public map feed is not switched on yet — the map below is live, and pins appear once the feed is enabled.'}
            </p>
          )}
          {state === 'unavailable' && (
            <div
              role="alert"
              className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl bg-[#f7e3e2] px-4 py-3"
            >
              <p className="flex-1 text-sm leading-relaxed text-status-red">
                The map feed didn't answer — the map itself is live, so
                try again in a moment.
              </p>
              <button
                type="button"
                onClick={() => {
                  setState('loading');
                  setRetryTick((t) => t + 1);
                }}
                className="rounded-xl bg-ink px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-navy active:scale-[0.97]"
              >
                Try again
              </button>
            </div>
          )}

          <div className="flex flex-wrap items-end gap-3">
            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wide text-muted">
                Category
              </span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1.5 block rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
              >
                <option value="all">All categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS[c] ?? c}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-bold uppercase tracking-wide text-muted">
                Status
              </span>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="mt-1.5 block rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
              >
                <option value="all">All statuses</option>
                {statuses.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_META[s as ComplaintStatus]?.label ?? s}
                  </option>
                ))}
              </select>
            </label>
            <p className="pb-2.5 text-sm font-medium text-muted" role="status">
              {state === 'loading'
                ? 'Loading the feed…'
                : state === 'ready'
                  ? `${filtered.length} of ${complaints.length} reports shown`
                  : 'No pins to show yet'}
            </p>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
            <div className="h-[480px] overflow-hidden rounded-3xl border border-line shadow-[0_24px_48px_-28px_rgb(23_43_58/0.4)] sm:h-[560px]">
              <Suspense
                fallback={
                  <div
                    aria-hidden
                    className="relative h-full w-full overflow-hidden bg-navy"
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
                }
              >
                <PublicMap
                  complaints={filtered}
                  selectedId={selected?.id ?? null}
                  onSelect={setSelected}
                />
              </Suspense>
            </div>

            <div className="flex flex-col gap-4">
              <div className="rounded-3xl border border-line bg-white p-5 shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)]">
                <h2 className="text-sm font-extrabold tracking-tight text-ink">
                  Pin colours
                </h2>
                <ul className="mt-3 grid grid-cols-2 gap-2 text-sm text-muted">
                  {LEGEND.map((item) => (
                    <li key={item.label} className="flex items-center gap-2">
                      <span
                        aria-hidden
                        className="h-3 w-3 shrink-0 rounded-full border-2 border-white shadow"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.label}
                    </li>
                  ))}
                </ul>
              </div>

              {selected ? (
                <div className="rounded-3xl border border-brand/30 bg-brand-tint/60 p-5">
                  <p className="eyebrow text-brand">Selected report</p>
                  <h2 className="mt-2 text-lg font-extrabold tracking-tight text-ink">
                    {CATEGORY_LABELS[selected.category] ?? selected.category}
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-muted">
                    {selected.area_label ?? 'Islamabad'} · Filed{' '}
                    {formatDate(selected.created_at)}
                  </p>
                  <span
                    className={`mt-3 inline-block rounded-full px-3 py-1.5 text-xs font-bold ${STATUS_META[selected.status].chip}`}
                  >
                    {STATUS_META[selected.status].label}
                  </span>
                  <p className="mt-3 text-xs leading-relaxed text-muted">
                    Public view only — the reporter's identity, words
                    and photo stay private.
                  </p>
                </div>
              ) : (
                <div className="rounded-3xl border border-line bg-white p-5">
                  <h2 className="text-sm font-extrabold tracking-tight text-ink">
                    Reports on the map
                  </h2>
                  {state === 'ready' && filtered.length === 0 && (
                    <p className="mt-2 text-sm leading-relaxed text-muted">
                      No reports match these filters yet.
                    </p>
                  )}
                  <ul className="mt-3 max-h-[300px] space-y-2 overflow-y-auto pr-1">
                    {filtered.slice(0, 20).map((c) => (
                      <li key={c.id}>
                        <button
                          type="button"
                          onClick={() => setSelected(c)}
                          className="flex w-full items-center justify-between gap-3 rounded-xl border border-line bg-paper px-3.5 py-2.5 text-left transition-colors hover:border-brand/40"
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold text-ink">
                              {CATEGORY_LABELS[c.category] ?? c.category}
                            </span>
                            <span className="block text-xs text-muted">
                              {c.area_label ?? 'Islamabad'} ·{' '}
                              {formatDate(c.created_at)}
                            </span>
                          </span>
                          <span
                            className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS_META[c.status].chip}`}
                          >
                            {STATUS_META[c.status].label}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                  {state === 'ready' && filtered.length > 0 && (
                    <p className="mt-3 text-xs text-muted">
                      Tap a report — or a pin — to see its public
                      details.
                    </p>
                  )}
                </div>
              )}

              <Link
                to="/login"
                className="group rounded-3xl bg-ink px-5 py-4 text-sm font-bold text-white transition-all hover:bg-navy active:scale-[0.99]"
              >
                Seen a problem on your street? Report it
                <span className="ml-2 inline-block transition-transform group-hover:translate-x-1">
                  →
                </span>
              </Link>
            </div>
          </div>
        </section>

        <CtaBand />
      </main>
      <SiteFooter />
    </div>
  );
}
