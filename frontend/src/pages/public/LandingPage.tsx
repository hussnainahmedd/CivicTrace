import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from 'framer-motion';
import { useAuth } from '../../store/AuthContext';
import Brand from '../../components/common/Brand';
import HeroMap from '../../components/map/HeroMap';

/*
  Landing page v3 — owner's verdict on v1/v2 (2026-11-13): "looking
  like made by AI". So v3 breaks the template formula structurally:
  the hero IS the live map (full-bleed, UI floating on it), display
  type mixes a heavy grotesque with Fraunces serif italics, a rotated
  ink ticker cuts across the page, steps and departments are
  editorial index rows instead of card grids, and a film-grain
  overlay gives flat colour fields a print texture. Same tokens,
  same honest-data rules: no invented statistics or testimonials;
  the feed and the tilted report card are labelled simulated.
*/

const riseVariants: Variants = {
  hidden: { opacity: 0, y: 30 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 180, damping: 24 },
  },
};

const staggerVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.1, delayChildren: 0.15 } },
};

function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-70px' }}
      transition={{ type: 'spring', stiffness: 170, damping: 23, delay }}
    >
      {children}
    </motion.div>
  );
}

function LineReveal({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  return (
    <span className="block overflow-hidden pb-[0.14em] -mb-[0.14em]">
      <motion.span
        className="block"
        initial={{ y: '112%' }}
        animate={{ y: 0 }}
        transition={{ type: 'spring', stiffness: 190, damping: 27, delay }}
      >
        {children}
      </motion.span>
    </span>
  );
}

/* ------------------------------- Header ------------------------------- */

function SiteHeader() {
  const { user, loading } = useAuth();
  const signedIn = !loading && !!user;

  return (
    <header className="sticky top-0 z-40 border-b border-line/70 bg-paper/85 backdrop-blur-md">
      <div className="mx-auto flex h-[72px] w-full max-w-6xl items-center justify-between gap-4 px-5 sm:px-8">
        <Link to="/" aria-label="CivicTrace home">
          <Brand />
        </Link>

        <nav
          className="hidden items-center gap-7 text-sm font-medium text-muted lg:flex"
          aria-label="Sections"
        >
          <a className="transition-colors hover:text-ink" href="#feed">
            Live feed
          </a>
          <a className="transition-colors hover:text-ink" href="#how">
            How it works
          </a>
          <a className="transition-colors hover:text-ink" href="#departments">
            Departments
          </a>
          <a className="transition-colors hover:text-ink" href="#ai">
            The AI
          </a>
        </nav>

        <div className="flex items-center gap-2.5">
          {signedIn ? (
            <Link
              to="/dashboard"
              className="rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgb(8_126_120/0.7)] transition-all hover:bg-brand-dark active:scale-[0.97]"
            >
              Open dashboard
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="rounded-lg px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-brand-tint"
              >
                Log in
              </Link>
              <Link
                to="/login"
                className="rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgb(8_126_120/0.7)] transition-all hover:bg-brand-dark active:scale-[0.97]"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

/* --------------------------- Hero (the map) --------------------------- */

function TiltedReportCard() {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      aria-hidden
      initial={{ opacity: 0, y: 46, rotate: -7 }}
      animate={{ opacity: 1, y: 0, rotate: -3 }}
      transition={{ type: 'spring', stiffness: 120, damping: 17, delay: 1.0 }}
      className="absolute bottom-24 right-8 z-10 hidden w-[302px] lg:block xl:right-16"
    >
      <motion.div
        animate={reduceMotion ? undefined : { y: [0, -8, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        className="rounded-2xl border border-white/60 bg-white/88 p-4 shadow-[0_30px_60px_-20px_rgb(23_43_58/0.5)] backdrop-blur-md"
      >
        <div className="flex items-start gap-3">
          <div className="relative h-12 w-14 shrink-0 overflow-hidden rounded-lg bg-[linear-gradient(135deg,#3d4a42,#172b3a)]">
            <svg className="absolute inset-0 h-full w-full" viewBox="0 0 56 48" preserveAspectRatio="none">
              <ellipse cx="34" cy="30" rx="11" ry="5" fill="#0e0f0e" opacity="0.65" />
              <path d="M6 40 L22 28 L30 34 L48 16" stroke="#0e0f0e" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.5" />
            </svg>
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-bold text-ink">
              Pothole — Ibn-e-Sina Road
            </p>
            <p className="mt-0.5 text-[11px] text-muted">H-9 · Roads & Infrastructure</p>
          </div>
          <span className="shrink-0 rounded bg-[#f6ead3] px-1.5 py-0.5 text-[8.5px] font-bold tracking-wider text-status-amber">
            SIMULATED
          </span>
        </div>
        <div className="mt-3.5 flex items-center gap-1.5">
          {['Submitted', 'AI Analysed', 'Assigned', 'In Progress'].map((s, i) => (
            <div key={s} className="flex flex-1 flex-col gap-1">
              <span className={`h-1 rounded-full ${i < 3 ? 'bg-brand' : 'bg-status-amber'}`} />
              <span className={`text-[8.5px] font-semibold ${i === 3 ? 'text-status-amber' : 'text-muted'}`}>
                {s}
              </span>
            </div>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}

function Hero() {
  const { user, loading } = useAuth();
  const signedIn = !loading && !!user;
  const reduceMotion = useReducedMotion();

  return (
    <section className="relative h-[calc(100svh-72px)] min-h-[600px] overflow-hidden">
      {/* The map is the hero — full bleed, no card */}
      <div className="absolute inset-0">
        <HeroMap />
      </div>
      {/* Paper scrim so the type sits on a softened edge of the map */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(100deg,#f6f8f6_22%,rgb(246_248_246/0.88)_42%,rgb(246_248_246/0.25)_68%,transparent_85%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-[linear-gradient(to_top,#f6f8f6,transparent)]"
      />

      <div className="pointer-events-none absolute right-5 top-5 z-10 flex items-center gap-2 rounded-full bg-ink/85 py-1.5 pl-2.5 pr-3 text-white backdrop-blur-sm">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-brand" />
        </span>
        <p className="eyebrow text-white/90">Live map · Islamabad</p>
      </div>

      <TiltedReportCard />

      <div className="relative z-10 mx-auto flex h-full w-full max-w-6xl flex-col justify-center px-5 sm:px-8">
        <motion.div variants={staggerVariants} initial="hidden" animate="show" className="max-w-2xl">
          <motion.p
            variants={riseVariants}
            className="w-fit rounded-full border border-ink/10 bg-white/70 px-3 py-1.5 backdrop-blur-sm"
          >
            <span className="eyebrow text-brand">Islamabad · Civic Intelligence</span>
          </motion.p>
          <h1 className="mt-5 font-extrabold leading-[0.99] tracking-tight text-ink text-[3.35rem] sm:text-7xl lg:text-[5.3rem]">
            <LineReveal delay={0.25}>Make Islamabad</LineReveal>
            <LineReveal delay={0.37}>
              better,{' '}
              <span className="font-display font-medium italic tracking-normal text-brand">
                together.
              </span>
            </LineReveal>
          </h1>
          <motion.p
            variants={riseVariants}
            className="mt-6 max-w-md text-lg leading-relaxed text-ink/70"
          >
            A broken road, a dead streetlight, a pile of garbage — report it
            with a photo, watch it move through the department in the open,
            and verify the fix yourself.
          </motion.p>
          <motion.div variants={riseVariants} className="mt-8 flex flex-wrap items-center gap-3">
            {signedIn ? (
              <Link
                to="/dashboard"
                className="rounded-xl bg-ink px-6 py-3.5 text-base font-semibold text-white shadow-[0_16px_32px_-12px_rgb(23_43_58/0.7)] transition-all hover:bg-navy active:scale-[0.97]"
              >
                Go to your dashboard
              </Link>
            ) : (
              <Link
                to="/login"
                className="group rounded-xl bg-ink px-6 py-3.5 text-base font-semibold text-white shadow-[0_16px_32px_-12px_rgb(23_43_58/0.7)] transition-all hover:bg-navy active:scale-[0.97]"
              >
                Report a problem
                <span className="ml-2 inline-block transition-transform group-hover:translate-x-1">→</span>
              </Link>
            )}
            <a
              href="#how"
              className="rounded-xl border border-ink/15 bg-white/70 px-6 py-3.5 text-base font-semibold text-ink backdrop-blur-sm transition-all hover:bg-white active:scale-[0.97]"
            >
              How it works
            </a>
          </motion.div>
          <motion.div variants={riseVariants} className="mt-7 flex flex-wrap gap-2">
            {[
              '2 AI models trained for this project',
              '10 departments, one queue',
              '7-step public timeline',
            ].map((fact) => (
              <span
                key={fact}
                className="rounded-full border border-ink/10 bg-white/65 px-3 py-1.5 text-xs font-semibold text-ink/70 backdrop-blur-sm"
              >
                {fact}
              </span>
            ))}
          </motion.div>
        </motion.div>

        <motion.a
          href="#feed"
          aria-label="Scroll to the live feed"
          className="absolute bottom-6 left-5 flex items-center gap-2 text-ink/60 sm:left-8"
          animate={reduceMotion ? undefined : { y: [0, 5, 0] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        >
          <span className="eyebrow">Scroll</span>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </motion.a>
      </div>
    </section>
  );
}

/* ------------------------------ Ticker band ------------------------------ */

const DEPARTMENTS = [
  { name: 'Roads & Infrastructure', scope: 'Potholes, broken roads, footpaths' },
  { name: 'Electrical & Streetlight', scope: 'Streetlights, exposed wires, outages' },
  { name: 'Waste Management', scope: 'Garbage piles, missed collection, dumping' },
  { name: 'Water Supply', scope: 'Leaks, low pressure, contaminated supply' },
  { name: 'Drainage & Sewerage', scope: 'Blocked drains, overflowing sewerage' },
  { name: 'Parks & Environment', scope: 'Parks, trees and green belts' },
  { name: 'Traffic & Road Safety', scope: 'Signals, signage, dangerous crossings' },
  { name: 'Building & Public Property', scope: 'Public buildings, encroachments' },
  { name: 'Sanitation & Public Facilities', scope: 'Public toilets, hygiene facilities' },
  { name: 'Telecommunications & Public Infrastructure', scope: 'Poles, cabinets, public works' },
] as const;

function TickerBand() {
  const row = [...DEPARTMENTS, ...DEPARTMENTS];
  return (
    <section aria-hidden className="relative z-20 -my-5 select-none">
      <div className="-rotate-[1.15deg]">
        <div className="w-[104%] -ml-[2%] overflow-hidden bg-ink py-4 shadow-[0_20px_40px_-20px_rgb(23_43_58/0.6)]">
          <div className="ct-marquee flex w-max items-center gap-10 pr-10">
            {row.map((dept, i) => (
              <span key={`${dept.name}-${i}`} className="flex items-center gap-10 whitespace-nowrap">
                <span
                  className={`text-xl font-extrabold uppercase tracking-tight ${
                    i % 2 === 0 ? 'text-white' : 'text-outline-light'
                  }`}
                >
                  {dept.name}
                </span>
                <svg width="12" height="12" viewBox="0 0 24 24" className="shrink-0 text-brand" aria-hidden>
                  <path fill="currentColor" d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7z" />
                </svg>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ Section head ------------------------------ */

function EditorialHead({
  eyebrow,
  children,
  dark = false,
}: {
  eyebrow: string;
  children: ReactNode;
  dark?: boolean;
}) {
  return (
    <Reveal>
      <p className="eyebrow flex items-center gap-2.5 text-brand">
        <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden />
        {eyebrow}
      </p>
      <h2
        className={`mt-3 text-balance text-4xl font-extrabold leading-[1.04] tracking-tight sm:text-5xl ${
          dark ? 'text-white' : 'text-ink'
        }`}
      >
        {children}
      </h2>
    </Reveal>
  );
}

function Serif({ children }: { children: ReactNode }) {
  return (
    <span className="font-display font-medium italic tracking-normal text-brand">
      {children}
    </span>
  );
}

/* ------------------------------- Live feed ------------------------------- */

type FeedItem = {
  title: string;
  meta: string;
  status: 'Submitted' | 'AI Analysed' | 'Assigned' | 'In Progress' | 'Resolved';
  time: string;
};

const FEED_POOL: FeedItem[] = [
  { title: 'Pothole cluster on the service road', meta: 'H-9 · Roads & Infrastructure', status: 'In Progress', time: '4 min ago' },
  { title: 'Streetlight out since three nights', meta: 'F-7 · Electrical & Streetlight', status: 'Assigned', time: '11 min ago' },
  { title: 'Garbage pile near the market', meta: 'G-13 · Waste Management', status: 'Submitted', time: '18 min ago' },
  { title: 'Water leaking from the main line', meta: 'E-11 · Water Supply', status: 'AI Analysed', time: '23 min ago' },
  { title: 'Broken footpath tiles', meta: 'Blue Area · Roads & Infrastructure', status: 'Resolved', time: '31 min ago' },
  { title: 'Fallen tree branch blocking the walkway', meta: 'F-9 Park · Parks & Environment', status: 'In Progress', time: '42 min ago' },
  { title: 'Drain blocked, water pooling', meta: 'I-10 · Drainage & Sewerage', status: 'Assigned', time: '55 min ago' },
];

const STATUS_STYLES: Record<FeedItem['status'], string> = {
  Submitted: 'bg-navy/10 text-navy',
  'AI Analysed': 'bg-brand-tint text-brand',
  Assigned: 'bg-[#f6ead3] text-status-amber',
  'In Progress': 'bg-[#f6ead3] text-status-amber',
  Resolved: 'bg-brand text-white',
};

const STATUS_DOT: Record<FeedItem['status'], string> = {
  Submitted: 'bg-navy',
  'AI Analysed': 'bg-brand',
  Assigned: 'bg-status-amber',
  'In Progress': 'bg-status-amber',
  Resolved: 'bg-brand',
};

function LiveFeed() {
  const reduceMotion = useReducedMotion();
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    const id = window.setInterval(
      () => setOffset((o) => (o + 1) % FEED_POOL.length),
      3400,
    );
    return () => window.clearInterval(id);
  }, [reduceMotion]);

  const visible = Array.from(
    { length: 4 },
    (_, i) => FEED_POOL[(offset + i) % FEED_POOL.length],
  );

  return (
    <section id="feed" className="mx-auto w-full max-w-6xl scroll-mt-24 px-5 pb-24 pt-28 sm:px-8">
      <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-14">
        <div>
          <EditorialHead eyebrow="The living city">
            The city, <Serif>live.</Serif>
          </EditorialHead>
          <Reveal delay={0.08}>
            <p className="mt-5 max-w-md text-base leading-relaxed text-muted">
              Every complaint is a public record with a timeline. A
              department can't quietly sit on a report — the whole city
              can see what was filed, where it stands, and who verified
              the fix.
            </p>
          </Reveal>
          <div className="mt-7 space-y-4">
            {[
              ['Public by default', 'Statuses and timelines are visible to everyone, not buried in an office file.'],
              ['Departments answer in the open', 'Every update a department posts lands on the complaint itself.'],
              ['Citizens close the loop', 'A report is only "done" when the person who filed it confirms the fix.'],
            ].map(([title, text], i) => (
              <Reveal key={title} delay={0.1 + i * 0.07}>
                <div className="flex gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-tint text-brand">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden>
                      <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                  <p className="text-sm leading-relaxed text-muted">
                    <span className="font-bold text-ink">{title}.</span> {text}
                  </p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>

        <Reveal delay={0.12}>
          <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-[0_34px_64px_-30px_rgb(23_43_58/0.4)]">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-75" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-brand" />
                </span>
                <p className="eyebrow text-ink">Live activity</p>
              </div>
              <span className="rounded-full bg-[#f6ead3] px-2.5 py-1 text-[10px] font-bold tracking-wider text-status-amber">
                SIMULATED FEED
              </span>
            </div>
            <ul className="relative divide-y divide-line/70">
              <AnimatePresence initial={false} mode="popLayout">
                {visible.map((item) => (
                  <motion.li
                    key={item.title}
                    layout
                    initial={{ opacity: 0, y: -14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 14 }}
                    transition={{ type: 'spring', stiffness: 260, damping: 28 }}
                    className="flex items-center gap-3.5 px-5 py-4"
                  >
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${STATUS_DOT[item.status]}`} aria-hidden />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-ink">{item.title}</p>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {item.meta} · {item.time}
                      </p>
                    </div>
                    <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS_STYLES[item.status]}`}>
                      {item.status}
                    </span>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
            <p className="border-t border-line bg-paper/70 px-5 py-3 text-[11px] leading-relaxed text-muted">
              Demonstration feed — these reports are simulated. Real
              reports appear here once citizens start filing.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------ How it works ------------------------------ */

function ReportMock() {
  return (
    <div aria-hidden className="mt-6 max-w-md rounded-xl border border-line bg-paper p-3">
      <div className="flex items-center gap-3">
        <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-[linear-gradient(135deg,#3d4a42,#172b3a)]">
          <svg className="absolute inset-0 h-full w-full" viewBox="0 0 64 48" preserveAspectRatio="none">
            <path d="M8 38 L26 26 L34 32 L52 14" stroke="#0e0f0e" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.55" />
            <ellipse cx="42" cy="30" rx="9" ry="4.5" fill="#0e0f0e" opacity="0.6" />
          </svg>
          <span className="absolute bottom-1 right-1 rounded bg-ink/80 px-1 py-px text-[8px] font-bold text-white">
            PHOTO
          </span>
        </div>
        <div className="min-w-0">
          <p className="truncate text-xs font-bold text-ink">Pothole — Ibn-e-Sina Road</p>
          <p className="mt-1 flex flex-wrap gap-1">
            <span className="rounded-full bg-brand-tint px-2 py-0.5 text-[10px] font-bold text-brand">
              AI · Pothole 92%
            </span>
            <span className="rounded-full bg-navy/10 px-2 py-0.5 text-[10px] font-bold text-navy">
              Roads dept.
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}

function TrackMock() {
  const steps = [
    { label: 'Submitted', done: true },
    { label: 'Assigned to Roads', done: true },
    { label: 'In progress', done: false },
  ];
  return (
    <div aria-hidden className="mt-6 max-w-md rounded-xl border border-line bg-paper p-3.5">
      <div className="space-y-2.5">
        {steps.map((step, i) => (
          <div key={step.label} className="relative flex items-center gap-2.5">
            {i < steps.length - 1 && (
              <span className="absolute left-[5px] top-3.5 h-3.5 w-px bg-line" aria-hidden />
            )}
            {step.done ? (
              <span className="flex h-[11px] w-[11px] shrink-0 items-center justify-center rounded-full bg-brand text-white">
                <svg width="7" height="7" viewBox="0 0 24 24" fill="none" aria-hidden>
                  <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            ) : (
              <span className="relative flex h-[11px] w-[11px] shrink-0">
                <span className="absolute h-full w-full animate-ping rounded-full bg-status-amber opacity-70" />
                <span className="relative h-[11px] w-[11px] rounded-full bg-status-amber" />
              </span>
            )}
            <p className={`text-xs ${step.done ? 'font-semibold text-ink' : 'font-bold text-status-amber'}`}>
              {step.label}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

function VerifyMock() {
  return (
    <div aria-hidden className="mt-6 flex max-w-md items-center gap-3 rounded-xl border border-line bg-paper p-3.5">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-white">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <div>
        <p className="text-xs font-bold text-ink">Verified by the citizen</p>
        <p className="mt-0.5 text-[11px] text-muted">
          Not fixed? <span className="font-semibold text-brand underline underline-offset-2">Reopen it</span> — the timeline keeps the proof.
        </p>
      </div>
    </div>
  );
}

const HOW_STEPS = [
  {
    n: '01',
    title: 'Report',
    text: 'Drop a pin on the real map, add a photo and a few words. The AI reads your photo and suggests the category and department before you even submit.',
    mock: <ReportMock />,
  },
  {
    n: '02',
    title: 'Track',
    text: 'Your complaint moves through a public timeline — submitted, reviewed, assigned, in progress. Every department update lands on it, in the open, where anyone can check.',
    mock: <TrackMock />,
  },
  {
    n: '03',
    title: 'Verify',
    text: 'When the department marks it resolved, you get the final say. Confirm the fix — or reopen the complaint if the work is not real. The timeline never forgets.',
    mock: <VerifyMock />,
  },
] as const;

function HowItWorks() {
  return (
    <section id="how" className="scroll-mt-24 border-y border-line bg-white">
      <div className="mx-auto grid w-full max-w-6xl gap-12 px-5 py-24 sm:px-8 lg:grid-cols-[0.85fr_1.3fr] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <EditorialHead eyebrow="How it works">
            From a photo to <Serif>proof.</Serif>
          </EditorialHead>
          <Reveal delay={0.08}>
            <p className="mt-5 max-w-sm text-base leading-relaxed text-muted">
              No office visits, no phone queues, no wondering whether
              anyone saw your complaint. Three steps, all of them public.
            </p>
          </Reveal>
          <Reveal delay={0.14}>
            <Link
              to="/login"
              className="group mt-7 inline-flex items-center gap-2 text-base font-bold text-brand"
            >
              File your first report
              <span className="transition-transform group-hover:translate-x-1">→</span>
            </Link>
          </Reveal>
        </div>

        <div>
          {HOW_STEPS.map((step, i) => (
            <Reveal key={step.n} delay={i * 0.05}>
              <div className={`flex gap-6 py-9 sm:gap-9 ${i > 0 ? 'border-t border-line' : 'pt-0 lg:pt-2'}`}>
                <span className="text-outline-ink w-16 shrink-0 text-6xl font-black leading-none sm:w-24 sm:text-7xl">
                  {step.n}
                </span>
                <div>
                  <h3 className="text-2xl font-extrabold tracking-tight text-ink sm:text-[1.7rem]">
                    {step.title}
                  </h3>
                  <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-muted">
                    {step.text}
                  </p>
                  {step.mock}
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ Departments ------------------------------ */

function Departments() {
  return (
    <section id="departments" className="mx-auto w-full max-w-6xl scroll-mt-24 px-5 py-24 sm:px-8">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <EditorialHead eyebrow="Who fixes it">
          Ten departments.
          <br />
          <Serif>One queue.</Serif>
        </EditorialHead>
        <Reveal delay={0.1}>
          <p className="max-w-xs text-sm leading-relaxed text-muted">
            Every report is routed to the department responsible for it.
            These are the proposed departments for this demonstration
            platform.
          </p>
        </Reveal>
      </div>

      <div className="mt-12 grid gap-x-16 lg:grid-cols-2">
        {DEPARTMENTS.map((dept, i) => (
          <Reveal key={dept.name} delay={(i % 2) * 0.05}>
            <div className="group flex items-baseline gap-4 border-b border-line px-1 py-[1.15rem] transition-all duration-300 hover:bg-brand-tint/35 hover:pl-3">
              <span className="w-7 shrink-0 text-xs font-bold tracking-widest text-brand">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="text-[1.05rem] font-bold leading-snug text-ink">
                {dept.name}
              </h3>
              <p className="ml-auto hidden text-right text-[13px] text-muted md:block">
                {dept.scope}
              </p>
              <span className="shrink-0 font-bold text-brand opacity-0 transition-all duration-300 group-hover:translate-x-1 group-hover:opacity-100">
                →
              </span>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ---------------------------------- AI ---------------------------------- */

function DetectionVisual() {
  return (
    <div className="overflow-hidden rounded-2xl border border-white/12 bg-white/[0.04]">
      <div className="relative">
        <svg viewBox="0 0 400 260" className="block w-full" role="img" aria-label="Illustrative example of the road damage model marking an alligator crack and a pothole on a road">
          <defs>
            <linearGradient id="road" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2b3a35" />
              <stop offset="100%" stopColor="#141d1a" />
            </linearGradient>
          </defs>
          <rect width="400" height="260" fill="url(#road)" />
          <path d="M196 260 L199 0" stroke="#e8e4cd" strokeWidth="3" strokeDasharray="16 14" opacity="0.5" />
          <path d="M40 260 L120 0" stroke="#e8e4cd" strokeWidth="2" opacity="0.22" />
          <path d="M360 260 L282 0" stroke="#e8e4cd" strokeWidth="2" opacity="0.22" />
          <g stroke="#0a0d0c" strokeWidth="2.4" fill="none" strokeLinecap="round" opacity="0.85">
            <path d="M70 196 L104 178 L122 190 L158 168" />
            <path d="M104 178 L112 152" />
            <path d="M122 190 L146 196 L158 214" />
            <path d="M88 206 L118 200" />
          </g>
          <ellipse cx="292" cy="98" rx="34" ry="15" fill="#0a0d0c" opacity="0.85" />
          <ellipse cx="292" cy="95" rx="26" ry="10" fill="#050707" opacity="0.9" />
          <g>
            <rect x="52" y="140" width="128" height="86" fill="none" stroke="#2dd4bf" strokeWidth="2" strokeDasharray="7 5" rx="3" />
            <rect x="52" y="118" width="128" height="22" fill="#087e78" rx="3" />
            <text x="60" y="133" fill="#ffffff" fontSize="11.5" fontWeight="700" fontFamily="Inter, sans-serif">
              Alligator crack · 0.87
            </text>
            <rect x="248" y="72" width="96" height="48" fill="none" stroke="#f0b35e" strokeWidth="2" strokeDasharray="7 5" rx="3" />
            <rect x="248" y="50" width="76" height="22" fill="#a96516" rx="3" />
            <text x="256" y="65" fill="#ffffff" fontSize="11.5" fontWeight="700" fontFamily="Inter, sans-serif">
              Pothole · 0.81
            </text>
          </g>
          <g stroke="#ffffff" strokeWidth="2" opacity="0.35">
            <path d="M14 26 V14 H26" fill="none" />
            <path d="M374 14 H386 V26" fill="none" />
            <path d="M14 234 V246 H26" fill="none" />
            <path d="M374 246 H386 V234" fill="none" />
          </g>
        </svg>
        <span className="absolute right-3 top-3 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-bold tracking-wider text-white/90 backdrop-blur-sm">
          MODEL OUTPUT · ILLUSTRATION
        </span>
      </div>
      <p className="px-4 py-3 text-[11px] leading-relaxed text-white/50">
        An illustration of what the road-damage model returns — bounding
        boxes with confidence scores. Not a real report photo.
      </p>
    </div>
  );
}

const MODELS = [
  {
    name: 'Road Damage Detection',
    metric: '0.46',
    metricLabel: 'mAP50 · RDD2022 validation',
    text: 'YOLO11n trained on the RDD2022 dataset to spot longitudinal and transverse cracks, alligator cracking and potholes in a citizen photo.',
  },
  {
    name: 'Litter Detection',
    metric: '0.52',
    metricLabel: 'mAP50 · TACO validation',
    text: 'YOLO11n trained on the TACO litter dataset — bottles, cans, paper, plastic, cups and cartons — so garbage reports classify themselves.',
  },
] as const;

function AiSection() {
  return (
    <section id="ai" className="scroll-mt-24 bg-ink text-white">
      <div className="relative mx-auto w-full max-w-6xl overflow-hidden px-5 py-24 sm:px-8">
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.13]"
          style={{
            backgroundImage:
              'linear-gradient(#ffffff14 1px, transparent 1px), linear-gradient(90deg, #ffffff14 1px, transparent 1px)',
            backgroundSize: '44px 44px',
          }}
        />
        <div
          aria-hidden
          className="absolute -top-32 right-0 h-96 w-96 rounded-full bg-brand/20 blur-3xl"
        />
        <div className="relative">
          <div className="max-w-2xl">
            <EditorialHead dark eyebrow="The AI">
              Trained models, <Serif>honest</Serif> limits
            </EditorialHead>
            <Reveal delay={0.08}>
              <p className="mt-5 text-base leading-relaxed text-white/65">
                Two computer-vision models were genuinely trained for
                this project. Evaluating them on Islamabad photos is the
                next step — international dataset scores are a starting
                point, not a local accuracy claim.
              </p>
            </Reveal>
          </div>

          <div className="mt-12 grid items-start gap-8 lg:grid-cols-2">
            <Reveal className="lg:sticky lg:top-28">
              <DetectionVisual />
            </Reveal>
            <div>
              {MODELS.map((model, i) => (
                <Reveal key={model.name} delay={i * 0.12}>
                  <div className={`flex items-start justify-between gap-5 py-6 ${i > 0 ? 'border-t border-white/10' : 'pt-1'}`}>
                    <div>
                      <h3 className="text-lg font-bold">{model.name}</h3>
                      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-white/60">
                        {model.text}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-[3.4rem] font-extrabold leading-none text-brand">
                        {model.metric}
                      </p>
                      <p className="mt-1.5 text-[11px] font-medium leading-tight text-white/50">
                        {model.metricLabel}
                      </p>
                    </div>
                  </div>
                </Reveal>
              ))}
              <Reveal delay={0.15}>
                <div className="mt-2 rounded-2xl border border-brand/30 bg-brand/10 px-5 py-4">
                  <p className="text-sm font-bold text-white">
                    The AI suggests. Officers decide.
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-white/65">
                    A prediction is never presented as a conclusion — a
                    human officer reviews every report before it is
                    assigned.
                  </p>
                </div>
              </Reveal>
            </div>
          </div>

          <Reveal className="mt-10" delay={0.1}>
            <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.04] px-6 py-5 sm:flex-row sm:px-8">
              {['Photo uploaded', 'AI classifies', 'Department assigned', 'Officer reviews'].map(
                (step, i, arr) => (
                  <div key={step} className="flex items-center gap-4">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-xs font-bold">
                        {i + 1}
                      </span>
                      <span className="text-sm font-semibold">{step}</span>
                    </div>
                    {i < arr.length - 1 && (
                      <svg width="26" height="10" viewBox="0 0 26 10" className="hidden text-white/40 sm:block" aria-hidden>
                        <path d="M0 5h22M18 1l4 4-4 4" stroke="currentColor" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </div>
                ),
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------- Roles --------------------------------- */

const ROLES = [
  {
    title: 'Citizens',
    text: 'Report problems with photo evidence, follow every status change on a public timeline, and verify — or reopen — the resolution.',
    tag: 'Sign up free',
    icon: (
      <>
        <circle cx="12" cy="8" r="3.6" stroke="currentColor" strokeWidth="1.8" />
        <path d="M5 19c1.2-3 3.8-4.5 7-4.5s5.8 1.5 7 4.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </>
    ),
  },
  {
    title: 'Department officers',
    text: 'Work a single queue for your department: review AI suggestions, update complaint statuses, and answer to the public timeline.',
    tag: 'Accounts issued by admin',
    icon: (
      <>
        <rect x="5" y="4.5" width="14" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" />
        <path d="M9 4.5a3 3 0 0 1 6 0" stroke="currentColor" strokeWidth="1.8" />
        <path d="M9 11h6M9 15h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </>
    ),
  },
  {
    title: 'Administrators',
    text: 'Run the platform: departments, officer accounts, live-map oversight and the analytics that show which areas need attention.',
    tag: 'Platform control',
    icon: (
      <>
        <path d="M5 7h9M18 7h1M5 12h3M12 12h7M5 17h11M20 17h-1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="16" cy="7" r="2" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="10" cy="12" r="2" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="18" cy="17" r="2" stroke="currentColor" strokeWidth="1.8" />
      </>
    ),
  },
] as const;

function Roles() {
  return (
    <section id="roles" className="mx-auto w-full max-w-6xl scroll-mt-24 px-5 py-24 sm:px-8">
      <EditorialHead eyebrow="Who it's for">
        One platform, <Serif>three</Serif> points of view
      </EditorialHead>
      <Reveal className="mt-12" delay={0.08}>
        <div className="grid overflow-hidden rounded-3xl border border-line bg-white md:grid-cols-3 md:divide-x md:divide-line max-md:divide-y max-md:divide-line">
          {ROLES.map((role) => (
            <div key={role.title} className="flex flex-col p-8">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-tint text-brand">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
                  {role.icon}
                </svg>
              </span>
              <h3 className="mt-5 text-xl font-extrabold tracking-tight text-ink">
                {role.title}
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                {role.text}
              </p>
              <p className="mt-5 w-fit rounded-full bg-brand-tint px-3 py-1 text-xs font-semibold text-brand">
                {role.tag}
              </p>
            </div>
          ))}
        </div>
      </Reveal>
    </section>
  );
}

/* ------------------------------- CTA + footer ------------------------------- */

function CtaBand() {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 pb-24 sm:px-8">
      <Reveal>
        <div className="relative overflow-hidden rounded-3xl bg-ink px-6 py-16 text-white sm:px-12">
          <div
            aria-hidden
            className="absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                'linear-gradient(#ffffff14 1px, transparent 1px), linear-gradient(90deg, #ffffff14 1px, transparent 1px)',
              backgroundSize: '44px 44px',
            }}
          />
          <div
            aria-hidden
            className="absolute -left-20 top-0 h-80 w-80 rounded-full bg-brand/25 blur-3xl"
          />
          <div className="relative flex flex-wrap items-end justify-between gap-10">
            <div>
              <h2 className="text-[2.6rem] font-extrabold leading-[1.02] tracking-tight sm:text-6xl">
                Your street.
                <br />
                Your report.
                <br />
                <span className="font-display font-medium italic tracking-normal text-[#5ec4bb]">
                  Your verification.
                </span>
              </h2>
              <p className="mt-5 max-w-md text-base leading-relaxed text-white/70">
                The next pothole you pass could be fixed — if the right
                department hears about it and you can prove it happened.
              </p>
            </div>
            <div className="shrink-0">
              <Link
                to="/login"
                className="group inline-block rounded-xl bg-brand px-7 py-4 text-base font-semibold text-white shadow-[0_16px_32px_-12px_rgb(8_126_120/0.8)] transition-all hover:bg-brand-dark active:scale-[0.97]"
              >
                Create your free account
                <span className="ml-2 inline-block transition-transform group-hover:translate-x-1">→</span>
              </Link>
              <p className="mt-3.5 text-xs text-white/55">
                A minute to sign up — Google, email, or a one-time code.
              </p>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 pb-10 pt-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Brand light />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/65">
            A civic intelligence platform for Islamabad — citizens
            report, departments respond in the open, and resolutions are
            verified by the people who reported them.
          </p>
        </div>
        <nav aria-label="Platform">
          <p className="eyebrow text-white/50">Platform</p>
          <ul className="mt-4 space-y-2.5 text-sm font-medium text-white/80">
            <li><a className="transition-colors hover:text-white" href="#feed">Live feed</a></li>
            <li><a className="transition-colors hover:text-white" href="#how">How it works</a></li>
            <li><a className="transition-colors hover:text-white" href="#departments">Departments</a></li>
            <li><a className="transition-colors hover:text-white" href="#ai">The AI</a></li>
            <li><Link className="transition-colors hover:text-white" to="/login">Log in</Link></li>
            <li><Link className="transition-colors hover:text-white" to="/login">Sign up</Link></li>
          </ul>
        </nav>
        <div>
          <p className="eyebrow text-white/50">The project</p>
          <p className="mt-4 text-sm leading-relaxed text-white/65">
            CivicTrace is an individual BSCS semester project. It is a
            demonstration platform — not an official government service —
            and demonstration data is always labelled as simulated.
          </p>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-5 py-5 text-xs text-white/45 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>CivicTrace · Islamabad, Pakistan</p>
          <p>Map data © OpenStreetMap contributors · Tiles by OpenFreeMap</p>
        </div>
      </div>
      <div aria-hidden className="select-none overflow-hidden">
        <p className="translate-y-[16%] text-center text-[15.5vw] font-black leading-[0.78] tracking-tight text-white/[0.055]">
          CIVICTRACE
        </p>
      </div>
    </footer>
  );
}

/* --------------------------------- Page --------------------------------- */

export default function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-paper">
      <div className="grain-overlay" aria-hidden />
      <SiteHeader />
      <main>
        <Hero />
        <TickerBand />
        <LiveFeed />
        <HowItWorks />
        <Departments />
        <AiSection />
        <Roles />
        <CtaBand />
      </main>
      <SiteFooter />
    </div>
  );
}
