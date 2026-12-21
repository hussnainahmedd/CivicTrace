import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
  type Variants,
} from 'framer-motion';
import { useAuth } from '../../store/AuthContext';
import { wakeBackend } from '../../services/api';
import Brand from '../../components/common/Brand';
import { ArrowRelay, LetterRoll } from '../../components/common/micro';
/*
  Both maps are lazy: MapLibre is the heaviest dependency in the
  app, and the landing hero must paint before the map library
  arrives — the hero holds its space with a static placeholder
  meanwhile.
*/
const HeroMap = lazy(() => import('../../components/map/HeroMap'));
const MiniMapCard = lazy(
  () => import('../../components/map/MiniMapCard'),
);

/*
  Public site v4 — the Lumen port (owner-confirmed 2026-11-18),
  split into routed pages on the owner's direction (2026-12-01):
  the home page is the landing/front door, and How it works,
  Platform, Console, Departments, The AI and FAQ each live on
  their own page. Lumen (by Vantle, MIT) supplied the design
  language: a floating pill nav, a telemetry strip in the hero, a
  scroll-fill statement, a pinned three-stage story, a spotlight
  bento with live mini-UIs, a console mockup that tilts flat as
  you scroll, rolling counters over a giant backdrop word, an FAQ
  accordion and a giant footer wordmark. Everything is re-skinned
  to CivicTrace's light identity (paper, ink, teal, Bricolage
  poster type) and re-implemented in React + Framer Motion — Lumen's
  Three.js hero is replaced by what v3 established as ours: the
  live Islamabad map, full-bleed.
  Honest-data rules unchanged: no invented statistics, partners or
  testimonials; simulated content is labelled simulated.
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

export function Serif({ children }: { children: ReactNode }) {
  return (
    <span className="ct-pen font-display font-bold text-brand">
      {children}
    </span>
  );
}

export function EditorialHead({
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
        <span className="ct-brackets">{eyebrow}</span>
      </p>
      <h2
        className={`mt-3 font-display text-balance text-4xl font-extrabold leading-[1.04] tracking-tight sm:text-5xl ${
          dark ? 'text-white' : 'text-ink'
        }`}
      >
        {children}
      </h2>
    </Reveal>
  );
}

/* --------------------- Header (Lumen floating pill) --------------------- */

const NAV_LINKS = [
  { to: '/how-it-works', label: 'How it works' },
  { to: '/platform', label: 'Platform' },
  { to: '/console', label: 'Console' },
  { to: '/departments', label: 'Departments' },
  { to: '/ai', label: 'The AI' },
  { to: '/faq', label: 'FAQ' },
] as const;

