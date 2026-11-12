import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  type Variants,
} from 'framer-motion';
import { useAuth } from '../../store/AuthContext';
import Brand from '../../components/common/Brand';
import TopoBackdrop from '../../components/common/TopoBackdrop';
import HeroMap from '../../components/map/HeroMap';

/*
  Landing page — the public face of CivicTrace and the top of the
  product flow: landing → login → dashboard. Same design system and
  physics motion as the login page (owner's direction, 2026-11-12):
  spring choreography, a real live 3D Islamabad map as the hero, the
  honest story of how reporting works, the ten proposed departments,
  and the two genuinely trained AI models with their real metrics.
  No invented statistics, partnerships or testimonials — demonstration
  data is labelled simulated wherever it appears.
*/

const heroVariants: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.09, delayChildren: 0.1 } },
};

const riseVariants: Variants = {
  hidden: { opacity: 0, y: 26 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: 'spring', stiffness: 190, damping: 23 },
  },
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

function SectionHeading({
  eyebrow,
  title,
  sub,
}: {
  eyebrow: string;
  title: string;
  sub?: string;
}) {
  return (
    <Reveal className="mx-auto max-w-2xl text-center">
      <p className="eyebrow text-brand">{eyebrow}</p>
      <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
        {title}
      </h2>
      {sub && (
        <p className="mt-3 text-base leading-relaxed text-muted">{sub}</p>
      )}
    </Reveal>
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
          <a className="transition-colors hover:text-ink" href="#how">
            How it works
          </a>
          <a className="transition-colors hover:text-ink" href="#departments">
            Departments
          </a>
          <a className="transition-colors hover:text-ink" href="#ai">
            The AI
          </a>
          <a className="transition-colors hover:text-ink" href="#roles">
            Who it's for
          </a>
        </nav>

        <div className="flex items-center gap-2.5">
          {signedIn ? (
            <Link
              to="/dashboard"
              className="rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgb(8_126_120/0.7)] transition-colors hover:bg-brand-dark"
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
                className="rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-[0_10px_24px_-10px_rgb(8_126_120/0.7)] transition-colors hover:bg-brand-dark"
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

/* -------------------------------- Hero -------------------------------- */

function FloatingChip({
  className,
  children,
  delay = 0,
}: {
  className: string;
  children: ReactNode;
  delay?: number;
}) {
  const reduceMotion = useReducedMotion();
  return (
    <motion.div
      aria-hidden
      className={`pointer-events-none absolute z-10 hidden items-center gap-2 rounded-full bg-white/92 py-2 pl-2.5 pr-3.5 text-xs font-semibold text-ink shadow-[0_14px_30px_-12px_rgb(23_43_58/0.4)] backdrop-blur-sm sm:flex ${className}`}
      animate={reduceMotion ? undefined : { y: [0, -7, 0] }}
      transition={{ duration: 5.2, repeat: Infinity, ease: 'easeInOut', delay }}
    >
      {children}
    </motion.div>
  );
}

function Hero() {
  const { user, loading } = useAuth();
  const signedIn = !loading && !!user;
  const reduceMotion = useReducedMotion();

  const mx = useMotionValue(-500);
  const my = useMotionValue(-500);
  const gx = useSpring(mx, { stiffness: 60, damping: 20 });
  const gy = useSpring(my, { stiffness: 60, damping: 20 });
  const glow = useMotionTemplate`radial-gradient(560px circle at ${gx}px ${gy}px, rgb(8 126 120 / 0.08), transparent 65%)`;

  return (
    <section
      className="relative overflow-hidden"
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

      <div className="relative z-10 mx-auto w-full max-w-6xl px-5 pb-16 pt-14 sm:px-8 lg:pt-20">
        <motion.div
          variants={heroVariants}
          initial="hidden"
          animate="show"
          className="mx-auto max-w-3xl text-center"
        >
          <motion.p variants={riseVariants} className="eyebrow text-brand">
            Islamabad · Civic Intelligence
          </motion.p>
          <motion.h1
            variants={riseVariants}
            className="mt-4 text-5xl font-extrabold leading-[1.05] tracking-tight text-ink sm:text-6xl"
          >
            Make <span className="text-brand">Islamabad</span> better,
            together.
          </motion.h1>
          <motion.p
            variants={riseVariants}
            className="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-muted"
          >
            See a broken road, a dead streetlight, a pile of garbage? Report
            it with a photo. CivicTrace routes it to the responsible
            department, shows you every update — and lets you verify the
            fix yourself.
          </motion.p>
          <motion.div
            variants={riseVariants}
            className="mt-8 flex flex-wrap items-center justify-center gap-3"
          >
            {signedIn ? (
              <Link
                to="/dashboard"
                className="rounded-xl bg-brand px-6 py-3.5 text-base font-semibold text-white shadow-[0_16px_32px_-12px_rgb(8_126_120/0.7)] transition-colors hover:bg-brand-dark"
              >
                Go to your dashboard
              </Link>
            ) : (
              <Link
                to="/login"
                className="rounded-xl bg-brand px-6 py-3.5 text-base font-semibold text-white shadow-[0_16px_32px_-12px_rgb(8_126_120/0.7)] transition-colors hover:bg-brand-dark"
              >
                Report a problem
              </Link>
            )}
            <a
              href="#how"
              className="rounded-xl border border-line bg-white px-6 py-3.5 text-base font-semibold text-ink transition-colors hover:border-muted/50"
            >
              How it works
            </a>
          </motion.div>
          <motion.p
            variants={riseVariants}
            className="mt-4 text-xs font-medium text-muted"
          >
            Free for citizens · No app to install · Works on any phone
            browser
          </motion.p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 44, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{
            type: 'spring',
            stiffness: 120,
            damping: 20,
            delay: 0.45,
          }}
          className="relative mt-12"
        >
          <div className="relative h-[380px] overflow-hidden rounded-3xl border border-line shadow-[0_36px_70px_-30px_rgb(23_43_58/0.45)] lg:h-[500px]">
            <HeroMap />
            <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 rounded-full bg-ink/85 py-1.5 pl-2.5 pr-3 text-white backdrop-blur-sm">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-brand" />
              </span>
              <p className="eyebrow text-white/90">Live map · Islamabad</p>
            </div>
          </div>

          <FloatingChip className="-left-3 top-28" delay={0.4}>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-tint text-brand">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path d="M4 8h3l2-3h6l2 3h3v11H4V8z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                <circle cx="12" cy="13" r="3.2" stroke="currentColor" strokeWidth="2" />
              </svg>
            </span>
            Photo evidence, always
          </FloatingChip>
          <FloatingChip className="-left-3 bottom-24" delay={1.3}>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-tint text-brand">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path d="M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6l7-3z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            You verify the resolution
          </FloatingChip>
        </motion.div>
      </div>
    </section>
  );
}

/* -------------------------- Departments strip -------------------------- */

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

function DepartmentsMarquee() {
  const row = [...DEPARTMENTS, ...DEPARTMENTS];
  return (
    <div className="overflow-hidden border-y border-line bg-white/60 py-3.5" aria-hidden>
      <div className="ct-marquee flex w-max items-center gap-8 pr-8">
        {row.map((dept, i) => (
          <span
            key={`${dept.name}-${i}`}
            className="flex items-center gap-8 whitespace-nowrap text-sm font-semibold text-muted"
          >
            {dept.name}
            <svg width="11" height="11" viewBox="0 0 24 24" className="text-brand" aria-hidden>
              <path
                fill="currentColor"
                d="M12 2a7 7 0 0 0-7 7c0 5.2 7 13 7 13s7-7.8 7-13a7 7 0 0 0-7-7z"
              />
            </svg>
          </span>
        ))}
      </div>
    </div>
  );
}

/* ------------------------------ How it works ------------------------------ */

const HOW_STEPS = [
  {
    n: '1',
    title: 'Report',
    text: 'Drop a pin on the real map, add a photo and a few words. The AI reads your photo and suggests the category and department.',
    icon: (
      <>
        <path d="M4 8h3l2-3h6l2 3h3v11H4V8z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="12" cy="13" r="3.2" stroke="currentColor" strokeWidth="1.8" />
      </>
    ),
  },
  {
    n: '2',
    title: 'Track',
    text: 'Your complaint moves through a public timeline — submitted, reviewed, assigned, in progress. Every department update lands on it, in the open.',
    icon: (
      <>
        <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.8" />
        <path d="M12 7v5l3.5 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  {
    n: '3',
    title: 'Verify',
    text: 'When the department marks it resolved, you get the final say. Confirm the fix — or reopen the complaint if the work is not real.',
    icon: (
      <>
        <path d="M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6l7-3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
] as const;

function HowItWorks() {
  return (
    <section id="how" className="mx-auto w-full max-w-6xl scroll-mt-24 px-5 py-20 sm:px-8">
      <SectionHeading
        eyebrow="How it works"
        title="Three steps between a problem and a proof"
        sub="No office visits, no phone queues, no wondering whether anyone saw your complaint."
      />
      <div className="mt-12 grid gap-5 md:grid-cols-3">
        {HOW_STEPS.map((step, i) => (
          <Reveal key={step.n} delay={i * 0.12}>
            <div className="group h-full rounded-2xl border border-line bg-white p-6 shadow-[0_18px_38px_-24px_rgb(23_43_58/0.3)] transition-transform duration-300 hover:-translate-y-1">
              <div className="flex items-center justify-between">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-tint text-brand">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
                    {step.icon}
                  </svg>
                </span>
                <span className="text-4xl font-extrabold text-line transition-colors group-hover:text-brand/30">
                  {step.n}
                </span>
              </div>
              <h3 className="mt-5 text-xl font-bold text-ink">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {step.text}
              </p>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------ Departments ------------------------------ */

function Departments() {
  return (
    <section id="departments" className="scroll-mt-24 border-y border-line bg-white/50">
      <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8">
        <SectionHeading
          eyebrow="Who fixes it"
          title="Ten departments, one shared queue"
          sub="Every report is routed to the department responsible for it. These are the proposed departments for this demonstration platform."
        />
        <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {DEPARTMENTS.map((dept, i) => (
            <Reveal key={dept.name} delay={(i % 5) * 0.07}>
              <div className="h-full rounded-xl border border-line bg-paper px-4 py-4 transition-colors hover:border-brand/40 hover:bg-brand-tint/40">
                <p className="text-[11px] font-bold tracking-widest text-brand">
                  {String(i + 1).padStart(2, '0')}
                </p>
                <h3 className="mt-1.5 text-sm font-bold leading-snug text-ink">
                  {dept.name}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  {dept.scope}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------- AI ---------------------------------- */

const MODELS = [
  {
    name: 'Road Damage Detection',
    metric: '0.46',
    metricLabel: 'mAP50 on RDD2022 validation',
    text: 'A YOLO11n model trained on the RDD2022 road-damage dataset to spot longitudinal and transverse cracks, alligator cracking and potholes in a citizen photo.',
  },
  {
    name: 'Litter Detection',
    metric: '0.52',
    metricLabel: 'mAP50 on TACO validation',
    text: 'A YOLO11n model trained on the TACO litter dataset — bottles, cans, paper, plastic, cups and cartons — so garbage reports classify themselves.',
  },
] as const;

function AiSection() {
  return (
    <section id="ai" className="mx-auto w-full max-w-6xl scroll-mt-24 px-5 py-20 sm:px-8">
      <SectionHeading
        eyebrow="The AI"
        title="Trained models, honest limits"
        sub="Two computer-vision models were genuinely trained for this project. The AI suggests — a human officer always reviews. Its predictions are never presented as conclusions, and evaluating it on Islamabad photos is the next step."
      />
      <div className="mt-12 grid gap-5 md:grid-cols-2">
        {MODELS.map((model, i) => (
          <Reveal key={model.name} delay={i * 0.12}>
            <div className="h-full rounded-2xl border border-line bg-white p-6 shadow-[0_18px_38px_-24px_rgb(23_43_58/0.3)] sm:p-7">
              <div className="flex items-start justify-between gap-4">
                <h3 className="text-xl font-bold text-ink">{model.name}</h3>
                <div className="text-right">
                  <p className="text-4xl font-extrabold leading-none text-brand">
                    {model.metric}
                  </p>
                  <p className="mt-1 max-w-[150px] text-[11px] font-medium leading-tight text-muted">
                    {model.metricLabel}
                  </p>
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {model.text}
              </p>
            </div>
          </Reveal>
        ))}
      </div>
      <Reveal className="mt-8" delay={0.1}>
        <div className="flex flex-col items-center justify-between gap-4 rounded-2xl bg-navy px-6 py-5 text-white sm:flex-row sm:px-8">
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
    </section>
  );
}

/* --------------------------------- Roles --------------------------------- */

const ROLES = [
  {
    title: 'Citizens',
    text: 'Report problems with photo evidence, follow every status change on a public timeline, and verify — or reopen — the resolution.',
    tag: 'Sign up free',
  },
  {
    title: 'Department officers',
    text: 'Work a single queue for your department: review AI suggestions, update complaint statuses, and answer to the public timeline.',
    tag: 'Accounts issued by admin',
  },
  {
    title: 'Administrators',
    text: 'Run the platform: departments, officer accounts, live-map oversight and the analytics that show which areas need attention.',
    tag: 'Platform control',
  },
] as const;

function Roles() {
  return (
    <section id="roles" className="scroll-mt-24 border-t border-line bg-white/50">
      <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8">
        <SectionHeading
          eyebrow="Who it's for"
          title="One platform, three points of view"
        />
        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {ROLES.map((role, i) => (
            <Reveal key={role.title} delay={i * 0.12}>
              <div className="flex h-full flex-col rounded-2xl border border-line bg-paper p-6">
                <h3 className="text-lg font-bold text-ink">{role.title}</h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                  {role.text}
                </p>
                <p className="mt-4 w-fit rounded-full bg-brand-tint px-3 py-1 text-xs font-semibold text-brand">
                  {role.tag}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------- CTA + footer ------------------------------- */

function CtaBand() {
  return (
    <section className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8">
      <Reveal>
        <div className="relative overflow-hidden rounded-3xl bg-ink px-6 py-14 text-center text-white sm:px-12">
          <div
            aria-hidden
            className="absolute inset-0 opacity-25"
            style={{
              backgroundImage:
                'linear-gradient(#ffffff14 1px, transparent 1px), linear-gradient(90deg, #ffffff14 1px, transparent 1px)',
              backgroundSize: '44px 44px',
            }}
          />
          <div className="relative">
            <h2 className="mx-auto max-w-2xl text-3xl font-extrabold tracking-tight sm:text-4xl">
              Your street. Your report. Your verification.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-base leading-relaxed text-white/75">
              The next pothole you pass could be fixed — if the right
              department hears about it and you can prove it happened.
            </p>
            <Link
              to="/login"
              className="mt-8 inline-block rounded-xl bg-brand px-7 py-3.5 text-base font-semibold text-white shadow-[0_16px_32px_-12px_rgb(8_126_120/0.8)] transition-colors hover:bg-brand-dark"
            >
              Create your free account
            </Link>
            <p className="mt-4 text-xs text-white/55">
              It takes a minute — Google, email, or a one-time code.
            </p>
          </div>
        </div>
      </Reveal>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-14 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Brand light />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/65">
            A civic intelligence platform for Islamabad — citizens report,
            departments respond in the open, and resolutions are verified
            by the people who reported them.
          </p>
        </div>
        <nav aria-label="Platform">
          <p className="eyebrow text-white/50">Platform</p>
          <ul className="mt-4 space-y-2.5 text-sm font-medium text-white/80">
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
    </footer>
  );
}

/* --------------------------------- Page --------------------------------- */

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-paper">
      <SiteHeader />
      <main>
        <Hero />
        <DepartmentsMarquee />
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