export function SiteHeader() {
  const { user, loading } = useAuth();
  const signedIn = !loading && !!user;
  const { scrollY } = useScroll();
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useMotionValueEvent(scrollY, 'change', (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setHidden(y > prev && y > 560);
    setScrolled(y > 40);
  });

  return (
    <motion.header
      className="fixed inset-x-0 top-3 z-50 sm:top-4"
      initial={{ y: -70, opacity: 0 }}
      animate={{ y: hidden ? '-170%' : 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 30 }}
    >
      <div className="mx-auto w-full max-w-6xl px-3 sm:px-5">
        <div
          className={`flex items-center justify-between gap-3 rounded-2xl border py-2.5 pl-4 pr-2.5 backdrop-blur-xl transition-colors duration-300 ${
            scrolled
              ? 'border-line bg-paper/85 shadow-[0_18px_36px_-20px_rgb(23_43_58/0.35)]'
              : 'border-ink/10 bg-paper/70'
          }`}
        >
          <Link
            to="/"
            aria-label="CivicTrace home"
            className="shrink-0 [&_.eyebrow]:hidden min-[420px]:[&_.eyebrow]:block"
          >
            <Brand />
          </Link>

          <nav
            className="hidden items-center gap-1 text-sm font-medium text-muted lg:flex"
            aria-label="Pages"
          >
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                className={({ isActive }) =>
                  `ct-brackets ct-brackets-inset rounded-lg px-3.5 py-2 transition-colors hover:bg-brand-tint hover:text-ink ${
                    isActive
                      ? 'ct-brackets-active bg-brand-tint font-semibold text-ink'
                      : ''
                  }`
                }
                to={link.to}
              >
                <LetterRoll text={link.label} />
              </NavLink>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            {signedIn ? (
              <Link
                to="/dashboard"
                className="group rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgb(8_126_120/0.7)] transition-all hover:bg-brand-dark active:scale-[0.97]"
              >
                Open dashboard
                <ArrowRelay />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="ct-pen hidden rounded-full px-3.5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-brand-tint sm:block"
                >
                  Log in
                </Link>
                <Link
                  to="/login"
                  className="group rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgb(8_126_120/0.7)] transition-all hover:bg-brand-dark active:scale-[0.97]"
                >
                  Sign up
                  <ArrowRelay />
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </motion.header>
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
      className="absolute bottom-48 right-8 z-10 hidden w-[302px] lg:block xl:right-16"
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

const TELEMETRY = [
  { label: 'Live map', value: 'Islamabad', live: true },
  { label: 'Departments', value: '10 · one queue' },
  { label: 'AI models', value: '2 · trained for this' },
  { label: 'Public timeline', value: '7 steps' },
] as const;

function TelemetryStrip() {
  return (
    <motion.div
      variants={riseVariants}
      className="grid grid-cols-2 overflow-hidden rounded-[20px] border border-ink/10 bg-white/75 shadow-[0_24px_44px_-24px_rgb(23_43_58/0.4)] backdrop-blur-md lg:grid-cols-4"
    >
      {TELEMETRY.map((cell, i) => (
        <div
          key={cell.label}
          className={`px-5 py-4 ${i > 0 ? 'border-line max-lg:odd:border-l lg:border-l' : ''} ${
            i >= 2 ? 'max-lg:border-t max-lg:border-line' : ''
          }`}
        >
          <p className="flex items-center gap-2 text-xs font-medium text-muted">
            {'live' in cell && cell.live && (
              <span className="relative flex h-[7px] w-[7px]">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-70" />
                <span className="relative inline-flex h-[7px] w-[7px] rounded-full bg-brand" />
              </span>
            )}
            {cell.label}
          </p>
          <p className="mt-1 text-xl font-bold tracking-tight text-ink">
            {cell.value}
          </p>
        </div>
      ))}
    </motion.div>
  );
}

function Hero() {
  const { user, loading } = useAuth();
  const signedIn = !loading && !!user;

  return (
    <section className="relative flex min-h-svh flex-col overflow-hidden ct-grid-bg">
      {/* The map is the hero — full bleed, no card */}
      <div className="hero-map absolute inset-0">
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
            </div>
          }
        >
          <HeroMap />
        </Suspense>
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

      <div className="pointer-events-none absolute right-5 top-24 z-10 hidden items-center gap-2 rounded-full bg-ink/85 py-1.5 pl-2.5 pr-3 text-white backdrop-blur-sm sm:flex">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-75" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-brand" />
        </span>
        <p className="eyebrow text-white/90">Live map · Islamabad</p>
      </div>

      <TiltedReportCard />

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col px-5 pb-8 pt-32 sm:px-8 sm:pt-36">
        <motion.div variants={staggerVariants} initial="hidden" animate="show" className="max-w-2xl">
          <motion.div variants={riseVariants}>
            <Link
              to="/ai"
              className="group inline-flex w-fit items-center gap-2.5 rounded-full border border-ink/10 bg-white/70 py-1.5 pl-1.5 pr-3.5 text-[13px] font-medium text-ink/80 backdrop-blur-sm transition-colors hover:border-brand/40"
            >
              <span className="rounded-full bg-brand px-2.5 py-1 text-[11px] font-bold text-white">
                LIVE
              </span>
              AI analysis is connected — file a report and watch it work
              <ArrowRelay className="ct-arrow-flush text-brand" />
            </Link>
          </motion.div>
          <h1 className="mt-6 font-extrabold leading-[0.99] tracking-tight text-ink text-[3.35rem] sm:text-7xl lg:text-[5.3rem]">
            <LineReveal delay={0.25}>Make Islamabad</LineReveal>
            <LineReveal delay={0.37}>
              better,{' '}
              <span className="ct-pen font-display font-bold text-brand">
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
                className="group rounded-full bg-ink px-6 py-3.5 text-base font-semibold text-white shadow-[0_16px_32px_-12px_rgb(23_43_58/0.7)] transition-all hover:bg-navy active:scale-[0.97]"
              >
                Go to your dashboard
                <ArrowRelay />
              </Link>
            ) : (
              <Link
                to="/login"
                className="group rounded-full bg-ink px-6 py-3.5 text-base font-semibold text-white shadow-[0_16px_32px_-12px_rgb(23_43_58/0.7)] transition-all hover:bg-navy active:scale-[0.97]"
              >
                Report a problem
                <ArrowRelay />
              </Link>
            )}
            <Link
              to="/how-it-works"
              className="rounded-full border border-ink/15 bg-white/70 px-6 py-3.5 text-base font-semibold text-ink backdrop-blur-sm transition-all hover:bg-white active:scale-[0.97]"
            >
              How it works
            </Link>
          </motion.div>
        </motion.div>

        <div className="mt-auto pt-14">
          <motion.div variants={staggerVariants} initial="hidden" animate="show">
            <TelemetryStrip />
          </motion.div>
        </div>
      </div>

      <div
        aria-hidden
        className="absolute bottom-8 right-6 z-10 hidden items-center gap-3 text-ink/50 xl:flex"
      >
        <span className="eyebrow">Scroll</span>
        <span className="ct-cue-line" />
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

/* --------------------- Statement (scroll-fill text) --------------------- */

const STATEMENT_WORDS: { t: string; em?: boolean }[] =
  'A complaint nobody can see is a complaint that goes nowhere. So every report on CivicTrace is public — filed in the open, tracked in the open, verified by the citizen who filed it.'
    .split(' ')
    .map((t) => ({
      t,
      em: ['public', 'open,', 'verified'].includes(t),
    }));

function FillWord({
  progress,
  range,
  children,
  em,
}: {
  progress: MotionValue<number>;
  range: [number, number];
  children: ReactNode;
  em?: boolean;
}) {
  const opacity = useTransform(progress, range, [0.12, 1]);
  return (
    <motion.span
      style={{ opacity }}
      className={em ? 'font-display font-bold text-brand' : undefined}
    >
      {children}{' '}
    </motion.span>
  );
}

function Statement() {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 0.85', 'end 0.5'],
  });
  const n = STATEMENT_WORDS.length;

  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-32 sm:px-8 sm:py-40">
      <Reveal>
        <p className="eyebrow flex items-center gap-2.5 text-brand">
          <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden />
          Why CivicTrace exists
        </p>
      </Reveal>
      <div ref={ref} className="mt-8 max-w-4xl">
        <p className="text-[clamp(1.85rem,4.4vw,3.5rem)] font-bold leading-[1.12] tracking-tight text-ink">
          {reduceMotion
            ? STATEMENT_WORDS.map((w, i) => (
                <span
                  key={i}
                  className={w.em ? 'font-display font-bold text-brand' : undefined}
                >
                  {w.t}{' '}
                </span>
              ))
            : STATEMENT_WORDS.map((w, i) => (
                <FillWord key={i} progress={scrollYProgress} range={[i / n, (i + 1) / n]} em={w.em}>
                  {w.t}
                </FillWord>
              ))}
        </p>
      </div>
    </section>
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

export function LiveFeed() {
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
    <section id="feed" className="mx-auto w-full max-w-6xl scroll-mt-24 px-5 pb-24 pt-4 sm:px-8">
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
              <span className="ct-stamp mr-2 align-middle text-status-amber">
                Simulated
              </span>
              Simulated feed — real reports appear here once citizens
              start filing.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* --------------------- Story (pinned 3-stage scroll) --------------------- */

function ReportMock() {
  return (
    <div aria-hidden className="w-full rounded-xl border border-line bg-paper p-3">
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
    <div aria-hidden className="w-full rounded-xl border border-line bg-paper p-3.5">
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
    <div aria-hidden className="flex w-full items-center gap-3 rounded-xl border border-line bg-paper p-3.5">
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

const STORY_STAGES = [
  {
    n: '01',
    title: (
      <>
        Report it <Serif>once.</Serif>
      </>
    ),
    text: 'Drop a pin on the real map, add a photo and a few words. The AI reads your photo and suggests the category and department before you even submit.',
    chips: ['Photo evidence', 'Real map pin', 'AI suggestion'],
    mock: <ReportMock />,
  },
  {
    n: '02',
    title: (
      <>
        Track it <Serif>in the open.</Serif>
      </>
    ),
    text: 'Your complaint travels a public seven-step timeline — submitted, analysed, reviewed, assigned, in progress. Every department update lands on it, where anyone can check.',
    chips: ['Public timeline', 'Department updates', 'No office visits'],
    mock: <TrackMock />,
  },
  {
    n: '03',
    title: (
      <>
        Verify it <Serif>yourself.</Serif>
      </>
    ),
    text: 'When the department marks it resolved, you get the final say. Confirm the fix — or reopen the complaint if the work is not real. The timeline never forgets.',
    chips: ['Citizen verification', 'Reopen if not fixed', 'Permanent record'],
    mock: <VerifyMock />,
  },
] as const;

export function StorySection() {
  const reduceMotion = useReducedMotion();
  const outerRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const { scrollYProgress } = useScroll({
    target: outerRef,
    offset: ['start start', 'end end'],
  });
  const railScale = useSpring(scrollYProgress, { stiffness: 120, damping: 26 });

  useMotionValueEvent(scrollYProgress, 'change', (v) => {
    setActive(v < 0.36 ? 0 : v < 0.7 ? 1 : 2);
  });

  if (reduceMotion) {
    return (
      <section id="how" className="scroll-mt-24 border-y border-line bg-white">
        <div className="mx-auto w-full max-w-6xl px-5 py-24 sm:px-8">
          <EditorialHead eyebrow="How it works">
            From a photo to <Serif>proof.</Serif>
          </EditorialHead>
          <div className="mt-12 grid gap-10 lg:grid-cols-3">
            {STORY_STAGES.map((stage) => (
              <div key={stage.n}>
                <p className="text-sm font-bold text-brand">{stage.n}</p>
                <h3 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-ink">
                  {stage.title}
                </h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted">{stage.text}</p>
                <div className="mt-5">{stage.mock}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  const stage = STORY_STAGES[active];

  return (
    <section id="how" className="scroll-mt-24 border-y border-line bg-white">
      <div ref={outerRef} className="relative h-[340vh]">
        <div className="sticky top-0 flex min-h-screen items-center overflow-hidden py-24">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-2 lg:gap-16">
            <div>
              <EditorialHead eyebrow="How it works">
                From a photo to <Serif>proof.</Serif>
              </EditorialHead>
              <div className="relative mt-10 min-h-[300px] sm:min-h-[280px]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={active}
                    initial={{ opacity: 0, y: 34, filter: 'blur(6px)' }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, y: -24, filter: 'blur(6px)' }}
                    transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
                  >
                    <p className="text-sm font-bold tracking-wide text-brand">
                      {stage.n} / {['Report', 'Track', 'Verify'][active]}
                    </p>
                    <h3 className="mt-3 font-display text-4xl font-extrabold leading-[1.02] tracking-tight text-ink sm:text-5xl">
                      {stage.title}
                    </h3>
                    <p className="mt-4 max-w-md text-base leading-relaxed text-muted">
                      {stage.text}
                    </p>
                    <div className="mt-6 flex flex-wrap gap-2">
                      {stage.chips.map((chip) => (
                        <span
                          key={chip}
                          className="inline-flex items-center gap-2 rounded-full border border-line bg-paper px-3 py-1.5 text-[13px] font-medium text-ink/75"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden />
                          {chip}
                        </span>
                      ))}
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
              <div className="mt-4 flex items-center gap-4 text-[13px] font-semibold tabular-nums text-muted" aria-hidden>
                <span className="text-brand">0{active + 1}</span>
                <span className="relative h-[2px] w-40 overflow-hidden rounded bg-line">
                  <motion.span
                    className="absolute inset-0 origin-left bg-brand"
                    style={{ scaleX: railScale }}
                  />
                </span>
                <span>03</span>
              </div>
            </div>

            <div className="relative">
              <AnimatePresence mode="wait">
                <motion.div
                  key={active}
                  initial={{ opacity: 0, y: 40, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -30, scale: 0.98 }}
                  transition={{ duration: 0.5, ease: [0.2, 0.8, 0.2, 1] }}
                  className="flex min-h-[320px] items-center rounded-[28px] border border-line bg-paper p-6 shadow-[0_34px_64px_-30px_rgb(23_43_58/0.35)] sm:p-8"
                >
                  {stage.mock}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* --------------------------- Bento (platform) --------------------------- */

function onSpot(e: ReactPointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--x', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--y', `${e.clientY - r.top}px`);
}

const cellBase =
  'spot-cell ct-trace ct-lift-tilt relative flex flex-col gap-5 overflow-hidden rounded-[20px] border border-line bg-white p-6 hover:border-brand/40 sm:p-7';

function RouterDiagram() {
  const wires = [
    'M76 32 C 110 32, 105 90, 128 90',
    'M76 90 L 128 90',
    'M76 148 C 110 148, 105 90, 128 90',
    'M172 90 C 195 90, 190 32, 224 32',
    'M172 90 L 224 90',
    'M172 90 C 195 90, 190 148, 224 148',
  ];
  const left = ['Pothole', 'Litter', 'Streetlight'];
  const right = ['Roads', 'Waste', 'Electrical'];
  return (
    <div aria-hidden className="relative flex-1 rounded-xl border border-line bg-paper p-2">
      <svg viewBox="0 0 300 180" className="h-full w-full">
        {wires.map((d, i) => (
          <path key={i} d={d} fill="none" stroke="rgb(23 43 58 / 0.18)" strokeWidth="1.4" strokeDasharray="3 4" />
        ))}
        {left.map((label, i) => (
          <g key={label}>
            <rect x="10" y={20 + i * 58} width="66" height="24" rx="7" fill="#ffffff" stroke="#e2e9e8" />
            <text x="43" y={36 + i * 58} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#172b3a">
              {label}
            </text>
          </g>
        ))}
        {right.map((label, i) => (
          <g key={label}>
            <rect x="224" y={20 + i * 58} width="66" height="24" rx="7" fill="#ffffff" stroke="#e2e9e8" />
            <text x="257" y={36 + i * 58} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#172b3a">
              {label}
            </text>
          </g>
        ))}
        <rect x="128" y="70" width="44" height="40" rx="10" fill="#e6f4f1" stroke="rgb(8 126 120 / 0.5)" />
        <path
          d="M150 79a5.5 5.5 0 0 1 5.5 5.5c0 4.1-5.5 10.5-5.5 10.5s-5.5-6.4-5.5-10.5A5.5 5.5 0 0 1 150 79z"
          fill="#087e78"
        />
        <circle cx="150" cy="84.5" r="2" fill="#ffffff" />
        {wires.map((d, i) => (
          <circle key={`dot-${i}`} r="3" fill="#087e78">
            <animateMotion dur="2.6s" repeatCount="indefinite" begin={`${i * 0.45}s`} path={d} />
          </circle>
        ))}
      </svg>
    </div>
  );
}

export function Bento() {
  return (
    <section id="platform" className="mx-auto w-full max-w-6xl scroll-mt-24 px-5 py-24 sm:px-8 sm:py-28">
      <Reveal>
        <div className="mb-12 grid items-end gap-6 lg:grid-cols-[1.25fr_1fr] lg:gap-10">
          <h2 className="font-display text-balance text-4xl font-extrabold leading-[1.04] tracking-tight text-ink sm:text-5xl">
            Everything between a photo and <Serif>a fixed street.</Serif>
          </h2>
          <p className="max-w-md text-base leading-relaxed text-muted lg:justify-self-end">
            A live map, two trained models, one queue per department and a
            timeline nobody can quietly edit. This is the machinery behind
            every public timeline.
          </p>
        </div>
      </Reveal>

      <div className="grid gap-3.5 lg:grid-cols-6">
        {/* Live map — the wide cell */}
        <article onPointerMove={onSpot} className={`${cellBase} lg:col-span-4`}>
          <div className="relative z-[1]">
            <Suspense
              fallback={
                <div
                  aria-hidden
                  className="relative h-44 w-full overflow-hidden rounded-2xl border border-line bg-navy sm:h-48"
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
              <MiniMapCard />
            </Suspense>
          </div>
          <div className="relative z-[1] mt-auto">
            <h3 className="text-xl font-bold tracking-tight text-ink">A real map, not a picture of one</h3>
            <p className="mt-1.5 max-w-[52ch] text-sm leading-relaxed text-muted">
              Reports are pinned on live OpenStreetMap data — the same map
              citizens file on and officers work from. Your street, your
              pin, no abstractions.
            </p>
          </div>
        </article>

        {/* AI ring */}
        <article onPointerMove={onSpot} className={`${cellBase} lg:col-span-2`}>
          <div className="relative z-[1] grid flex-1 place-items-center py-2">
            <div className="relative h-[150px] w-[150px]">
              <svg viewBox="0 0 160 160" className="h-full w-full -rotate-90">
                <circle cx="80" cy="80" r="70" fill="none" stroke="#e2e9e8" strokeWidth="10" />
                <motion.circle
                  cx="80"
                  cy="80"
                  r="70"
                  fill="none"
                  stroke="#087e78"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray="440"
                  initial={{ strokeDashoffset: 440 }}
                  whileInView={{ strokeDashoffset: 440 * (1 - 0.52) }}
                  viewport={{ once: true, margin: '-60px' }}
                  transition={{ duration: 1.8, ease: [0.16, 1, 0.3, 1] }}
                />
              </svg>
              <div className="absolute inset-0 grid place-items-center text-center">
                <div>
                  <p className="text-[28px] font-extrabold leading-none tracking-tight text-ink">0.52</p>
                  <p className="mt-1 text-[11px] font-medium text-muted">mAP50 score</p>
                </div>
              </div>
            </div>
          </div>
          <div className="relative z-[1]">
            <h3 className="text-xl font-bold tracking-tight text-ink">The litter model</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              YOLO11n trained on the TACO dataset — bottles, cans, paper,
              plastic, cups and cartons.
            </p>
          </div>
        </article>

        {/* Router */}
        <article onPointerMove={onSpot} className={`${cellBase} lg:col-span-2`}>
          <div className="relative z-[1] flex flex-1 flex-col">
            <RouterDiagram />
          </div>
          <div className="relative z-[1]">
            <h3 className="text-xl font-bold tracking-tight text-ink">Routed automatically</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              The category picks the department; the officer can always
              correct it.
            </p>
          </div>
        </article>

        {/* Lifecycle */}
        <article onPointerMove={onSpot} className={`${cellBase} lg:col-span-2`}>
          <div className="relative z-[1] flex-1 rounded-xl border border-line bg-paper p-4">
            <ol className="space-y-2">
              {['Submitted', 'AI Analysed', 'Reviewed', 'Assigned', 'In Progress', 'Resolved', 'Verified'].map(
                (step, i) => (
                  <li key={step} className="flex items-center gap-2.5 text-[12.5px]">
                    <motion.span
                      initial={{ scale: 0 }}
                      whileInView={{ scale: 1 }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.15 + i * 0.12, type: 'spring', stiffness: 300, damping: 18 }}
                      className={`h-2 w-2 shrink-0 rounded-full ${i < 4 ? 'bg-brand' : i === 4 ? 'bg-status-amber' : 'bg-line'}`}
                    />
                    <span className={i <= 4 ? 'font-semibold text-ink' : 'text-muted'}>{step}</span>
                    {i === 4 && (
                      <span className="ml-auto rounded-full bg-[#f6ead3] px-2 py-0.5 text-[10px] font-bold text-status-amber">
                        YOU ARE HERE
                      </span>
                    )}
                  </li>
                ),
              )}
            </ol>
          </div>
          <div className="relative z-[1]">
            <h3 className="text-xl font-bold tracking-tight text-ink">One public road</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Seven steps, the same for every complaint — and the last one
              belongs to the citizen.
            </p>
          </div>
        </article>

        {/* Toggles */}
        <article onPointerMove={onSpot} className={`${cellBase} lg:col-span-2`}>
          <div className="relative z-[1] flex-1 rounded-xl border border-line bg-paper px-4 py-2">
            {[
              ['Public timeline', true],
              ['Officer reviews every AI suggestion', true],
              ['Reports need an account', true],
            ].map(([label, on]) => (
              <div key={label as string} className="flex items-center justify-between gap-3 border-b border-line py-3 text-sm font-medium text-ink last:border-0">
                <span>{label}</span>
                <span
                  aria-hidden
                  className={`relative h-[22px] w-[38px] shrink-0 rounded-full ${on ? 'bg-brand' : 'bg-line'}`}
                >
                  <span
                    className={`absolute top-[3px] h-4 w-4 rounded-full bg-white shadow ${on ? 'left-[19px]' : 'left-[3px]'}`}
                  />
                </span>
              </div>
            ))}
          </div>
          <div className="relative z-[1]">
            <h3 className="text-xl font-bold tracking-tight text-ink">Open by design</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">
              Accountability isn't a feature here. It's the default state.
            </p>
          </div>
        </article>

        {/* Confidence meter */}
        <article onPointerMove={onSpot} className={`${cellBase} lg:col-span-6`}>
          <div className="relative z-[1] grid items-center gap-6 lg:grid-cols-[1fr_1.2fr]">
            <div>
              <h3 className="text-xl font-bold tracking-tight text-ink">
                AI suggests. The score shows. <span className="text-brand">Officers decide.</span>
              </h3>
              <p className="mt-1.5 max-w-[46ch] text-sm leading-relaxed text-muted">
                From a real test on this platform: the litter model read a
                road photo and suggested "Paper" at 70%. The score travelled
                with the suggestion — and the report stayed with Roads,
                because a human reviewed it.
              </p>
            </div>
            <div className="rounded-xl border border-line bg-paper p-5">
              <div className="flex items-baseline justify-between">
                <p className="text-sm font-semibold text-ink">
                  Suggestion · Paper <span className="font-medium text-muted">(litter model)</span>
                </p>
                <p className="font-mono text-2xl font-extrabold tracking-tight text-ink">70%</p>
              </div>
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-line">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-brand to-[#5ec4bb]"
                  initial={{ width: '0%' }}
                  whileInView={{ width: '70%' }}
                  viewport={{ once: true, margin: '-60px' }}
                  transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>
              <div className="mt-4 space-y-1.5 text-[13px] text-muted">
                <p className="flex justify-between"><span>Suggested department</span><span className="font-semibold text-ink">Waste Management</span></p>
                <p className="flex justify-between"><span>Filed under</span><span className="font-semibold text-ink">Roads & Infrastructure</span></p>
                <p className="flex justify-between"><span>Officer decision</span><span className="font-semibold text-brand">Kept with Roads</span></p>
              </div>
            </div>
          </div>
        </article>
      </div>
    </section>
  );
}

/* ------------------------- Console (officer queue) ------------------------- */

export function ConsoleSection() {
  const stageRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ['start end', 'start 0.28'],
  });
  const rotateX = useTransform(scrollYProgress, [0, 1], [26, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [0.93, 1]);
  const y = useTransform(scrollYProgress, [0, 1], [56, 0]);

  const rows = [
    { title: 'Damage of road', status: 'AI Analysed', category: 'Road damage', area: 'E-11/3' },
    { title: 'Pothole AI Test', status: 'AI Analysed', category: 'Road damage', area: 'E-11' },
  ];

  return (
    <section id="console" className="relative scroll-mt-24 overflow-hidden border-y border-line bg-white">
      <div
        aria-hidden
        className="absolute left-1/2 top-[36%] h-[480px] w-[min(1000px,90vw)] -translate-x-1/2 rounded-full bg-brand/10 blur-3xl"
      />
      <div className="relative mx-auto w-full max-w-6xl px-5 py-24 sm:px-8 sm:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <Reveal>
            <p className="eyebrow flex items-center justify-center gap-2.5 text-brand">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden />
              The officer console
            </p>
            <h2 className="mt-3 font-display text-balance text-4xl font-extrabold leading-[1.04] tracking-tight text-ink sm:text-5xl">
              One queue. <Serif>Your department only.</Serif>
            </h2>
            <p className="mx-auto mt-5 max-w-lg text-base leading-relaxed text-muted">
              Officers sign in to a queue scoped to their department —
              nothing else leaks in. AI suggestions wait there for a human
              decision.
            </p>
          </Reveal>
        </div>

        <div ref={stageRef} className="relative mt-14" style={{ perspective: 1600 }}>
          <motion.div
            style={{ rotateX, scale, y, transformOrigin: '50% 0%' }}
            className="relative overflow-hidden rounded-2xl border border-line bg-white shadow-[0_50px_110px_-40px_rgb(23_43_58/0.45)]"
          >
            {/* Browser chrome */}
            <div className="flex items-center gap-2 border-b border-line bg-paper px-4 py-3">
              <span className="h-[11px] w-[11px] rounded-full bg-line" />
              <span className="h-[11px] w-[11px] rounded-full bg-line" />
              <span className="h-[11px] w-[11px] rounded-full bg-line" />
              <span className="mx-auto flex items-center gap-1.5 rounded-lg bg-white px-4 py-1.5 text-xs font-medium text-muted">
                <svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                  <rect x="3" y="7" width="10" height="7" rx="1.5" />
                  <path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2" />
                </svg>
                civictrace-taupe.vercel.app/officer
              </span>
              <span className="w-14" aria-hidden />
            </div>

            <div className="grid md:grid-cols-[210px_1fr]">
              {/* Sidebar */}
              <aside className="hidden flex-col gap-0.5 border-r border-line p-4 text-[13px] text-muted md:flex">
                <div className="flex items-center gap-2.5 px-2 pb-4 font-bold text-ink">
                  <span className="flex h-[22px] w-[22px] items-center justify-center rounded-md bg-brand text-white">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                      <path d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7z" />
                    </svg>
                  </span>
                  CivicTrace
                </div>
                <span className="rounded-lg bg-brand-tint px-2.5 py-2 font-semibold text-ink">Queue</span>
                <span className="rounded-lg px-2.5 py-2">Resolved</span>
                <span className="rounded-lg px-2.5 py-2">Department stats</span>
                <div className="my-3 h-px bg-line" />
                <p className="px-2.5 pb-1.5 text-[11px] font-bold tracking-wider text-muted/70">MY DEPARTMENT</p>
                <span className="flex items-center gap-2 rounded-lg px-2.5 py-2 font-semibold text-ink">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand" /> Roads & Infrastructure
                </span>
              </aside>

              {/* Main */}
              <div className="grid content-start gap-4 p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-lg font-bold tracking-tight text-ink">
                    Roads & Infrastructure <span className="ml-1 text-[13px] font-medium text-muted">Department queue</span>
                  </h3>
                  <div className="flex gap-1 rounded-lg border border-line bg-paper p-1 text-xs font-medium">
                    <span className="rounded-md px-2.5 py-1.5 text-muted">All</span>
                    <span className="rounded-md bg-white px-2.5 py-1.5 font-semibold text-ink shadow-sm">Needs action</span>
                    <span className="rounded-md px-2.5 py-1.5 text-muted">In progress</span>
                    <span className="rounded-md px-2.5 py-1.5 text-muted">Resolved</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  {[
                    ['Total reports', '2'],
                    ['Needs action', '2'],
                    ['In progress', '0'],
                    ['Resolved', '0'],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-xl border border-line bg-paper/60 px-4 py-3.5">
                      <p className="text-xs font-medium text-muted">{label}</p>
                      <p className="mt-1 font-mono text-2xl font-extrabold tracking-tight text-ink">{value}</p>
                    </div>
                  ))}
                </div>

                <div className="overflow-hidden rounded-xl border border-line text-[13px]">
                  <div className="grid grid-cols-[1.6fr_1fr_1fr_0.7fr] gap-3 border-b border-line bg-paper/70 px-4 py-2.5 text-xs font-semibold text-muted">
                    <span>Complaint</span><span>Status</span><span>Category</span><span>Area</span>
                  </div>
                  {rows.map((row) => (
                    <div key={row.title} className="grid grid-cols-[1.6fr_1fr_1fr_0.7fr] items-center gap-3 border-b border-line px-4 py-3 last:border-0">
                      <span className="font-semibold text-ink">{row.title}</span>
                      <span>
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-tint px-2.5 py-1 text-[11px] font-bold text-brand">
                          <span className="h-1.5 w-1.5 rounded-full bg-brand" />
                          {row.status}
                        </span>
                      </span>
                      <span className="text-muted">{row.category}</span>
                      <span className="text-muted">{row.area}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 h-[30%] bg-gradient-to-t from-white to-transparent" />
          </motion.div>

          {/* Floating cards */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 12 }}
            whileInView={{ opacity: 1, scale: 1, y: 0 }}
            viewport={{ once: true, margin: '-120px' }}
            transition={{ delay: 0.35, type: 'spring', stiffness: 200, damping: 20 }}
            className="absolute -left-4 top-[16%] z-10 hidden items-center gap-3 rounded-2xl border border-line bg-white/90 py-3 pl-3 pr-4 shadow-[0_24px_44px_-18px_rgb(23_43_58/0.45)] backdrop-blur-md lg:flex"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-brand-tint text-brand">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path d="M5 13l4 4L19 7" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span>
              <span className="block text-[13px] font-bold text-ink">Scoped by department</span>
              <span className="block text-xs text-muted">Row-level security, enforced in the database</span>
            </span>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 12 }}
            whileInView={{ opacity: 1, scale: 1, y: 0 }}
            viewport={{ once: true, margin: '-120px' }}
            transition={{ delay: 0.55, type: 'spring', stiffness: 200, damping: 20 }}
            className="absolute -right-4 top-[46%] z-10 hidden items-center gap-3 rounded-2xl border border-line bg-white/90 py-3 pl-3 pr-4 shadow-[0_24px_44px_-18px_rgb(23_43_58/0.45)] backdrop-blur-md lg:flex"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#f6ead3] text-status-amber">
              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" strokeLinecap="round" />
              </svg>
            </span>
            <span>
              <span className="block text-[13px] font-bold text-ink">AI suggestion ready</span>
              <span className="block text-xs text-muted">Confidence shown · officer decides</span>
            </span>
          </motion.div>
        </div>

        <Reveal className="mt-8 text-center" delay={0.1}>
          <p className="text-xs text-muted">
            Shown with this project's own test reports — the two complaints
            filed while testing the queue live.
          </p>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------- Stats band ------------------------------- */

function Counter({ to }: { to: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!inView || !ref.current) return;
    if (reduceMotion) {
      ref.current.textContent = String(to);
      return;
    }
    const controls = animate(0, to, {
      duration: 1.6,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = String(Math.round(v));
      },
    });
    return () => controls.stop();
  }, [inView, to, reduceMotion]);

  return <span ref={ref}>0</span>;
}

export function StatsBand() {
  const stats = [
    { value: 10, label: 'departments share one public queue' },
    { value: 7, label: 'lifecycle steps, every one of them public' },
    { value: 2, label: 'AI models trained for this project' },
    { value: 3, label: 'ways to sign in — Google, password, code' },
  ];
  return (
    <section className="relative overflow-hidden border-b border-line bg-white">
      <p
        aria-hidden
        className="text-outline-ink pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 select-none whitespace-nowrap text-[24vw] font-black leading-none opacity-[0.05]"
      >
        PUBLIC
      </p>
      <div className="relative mx-auto grid w-full max-w-6xl grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, i) => (
          <div
            key={stat.label}
            className={`px-6 py-12 sm:px-8 ${i > 0 ? 'border-line max-lg:odd:border-l lg:border-l' : ''} ${
              i >= 2 ? 'max-lg:border-t max-lg:border-line' : ''
            }`}
          >
            <p className="font-mono text-5xl font-extrabold tracking-tight text-ink sm:text-6xl">
              <Counter to={stat.value} />
            </p>
            <p className="mt-2.5 max-w-[22ch] text-sm leading-relaxed text-muted">
              {stat.label}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------ Departments ------------------------------ */

export function Departments() {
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
            These ten departments share one public queue.
          </p>
        </Reveal>
      </div>

      <div className="mt-12 grid gap-x-16 lg:grid-cols-2">
        {DEPARTMENTS.map((dept, i) => (
          <Reveal key={dept.name} delay={(i % 2) * 0.05}>
            <div className="group flex items-center gap-4 border-b border-line px-1 py-[1.15rem] transition-all duration-300 hover:bg-brand-tint/35 hover:pl-3">
              <span className="ct-square-fill grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-brand/30 text-xs font-bold tracking-widest text-brand">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3 className="text-[1.05rem] font-bold leading-snug text-ink">
                {dept.name}
              </h3>
              <p className="ml-auto hidden text-right text-[13px] text-muted md:block">
                {dept.scope}
              </p>
              <span className="shrink-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                <ArrowRelay className="ct-arrow-flush text-brand" />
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
            <text x="60" y="133" fill="#ffffff" fontSize="11.5" fontWeight="700" fontFamily="'Public Sans', sans-serif">
              Alligator crack · 0.87
            </text>
            <rect x="248" y="72" width="96" height="48" fill="none" stroke="#f0b35e" strokeWidth="2" strokeDasharray="7 5" rx="3" />
            <rect x="248" y="50" width="76" height="22" fill="#a96516" rx="3" />
            <text x="256" y="65" fill="#ffffff" fontSize="11.5" fontWeight="700" fontFamily="'Public Sans', sans-serif">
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

export function AiSection() {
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

export function Roles() {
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

/* ---------------------------------- FAQ ---------------------------------- */

const FAQS = [
  {
    q: 'Is CivicTrace an official government service?',
    a: 'No. CivicTrace is an independent civic platform for Islamabad — not a government service. Its departments are CivicTrace\u2019s own routing, not official government bodies, and anything simulated on this site is labelled as simulated.',
  },
  {
    q: 'What happens after I file a report?',
    a: 'It lands in the responsible department\u2019s queue and starts moving along a public timeline: Submitted \u2192 AI Analysed \u2192 Reviewed \u2192 Assigned \u2192 In Progress \u2192 Resolved \u2192 Verified. The last step is yours — a report only closes when the citizen who filed it confirms the fix.',
  },
  {
    q: 'What does the AI actually do?',
    a: 'Two YOLO11n models were trained for this project — one for road damage, one for litter. They read your photo and suggest a category and department, with a confidence score attached. An officer reviews every suggestion; the AI never makes the final call.',
  },
  {
    q: 'Who can see my report and my photo?',
    a: 'Statuses and timelines are public by design — that visibility is the accountability. Photos are kept in private storage and served through signed links, and your account details are never displayed publicly.',
  },
  {
    q: 'How do officers get accounts?',
    a: 'Officer accounts are issued by an administrator with a department attached — they are not created publicly. An officer signs in with that email and password and sees only their own department\u2019s queue.',
  },
  {
    q: 'Can I report without an account?',
    a: 'No — accounts keep reports accountable and let you verify the fix at the end. Signing up takes a minute: Google, email with a password, or a one-time email code. Phone sign-in is built and waiting on an SMS provider that works in Pakistan.',
  },
] as const;

export function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <section id="faq" className="scroll-mt-24 border-t border-line bg-white">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-24 sm:px-8 lg:grid-cols-[1fr_1.5fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <EditorialHead eyebrow="Questions">
            The things people <Serif>ask first.</Serif>
          </EditorialHead>
          <Reveal delay={0.08}>
            <p className="mt-5 max-w-sm text-base leading-relaxed text-muted">
              Straight answers — including whether this is a government
              service, and what the AI can and can’t do.
            </p>
          </Reveal>
        </div>
        <Reveal delay={0.05}>
          <div>
            {FAQS.map((item, i) => {
              const isOpen = open === i;
              return (
                <div key={item.q} className={`border-b border-line ${i === 0 ? 'border-t' : ''}`}>
                  <button
                    className="flex w-full items-center justify-between gap-5 py-6 text-left"
                    aria-expanded={isOpen}
                    onClick={() => setOpen(isOpen ? -1 : i)}
                  >
                    <span className="text-[17px] font-bold tracking-tight text-ink sm:text-lg">
                      {item.q}
                    </span>
                    <span
                      aria-hidden
                      className={`ct-plus-cross relative h-7 w-7 shrink-0 rounded-full border ${
                        isOpen ? 'border-brand bg-brand' : 'border-line bg-white'
                      }`}
                    >
                      <span className={`absolute left-1/2 top-1/2 h-[1.5px] w-[11px] -translate-x-1/2 -translate-y-1/2 ${isOpen ? 'bg-white' : 'bg-ink'}`} />
                      <span
                        className={`absolute left-1/2 top-1/2 h-[1.5px] w-[11px] -translate-x-1/2 -translate-y-1/2 rotate-90 ${
                          isOpen ? 'bg-white' : 'bg-ink'
                        }`}
                      />
                    </span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="max-w-[62ch] pb-7 pr-8 text-[15px] leading-relaxed text-muted">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------ Explore pages ------------------------------ */

const EXPLORE_PAGES = [
  {
    to: '/how-it-works',
    title: 'How it works',
    text: 'Report, track, verify — the citizen journey from a photo to proof.',
  },
  {
    to: '/platform',
    title: 'Platform',
    text: 'The live map, routing, public timeline and accountability machinery.',
  },
  {
    to: '/console',
    title: 'Console',
    text: 'The officer queue: department-scoped work, with AI suggestions waiting for a human decision.',
  },
  {
    to: '/departments',
    title: 'Departments',
    text: 'Ten proposed departments, one public queue — every report routed to who fixes it.',
  },
  {
    to: '/ai',
    title: 'The AI',
    text: 'Two trained models, their real metrics, and the limits stated plainly.',
  },
  {
    to: '/faq',
    title: 'FAQ',
    text: 'Straight answers, including what CivicTrace is and what it is not.',
  },
  {
    to: '/map',
    title: 'Live map',
    text: 'Every report as a pin on the real Islamabad map — location and status only.',
  },
] as const;

function ExplorePages() {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-24 sm:px-8 sm:py-28">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <EditorialHead eyebrow="Explore CivicTrace">
          One platform.
          <br />
          <Serif>Seven clear pages.</Serif>
        </EditorialHead>
        <Reveal delay={0.1}>
          <p className="max-w-sm text-base leading-relaxed text-muted">
            The home page stays the front door. Each part of CivicTrace now
            has its own page, so citizens, officers and evaluators can go
            straight to what they need.
          </p>
        </Reveal>
      </div>

      <div className="mt-12 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {EXPLORE_PAGES.map((page, i) => (
          <Reveal key={page.to} delay={i * 0.05}>
            <Link
              to={page.to}
              className="group ct-trace ct-lift-tilt flex h-full flex-col rounded-3xl border border-line bg-white p-6 shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)] hover:border-brand/40 hover:shadow-[0_28px_48px_-28px_rgb(23_43_58/0.4)]"
            >
              <span className="text-xs font-bold tracking-widest text-brand">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="mt-3 text-xl font-extrabold tracking-tight text-ink">
                {page.title}
              </span>
              <span className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                {page.text}
              </span>
              <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-brand">
                Open page
                <ArrowRelay className="ct-arrow-flush" />
              </span>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------- CTA + footer ------------------------------- */

export function CtaBand() {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-24 sm:px-8">
      <Reveal>
        <div className="relative overflow-hidden rounded-[28px] bg-ink px-6 py-16 text-white sm:px-12 sm:py-20">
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
              <h2 className="font-display text-[2.6rem] font-extrabold leading-[1.02] tracking-tight sm:text-6xl">
                Your street.
                <br />
                Your report.
                <br />
                <span className="font-display font-bold text-[#5ec4bb]">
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
                className="group inline-block rounded-full bg-brand px-7 py-4 text-base font-semibold text-white shadow-[0_16px_32px_-12px_rgb(8_126_120/0.8)] transition-all hover:bg-brand-dark active:scale-[0.97]"
              >
                Create your free account
                <ArrowRelay />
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

export function SiteFooter() {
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
          <p className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1.5 text-xs font-medium text-white/70">
            <span className="relative flex h-[7px] w-[7px]">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-70" />
              <span className="relative inline-flex h-[7px] w-[7px] rounded-full bg-brand" />
            </span>
            Landing design language ported from Lumen by Vantle (MIT)
          </p>
        </div>
        <nav aria-label="Platform">
          <p className="eyebrow text-white/50">Platform</p>
          <ul className="mt-4 space-y-2.5 text-sm font-medium text-white/80">
            <li><Link className="ct-pen transition-colors hover:text-white" to="/how-it-works">How it works</Link></li>
            <li><Link className="ct-pen transition-colors hover:text-white" to="/platform">Platform</Link></li>
            <li><Link className="ct-pen transition-colors hover:text-white" to="/console">Console</Link></li>
            <li><Link className="ct-pen transition-colors hover:text-white" to="/departments">Departments</Link></li>
            <li><Link className="ct-pen transition-colors hover:text-white" to="/ai">The AI</Link></li>
            <li><Link className="ct-pen transition-colors hover:text-white" to="/faq">FAQ</Link></li>
            <li><Link className="ct-pen transition-colors hover:text-white" to="/map">Live map</Link></li>
            <li><Link className="ct-pen transition-colors hover:text-white" to="/login">Log in</Link></li>
            <li><Link className="ct-pen transition-colors hover:text-white" to="/login">Sign up</Link></li>
          </ul>
        </nav>
        <div>
          <p className="eyebrow text-white/50">The project</p>
          <p className="mt-4 text-sm leading-relaxed text-white/65">
            CivicTrace is an independent civic platform for Islamabad —
            not an official government service — and simulated data is
            always labelled as simulated.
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
  // Wake the sleeping backend while the visitor is still on the
  // landing page, so sign-in meets a warm server.
  useEffect(() => {
    wakeBackend();
  }, []);
  return (
    <div className="min-h-screen overflow-x-clip bg-paper">
      <div className="grain-overlay" aria-hidden />
      <SiteHeader />
      <main>
        <Hero />
        <TickerBand />
        <Statement />
        <ExplorePages />
        <StatsBand />
        <CtaBand />
      </main>
      <SiteFooter />
    </div>
  );
}
