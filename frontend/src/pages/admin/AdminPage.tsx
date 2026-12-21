import { Fragment, lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactElement } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { motion, type Variants } from 'framer-motion';
import { useAuth } from '../../store/AuthContext';
import {
  createAdminUser,
  deleteAdminUser,
  fetchAdminOverview,
  fetchAdminUsers,
  fetchPublicMap,
  updateAdminUser,
  type AdminOverviewData,
  type AdminUserData,
  type PublicMapComplaint,
} from '../../services/api';
import {
  CATEGORY_LABELS,
  DEPARTMENTS,
  STATUS_META,
  STATUS_PIN_COLORS,
  type ComplaintStatus,
} from '../../types/complaint';
import { PASSWORD_RULES, validateEmail } from '../../utils/validators';
import Brand from '../../components/common/Brand';
import LogoMark from '../../components/common/Logo';
import { useAdminTheme } from './useAdminTheme';

/*
  Admin console (Day 6) with analytics (Day 8) and user
  management (Day 7), built 2026-12-01. Everything on this page
  is computed from real complaint rows by the backend
  (GET /api/admin/overview) under migration 004's admin RLS —
  no invented totals. User management needs the Supabase service
  role on the backend; until the owner sets it, that section
  shows the backend's honest "not switched on yet" message
  instead of pretending accounts can be created.

  Shell redesign 2026-12-07: the page is now a real admin
  console in the TailAdmin language — dark ink sidebar with
  section nav, a topbar, KPI stat cards and data tables —
  ported into CivicTrace's own tokens (ink sidebar, teal accent,
  paper content). No TailAdmin code is vendored; the layout
  vocabulary (sidebar + topbar + cards + tables) is the
  reference, credited in the footer and README. All data flow,
  guards and honest states are unchanged from the 2026-12-01
  build.

  Audit fixes 2026-12-07 (owner reported "many bugs"; each was
  reproduced in a scripted browser run before fixing): the
  sidebar highlight now follows the scrolled section; success /
  error banners render inside User management (2026-12-21 —
  they used to live at the top and scrollIntoView yanked the
  page back to the Live map after every delete);
  the mobile drawer closes on Escape and manages focus; a
  non-admin gets a standalone "Administrators only" page with
  no admin shell around it; the unavailable state has Try again
  / Sign in again actions instead of a dead end; the sidebar
  brand drops its tagline so it does not wrap.

  Full CRUD 2026-12-09 (owner's direction): every user row now
  also has Delete, with the same inline confirm-first pattern
  as Reject/Duplicate on the officer detail page. Deleting
  removes the account, all of its reports (the database
  cascade), and its photo files from the `complaint-photos`
  bucket; the backend refuses self-deletion and deleting the
  last admin, and the signed-in admin's own row shows no Delete
  button at all. The success notice reports the backend's
  removed-report and removed-photo counts in the User
  management section; photos that could not be removed are named
  in the notice instead of failing the delete.

  Ops-console redesign 2026-12-10 (owner's direction, from the
  Humdash / Haulix / Material Dashboard references he shared):
  the whole console is now dark — deep console page, darker
  sidebar, panels one step up — and the live map with its pins
  moves from a sidebar link to the FIRST section, a hero, like
  the templates put their map front and centre. Under it: the
  KPI cards, then circular SVG gauges (resolution rate,
  citizen verification rate, average resolution time against a
  72-hour target — all computed from the same real overview
  response, no new endpoint), then analytics, the reports table
  and user management. The map reuses the existing lazy
  PublicMap and the public GET /api/map/complaints feed
  (location + category + status only). No layout, flow, data,
  backend or auth change — only the console's own skin and
  section order. The rest of the site stays light.

  Theme toggle 2026-12-10 (owner's direction): the console
  ships dark and the topbar toggle switches it to a bright
  theme (paper, ink, brand teal — the previous light admin).
  The choice persists in localStorage; every console colour is
  a --ct-* runtime variable in styles/index.css (dark defaults,
  bright set under [data-admin-theme="light"]), so no colour in
  this file is hardcoded to one background — including the
  status pills, banners, inputs, skeletons and gauge rings.
  The only white-on-colour text left is on brand-teal buttons,
  which pass contrast in both themes.
*/

/*
  The live map itself is lazy: MapLibre is the heaviest
  dependency in the app, and the console shell (sidebar, topbar,
  KPI skeletons) must paint before the map library arrives.
*/
const PublicMap = lazy(() => import('../../components/map/PublicMap'));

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

type Role = AdminUserData['role'];

type SectionId = 'map' | 'overview' | 'analytics' | 'reports' | 'users';

const NAV_ITEMS: {
  id: SectionId;
  label: string;
  icon: ReactElement;
}[] = [
  {
    id: 'map',
    label: 'Live map',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
      </svg>
    ),
  },
  {
    id: 'overview',
    label: 'Overview',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
      </svg>
    ),
  },
  {
    id: 'analytics',
    label: 'Analytics',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
      </svg>
    ),
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75v-.008zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 5.25a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 5.25a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
      </svg>
    ),
  },
  {
    id: 'users',
    label: 'User management',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
      </svg>
    ),
  },
];

const STAT_ICONS: Record<string, ReactElement> = {
  'Total reports': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
    </svg>
  ),
  'Active now': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z" />
    </svg>
  ),
  'Awaiting citizen verification': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  ),
  'Verified by citizens': (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z" />
    </svg>
  ),
};

const STAT_LABELS = [
  'Total reports',
  'Active now',
  'Awaiting citizen verification',
  'Verified by citizens',
] as const;

/*
  Map pin filter groups — the same status families as the public
  map's legend, collapsed into ops-console chips. "Needs action"
  is every status that still waits on a department; "Closed" is
  every terminal status. Counts are computed from the fetched
  feed, so a chip never claims pins that aren't there.
*/
type MapFilterId =
  | 'all'
  | 'needs'
  | 'progress'
  | 'resolved'
  | 'verified'
  | 'reopened'
  | 'closed';

const MAP_FILTERS: {
  id: MapFilterId;
  label: string;
  dot: string;
  test: (status: ComplaintStatus) => boolean;
}[] = [
  { id: 'all', label: 'All pins', dot: '#3ec6b8', test: () => true },
  {
    id: 'needs',
    label: 'Needs action',
    dot: STATUS_PIN_COLORS.submitted,
    test: (s) =>
      s === 'submitted' ||
      s === 'ai_analysed' ||
      s === 'reviewed' ||
      s === 'under_review',
  },
  {
    id: 'progress',
    label: 'In progress',
    dot: STATUS_PIN_COLORS.in_progress,
    test: (s) => s === 'assigned' || s === 'in_progress',
  },
  { id: 'resolved', label: 'Resolved', dot: STATUS_PIN_COLORS.resolved, test: (s) => s === 'resolved' },
  { id: 'verified', label: 'Verified', dot: STATUS_PIN_COLORS.verified, test: (s) => s === 'verified' },
  { id: 'reopened', label: 'Reopened', dot: STATUS_PIN_COLORS.reopened, test: (s) => s === 'reopened' },
  {
    id: 'closed',
    label: 'Closed',
    dot: STATUS_PIN_COLORS.rejected,
    test: (s) => s === 'rejected' || s === 'duplicate',
  },
];

/*
  Circular gauge — one inline SVG ring, no chart library. The
  centre shows the real value in mono; the ring shows the same
  value as a share of its scale. `fraction` null means "no data
  yet" (ring empty, centre "—") — a gauge never invents a
  number. The sweep is a CSS transition; the global
  reduced-motion rule stills it.
*/
function Gauge({
  fraction,
  display,
  label,
  caption,
  tone,
}: {
  fraction: number | null;
  display: string;
  label: string;
  caption: string;
  tone: string;
}) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const frac =
    fraction === null ? 0 : Math.max(0, Math.min(1, fraction));
  return (
    <div className="flex flex-col items-center px-4 py-6 text-center">
      <div className="relative h-28 w-28">
        <svg viewBox="0 0 120 120" className="h-28 w-28" aria-hidden>
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            className="stroke-console-track"
            strokeWidth="10"
          />
          <circle
            cx="60"
            cy="60"
            r={radius}
            fill="none"
            style={{ stroke: tone }}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - frac)}
            transform="rotate(-90 60 60)"
            className="ct-gauge-ring"
          />
        </svg>
        <span className="absolute inset-0 flex items-center justify-center font-mono text-2xl font-bold text-console-text">
          {display}
        </span>
      </div>
      <p className="mt-4 text-sm font-bold text-console-text">{label}</p>
      <p className="mt-1 text-xs leading-relaxed text-console-muted">
        {caption}
      </p>
    </div>
  );
}

/*
  Labelled stat-card skeletons — the four KPI cards with their real
  labels, icon tiles and pulsing value bars, so the console never
  shows four empty boxes while /api/admin/overview is still
  answering (on a sleeping backend that takes tens of seconds).
  Used both while the session restores and while the overview loads.
*/
function StatCardSkeletons() {
  return (
    <>
      {STAT_LABELS.map((label) => (
        <div
          key={label}
          className="rounded-2xl border border-panel-line bg-panel p-5"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-bright/10 text-teal-bright">
              {STAT_ICONS[label]}
            </span>
          </div>
          <div className="mt-4 h-9 w-16 animate-pulse rounded-md bg-console-skeleton" />
          <p className="mt-1 text-sm font-medium text-console-muted">{label}</p>
        </div>
      ))}
    </>
  );
}

/*
  Admin shell while the session restores — the dark sidebar and
  topbar with the live-map skeleton and labelled stat skeletons,
  so the console paints at once instead of a bare "Loading your
  session…" line. Static chrome only: no user data, no buttons
  that need a session.
*/
function AdminLoadingShell() {
  const [theme] = useAdminTheme();
  return (
    <div data-admin-theme={theme} className="min-h-screen bg-console text-console-text lg:flex">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-console-deep lg:flex">
        <div className="border-b border-panel-line px-5 pb-5 pt-6">
          <Brand light={theme === 'dark'} tagline={false} />
        </div>
        <nav aria-label="Admin sections" className="flex-1 overflow-y-auto px-3 py-4">
          <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-console-faint">
            Console
          </p>
          <ul className="space-y-1">
            {NAV_ITEMS.map((item, i) => (
              <li key={item.id}>
                <span
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold ${
                    i === 0 ? 'bg-brand text-white' : 'text-console-muted'
                  }`}
                >
                  <span aria-hidden>{item.icon}</span>
                  {item.label}
                </span>
              </li>
            ))}
          </ul>
          <p className="px-3 pb-2 pt-6 text-[11px] font-bold uppercase tracking-[0.14em] text-console-faint">
            Platform
          </p>
          <ul className="space-y-1">
            <li>
              <span className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-console-muted">
                Public site
              </span>
            </li>
          </ul>
        </nav>
        <div className="border-t border-panel-line p-4">
          <div className="h-4 w-32 animate-pulse rounded bg-console-skeleton" />
          <div className="mt-2 h-3 w-20 animate-pulse rounded bg-console-skeleton" />
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-40 border-b border-panel-line bg-console-topbar backdrop-blur-md">
          <div className="flex h-[64px] items-center gap-3 px-5 sm:px-8">
            <div className="min-w-0">
              <h1 className="truncate text-lg font-extrabold tracking-tight text-console-text">
                Live map
              </h1>
              <p className="hidden text-xs text-console-muted sm:block">
                Admin console · Every department, one view
              </p>
            </div>
            <div className="ml-auto flex items-center gap-2 text-sm font-medium text-console-muted">
              <span
                aria-hidden
                className="h-4 w-4 animate-spin rounded-full border-2 border-teal-bright/20 border-t-teal-bright"
              />
              Loading your session…
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8">
          <div className="ct-admin-grid relative h-[420px] animate-pulse overflow-hidden rounded-2xl border border-panel-line bg-panel" aria-hidden>
            <div className="absolute bottom-3 left-3 rounded-full bg-console-deep/85 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-console-text">
              Live map · Islamabad
            </div>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-hidden>
            <StatCardSkeletons />
          </div>
        </main>
      </div>
    </div>
  );
}

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso));
}

function Bar({ value, max }: { value: number; max: number }) {
  return (
    <div className="h-2 flex-1 overflow-hidden rounded-full bg-console-track" aria-hidden>
      <div
        className="h-full rounded-full bg-teal-bright"
        style={{ width: `${max > 0 ? Math.max(4, (value / max) * 100) : 0}%` }}
      />
    </div>
  );
}

/*
  Status pill for dark panels. The light STATUS_META chips fail
  contrast on ink, so the pill is a dark chip with a dot in the
  exact map-pin colour for the status — the colour still means
  what the map means.
*/
function DarkStatusPill({ status }: { status: ComplaintStatus }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-panel-line bg-console-chip px-2.5 py-1 text-[11px] font-bold text-console-text">
      <span
        aria-hidden
        className="h-2 w-2 rounded-full ring-1 ring-console-ring"
        style={{ backgroundColor: STATUS_PIN_COLORS[status] }}
      />
      {STATUS_META[status].label}
    </span>
  );
}

export default function AdminPage() {
  const { user, accessToken, loading, signOut } = useAuth();
  const navigate = useNavigate();
  const [state, setState] = useState<
    'loading' | 'ready' | 'forbidden' | 'unavailable'
  >('loading');
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [users, setUsers] = useState<AdminUserData[]>([]);
  const [usersPending, setUsersPending] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // Console theme — dark by default, bright on the topbar toggle.
  // Persisted in localStorage (a UI preference, not the session),
  // applied as data-admin-theme on the console root; the token
  // sets in styles/index.css do the rest.
  const [theme, toggleTheme] = useAdminTheme();
  const [activeSection, setActiveSection] = useState<SectionId>('map');
  // Re-fetch trigger for the "Try again" button on the unavailable state.
  const [retryTick, setRetryTick] = useState(0);
  // Mobile drawer focus management.
  const drawerRef = useRef<HTMLElement | null>(null);
  const hamburgerRef = useRef<HTMLButtonElement | null>(null);
  const returnFocusRef = useRef<Element | null>(null);

  // Live map feed — the same public feed as the /map page
  // (GET /api/map/complaints, location + category + status only,
  // migration 006's view). It loads independently of the overview:
  // the map hero must not wait on the admin numbers, and the
  // numbers must not wait on the map.
  const [mapState, setMapState] = useState<'loading' | 'ready' | 'unavailable'>('loading');
  const [mapComplaints, setMapComplaints] = useState<PublicMapComplaint[]>([]);
  const [mapRetryTick, setMapRetryTick] = useState(0);
  const [mapFilter, setMapFilter] = useState<MapFilterId>('all');
  const [selectedPin, setSelectedPin] = useState<PublicMapComplaint | null>(null);

  // Create-user form (real-time validation, same rules as sign-up)
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('officer');
  const [department, setDepartment] = useState<string>(DEPARTMENTS[0]);
  const [creating, setCreating] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  // Which user row is showing its inline delete confirmation
  // (same confirm-first pattern as Reject/Duplicate on the
  // officer detail page — never a one-click delete).
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<
    Record<string, { role: Role; department: string }>
  >({});

  useEffect(() => {
    document.title = 'Admin console · CivicTrace';
  }, []);

  useEffect(() => {
    // No token after the session has finished loading (demo mode, or
    // an expired session the client could not refresh) — the page
    // would otherwise sit on the loading skeleton forever, because
    // no fetch can run without a token.
    if (!accessToken) {
      if (!loading) setState('unavailable');
      return;
    }
    let cancelled = false;
    void (async () => {
      const result = await fetchAdminOverview(accessToken);
      if (cancelled) return;
      if (!result.ok) {
        setState(result.reason === 'forbidden' ? 'forbidden' : 'unavailable');
        return;
      }
      setOverview(result.data);
      setState('ready');
      const usersResult = await fetchAdminUsers(accessToken);
      if (cancelled) return;
      if (usersResult.ok) {
        setUsers(usersResult.data.users);
        setUsersPending(null);
      } else {
        setUsersPending(
          usersResult.message ??
            'User management is not switched on yet.',
        );
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [accessToken, loading, retryTick]);

  // Live map feed — public, no token, independent of the overview.
  useEffect(() => {
    let cancelled = false;
    void fetchPublicMap().then((result) => {
      if (cancelled) return;
      if (result.ok) {
        setMapComplaints(result.complaints);
        setMapState('ready');
        return;
      }
      setMapState('unavailable');
    });
    return () => {
      cancelled = true;
    };
  }, [mapRetryTick]);

  // Scroll-spy: the sidebar highlight follows the section actually
  // in view, not just the last nav link clicked. The last section
  // wins when the page is scrolled to the bottom (its top can never
  // reach the band, because there is no content below it).
  useEffect(() => {
    if (state !== 'ready') return;
    const ids: SectionId[] = ['map', 'overview', 'analytics', 'reports', 'users'];
    const onScroll = () => {
      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 8;
      if (atBottom) {
        setActiveSection('users');
        return;
      }
      let current: SectionId = 'map';
      for (const id of ids) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 120) current = id;
      }
      setActiveSection(current);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [state]);

  // Mobile drawer: Escape closes it, and focus moves into the
  // drawer when it opens and back to the trigger when it closes.
  useEffect(() => {
    if (!sidebarOpen) return;
    returnFocusRef.current = document.activeElement;
    drawerRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSidebarOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      // Focus back where it was; if that element is gone (or was
      // the body, e.g. a mouse click opened the drawer), land on the
      // hamburger so keyboard users are not left without a focus target.
      const back = returnFocusRef.current;
      if (back instanceof HTMLElement && document.contains(back) && back !== document.body) {
        back.focus();
      } else {
        hamburgerRef.current?.focus();
      }
    };
  }, [sidebarOpen]);

  // Feedback banners render inside the User management section
  // (every notice/error comes from create/save/delete there), so
  // confirming an action never scrolls the page — the old
  // top-of-page banner + scrollIntoView yanked the admin back to
  // the Live map after every delete (owner-reported 2026-12-21).

  // Map pins, filtered by the chip row above the map. The counts
  // ride on the chips so a filter never claims pins that aren't there.
  // NOTE: this useMemo must stay ABOVE the early returns below
  // (loading / signed-out / forbidden). A hook after an early
  // return changes the hook count on that render, and React
  // unmounts the whole page with error #300 — that is exactly
  // what the forbidden page used to do (blank white page for any
  // non-admin who opened /admin).
  const filteredPins = useMemo(() => {
    const filter = MAP_FILTERS.find((f) => f.id === mapFilter);
    if (!filter) return mapComplaints;
    return mapComplaints.filter((c) => filter.test(c.status));
  }, [mapComplaints, mapFilter]);

  // The session is still restoring — the admin shell paints at
  // once (sidebar, topbar, map skeleton, labelled stat skeletons)
  // instead of a bare line on a white page.
  if (loading) return <AdminLoadingShell />;

  if (!user) return <Navigate to="/login" replace />;

  // A non-admin never sees the admin shell: no sidebar, no topbar,
  // and no "Administrator" label under their email — just the closed
  // door and the way back to their own dashboard.
  if (state === 'forbidden') {
    return (
      <div data-admin-theme={theme} className="flex min-h-screen flex-col items-center justify-center bg-console px-5 py-12 text-center text-console-text">
        <div className="w-fit opacity-90">
          <LogoMark size={52} />
        </div>
        <h2 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-console-text">
          Administrators only
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-console-muted">
          Your account doesn't carry the admin role, so the console stays
          closed. Officers work from their department queue; citizens from
          their dashboard.
        </p>
        <Link
          to="/dashboard"
          className="mt-6 inline-block rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white transition-all hover:bg-brand-dark active:scale-[0.97]"
        >
          Back to your dashboard
        </Link>
      </div>
    );
  }

  async function handleSignOut() {
    await signOut();
    navigate('/login', { replace: true });
  }

  const emailError = email ? validateEmail(email) : null;
  const passwordOk = PASSWORD_RULES.every((rule) => rule.test(password));
  const formValid =
    !validateEmail(email) && passwordOk && (role !== 'officer' || !!department);

  async function handleCreate() {
    if (!accessToken || !formValid || creating) return;
    setCreating(true);
    setError(null);
    setNotice(null);
    const result = await createAdminUser(accessToken, {
      email: email.trim(),
      password,
      role,
      ...(role === 'officer' ? { department } : {}),
    });
    setCreating(false);
    if (result.ok) {
      setUsers((prev) => [...prev, result.data.user]);
      setEmail('');
      setPassword('');
      setNotice(
        `Account created for ${result.data.user.email ?? 'the new user'} as ${result.data.user.role}.`,
      );
      return;
    }
    setError(result.message ?? 'The account could not be created.');
  }

  async function handleSaveUser(target: AdminUserData) {
    if (!accessToken || savingId) return;
    const draft = drafts[target.id] ?? {
      role: target.role,
      department: target.department ?? DEPARTMENTS[0],
    };
    if (draft.role === 'officer' && !draft.department) {
      setError('An officer account needs a department.');
      return;
    }
    setSavingId(target.id);
    setError(null);
    setNotice(null);
    const result = await updateAdminUser(accessToken, target.id, {
      role: draft.role,
      department: draft.role === 'officer' ? draft.department : null,
    });
    setSavingId(null);
    if (result.ok) {
      setUsers((prev) =>
        prev.map((u) => (u.id === target.id ? result.data.user : u)),
      );
      setNotice(
        `${result.data.user.email ?? 'User'} is now ${result.data.user.role}${
          result.data.user.department ? ` · ${result.data.user.department}` : ''
        }.`,
      );
      return;
    }
    setError(result.message ?? 'The user could not be updated.');
  }

  async function handleDeleteUser(target: AdminUserData) {
    if (!accessToken || deletingId) return;
    // Defence in depth — the button is already hidden on the
    // signed-in admin's own row, and the backend refuses it too.
    if (target.id === user?.id) {
      setError('You cannot delete your own account.');
      return;
    }
    setDeletingId(target.id);
    setError(null);
    setNotice(null);
    const result = await deleteAdminUser(accessToken, target.id);
    setDeletingId(null);
    setConfirmDeleteId(null);
    if (result.ok) {
      const { deleted } = result.data;
      setUsers((prev) => prev.filter((u) => u.id !== target.id));
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[target.id];
        return next;
      });
      // Photo paths are `<user-id>/<file>`; show file names only.
      const photosRemoved = deleted.photosRemoved ?? 0;
      const failedPhotoNames = (deleted.photosFailed ?? []).map(
        (path) => path.split('/').pop() ?? path,
      );
      setNotice(
        `Deleted ${deleted.email ?? 'the user'} (${deleted.role}). ${
          deleted.complaintsRemoved === 0
            ? 'They had no reports.'
            : `${deleted.complaintsRemoved} report${
                deleted.complaintsRemoved === 1 ? '' : 's'
              } filed by this account ${
                deleted.complaintsRemoved === 1 ? 'was' : 'were'
              } removed with it.`
        } ${
          photosRemoved === 0 && failedPhotoNames.length === 0
            ? 'They had no photos in storage.'
            : `${photosRemoved} photo${
                photosRemoved === 1 ? '' : 's'
              } removed from storage.`
        }${
          failedPhotoNames.length > 0
            ? ` ${failedPhotoNames.length} photo${
                failedPhotoNames.length === 1 ? '' : 's'
              } could not be removed: ${failedPhotoNames.join(', ')}.`
            : ''
        }${
          deleted.photosListIncomplete
            ? ' The photo listing could not be completed, so some files may remain in storage.'
            : ''
        }`,
      );
      return;
    }
    setError(result.message ?? 'The user could not be deleted.');
  }

  const maxDepartment = Math.max(
    1,
    ...(overview?.byDepartment.map((d) => d.total) ?? [1]),
  );
  const maxCategory = Math.max(
    1,
    ...(overview?.byCategory.map((c) => c.total) ?? [1]),
  );

  const activeLabel =
    NAV_ITEMS.find((item) => item.id === activeSection)?.label ?? 'Live map';

  // Circular gauges — all computed from the same real overview
  // response the KPI cards use; no new endpoint, no invented
  // numbers. A null value means "no data yet": the gauge shows
  // "—" instead of a made-up zero.
  const resolvedCount =
    (overview?.byStatus.resolved ?? 0) + (overview?.byStatus.verified ?? 0);
  const totalCount = overview?.totals.complaints ?? 0;
  const resolutionRate =
    totalCount > 0 ? resolvedCount / totalCount : null;
  const verifiedCount = overview?.totals.verified ?? 0;
  const awaitingCount = overview?.totals.resolvedAwaitingVerification ?? 0;
  const verificationRate =
    verifiedCount + awaitingCount > 0
      ? verifiedCount / (verifiedCount + awaitingCount)
      : null;
  const avgHours = overview?.averageResolutionHours ?? null;
  // Average resolution time against a 72-hour service target: the
  // ring shows the share of the target the average case used. Over
  // target the ring turns red; under target it stays teal.
  const avgTimeFraction =
    avgHours === null ? null : Math.min(avgHours / 72, 1);
  const avgTimeTone =
    avgHours !== null && avgHours > 72 ? 'var(--ct-red)' : 'var(--ct-accent)';

  const sidebarBody = (
    <>
      <div className="border-b border-panel-line px-5 pb-5 pt-6">
        <Brand light={theme === 'dark'} tagline={false} />
      </div>
      <nav aria-label="Admin sections" className="flex-1 overflow-y-auto px-3 py-4">
        <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-console-faint">
          <span className="ct-brackets">Console</span>
        </p>
        <ul className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = item.id === activeSection;
            return (
              <li key={item.id}>
                <a
                  href={`#${item.id}`}
                  aria-current={active ? 'true' : undefined}
                  onClick={() => {
                    setActiveSection(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                    active
                      ? 'ct-hop bg-brand text-white'
                      : 'text-console-muted hover:bg-console-hover hover:text-console-text'
                  }`}
                >
                  <span aria-hidden>{item.icon}</span>
                  {item.label}
                  {item.id === 'users' && users.length > 0 && (
                    <span className="ml-auto rounded-full bg-console-badge px-2 py-0.5 text-[11px] font-bold text-console-text">
                      {users.length}
                    </span>
                  )}
                </a>
              </li>
            );
          })}
        </ul>
        <p className="px-3 pb-2 pt-6 text-[11px] font-bold uppercase tracking-[0.14em] text-console-faint">
          <span className="ct-brackets">Platform</span>
        </p>
        <ul className="space-y-1">
          <li>
            <Link
              to="/"
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-console-muted transition-colors hover:bg-console-hover hover:text-console-text"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden>
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75" />
              </svg>
              Public site
            </Link>
          </li>
        </ul>
      </nav>
      <div className="border-t border-panel-line p-4">
        <p className="truncate text-sm font-semibold text-console-text">
          {user.label}
        </p>
        <p className="text-xs text-console-faint">Administrator</p>
        <button
          onClick={handleSignOut}
          className="mt-3 w-full rounded-xl border border-panel-line px-3 py-2 text-sm font-semibold text-console-text transition-colors hover:border-console-line-strong hover:text-console-text active:scale-[0.98]"
        >
          Sign out
        </button>
      </div>
    </>
  );

  return (
    <div data-admin-theme={theme} className="min-h-screen bg-console text-console-text lg:flex">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-console-deep lg:flex">
        {sidebarBody}
      </aside>

      {/* Mobile sidebar drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation"
        >
          <button
            aria-label="Close navigation"
            onClick={() => setSidebarOpen(false)}
            className="absolute inset-0 bg-console-deep/70"
          />
          <aside
            ref={drawerRef}
            tabIndex={-1}
            className="absolute inset-y-0 left-0 flex w-64 flex-col bg-console-deep focus:outline-none"
          >
            {sidebarBody}
          </aside>
        </div>
      )}

      <div className="min-w-0 flex-1">
        {/* Topbar */}
        <header className="sticky top-0 z-40 border-b border-panel-line bg-console-topbar backdrop-blur-md">
          <div className="flex h-[64px] items-center gap-3 px-5 sm:px-8">
            <button
              type="button"
              ref={hamburgerRef}
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              aria-expanded={sidebarOpen}
              className="ct-square-fill rounded-lg border border-panel-line bg-panel p-2 text-console-text lg:hidden"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden>
                <path strokeLinecap="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
              </svg>
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-lg font-extrabold tracking-tight text-console-text">
                {activeLabel}
              </h1>
              <p className="hidden text-xs text-console-muted sm:block">
                Admin console · Every department, one view
              </p>
            </div>
            <div className="ml-auto flex items-center gap-3">
              <span className="hidden truncate text-sm text-console-muted md:block">
                {user.label}
              </span>
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                className="ct-square-fill rounded-lg border border-panel-line bg-panel p-2 text-console-text hover:border-console-line-strong active:scale-[0.97]"
              >
                {theme === 'dark' ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-5 w-5" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
                  </svg>
                )}
              </button>
              <button
                onClick={handleSignOut}
                className="rounded-lg border border-panel-line bg-panel px-3 py-1.5 text-sm font-medium text-console-text transition-all hover:border-console-line-strong active:scale-[0.97]"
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
          // No scroll anchoring: when the feedback banner appears
          // inside User management or a row is removed, the browser
          // must not shift scrollY to compensate — the admin stays
          // exactly where they were (owner-reported jump, 2026-12-21).
          style={{ overflowAnchor: 'none' }}
          className="mx-auto w-full max-w-7xl px-5 py-8 sm:px-8"
        >
          {state === 'loading' && (
            <>
              <div
                className="ct-admin-grid mt-6 h-[420px] animate-pulse overflow-hidden rounded-2xl border border-panel-line bg-panel"
                aria-hidden
              />
              <div
                className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
                aria-hidden
              >
                <StatCardSkeletons />
              </div>
            </>
          )}

          {state === 'unavailable' && (
            <motion.div variants={riseVariants} className="mt-12 text-center">
              <h2 className="font-display text-2xl font-extrabold tracking-tight text-console-text">
                The console can't be read right now
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-console-muted">
                The backend didn't answer — it may be waking up. Try
                again in a moment.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setState('loading');
                    setUsersPending(null);
                    setRetryTick((t) => t + 1);
                  }}
                  className="rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-white transition-all hover:bg-brand-dark active:scale-[0.97]"
                >
                  Try again
                </button>
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  className="rounded-xl border border-panel-line bg-panel px-5 py-3 text-sm font-semibold text-console-text transition-all hover:border-console-line-strong active:scale-[0.97]"
                >
                  Sign in again
                </button>
              </div>
            </motion.div>
          )}

          {state === 'ready' && overview && (
            <>
              {/* Live operations map — first on the page, like the
                  templates put their map front and centre. Same
                  lazy PublicMap and public feed as /map; pins are
                  location + category + status only. */}
              <motion.section
                variants={riseVariants}
                id="map"
                aria-label="Live operations map"
                className="scroll-mt-24"
              >
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="eyebrow flex items-center gap-2.5 text-teal-bright">
                      <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-teal-bright" aria-hidden />
                      <span className="ct-brackets">Live operations · Islamabad</span>
                    </p>
                    <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-console-text sm:text-4xl">
                      The city, live.
                    </h2>
                  </div>
                  <p className="font-mono text-sm text-console-muted" role="status">
                    {mapState === 'loading'
                      ? 'Loading the live feed…'
                      : `${filteredPins.length} of ${mapComplaints.length} pins shown`}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter pins by status">
                  {MAP_FILTERS.map((filter) => {
                    const count = mapComplaints.filter((c) =>
                      filter.test(c.status),
                    ).length;
                    const active = mapFilter === filter.id;
                    return (
                      <button
                        key={filter.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setMapFilter(filter.id)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${
                          active
                            ? 'ct-hop border-teal-bright/60 bg-teal-bright/15 text-console-text'
                            : 'border-panel-line bg-panel text-console-muted hover:border-console-line-strong hover:text-console-text'
                        }`}
                      >
                        <span
                          aria-hidden
                          className="h-2 w-2 rounded-full ring-1 ring-console-ring"
                          style={{ backgroundColor: filter.dot }}
                        />
                        {filter.label}
                        <span className="font-mono font-medium opacity-75">
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {mapState === 'unavailable' && (
                  <div
                    role="alert"
                    className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-amber-bright/25 bg-console-warn-bg px-4 py-3"
                  >
                    <p className="flex-1 text-sm leading-relaxed text-console-warn-text">
                      The map feed didn't answer — the map itself is live,
                      so try again in a moment.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setMapState('loading');
                        setMapRetryTick((t) => t + 1);
                      }}
                      className="rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white transition-all hover:bg-brand-dark active:scale-[0.97]"
                    >
                      Try again
                    </button>
                  </div>
                )}

                <div className="relative mt-4 h-[420px] overflow-hidden rounded-2xl border border-panel-line sm:h-[480px] lg:h-[520px]">
                  {mapState === 'loading' ? (
                    <div
                      className="ct-admin-grid relative h-full w-full animate-pulse overflow-hidden bg-panel"
                      aria-hidden
                    >
                      <div className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-console-deep/85 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-console-text">
                        Live map · Islamabad
                      </div>
                    </div>
                  ) : (
                    <Suspense
                      fallback={
                        <div
                          aria-hidden
                          className="ct-admin-grid relative h-full w-full overflow-hidden bg-panel"
                        >
                          <div className="pointer-events-none absolute bottom-3 left-3 rounded-full bg-console-deep/85 px-3 py-1.5 text-[11px] font-semibold tracking-wide text-console-text">
                            Live map · Islamabad
                          </div>
                        </div>
                      }
                    >
                      <PublicMap
                        complaints={filteredPins}
                        selectedId={selectedPin?.id ?? null}
                        onSelect={setSelectedPin}
                      />
                    </Suspense>
                  )}
                  {selectedPin && (
                    <div className="absolute bottom-3 left-3 right-3 rounded-2xl border border-panel-line bg-console-card p-4 shadow-[0_18px_38px_-18px_rgb(0_0_0/0.7)] backdrop-blur sm:right-auto sm:w-[340px]">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-teal-bright">
                            {CATEGORY_LABELS[selectedPin.category] ?? selectedPin.category}
                          </p>
                          <p className="mt-1 text-sm font-semibold text-console-text">
                            {selectedPin.area_label ?? 'Islamabad'}
                          </p>
                          <p className="mt-0.5 font-mono text-xs text-console-muted">
                            {formatDate(selectedPin.created_at)}
                          </p>
                        </div>
                        <DarkStatusPill status={selectedPin.status} />
                      </div>
                      <p className="mt-3 text-xs leading-relaxed text-console-muted">
                        Public record — location, category and status only.
                        Who reported it stays private.
                      </p>
                      <button
                        type="button"
                        onClick={() => setSelectedPin(null)}
                        className="mt-3 rounded-lg border border-panel-line px-3 py-1.5 text-xs font-semibold text-console-text transition-colors hover:border-console-line-strong"
                      >
                        Clear selection
                      </button>
                    </div>
                  )}
                </div>
                <p className="mt-3 text-xs text-console-muted">
                  Pins come from the public feed — location, category and
                  status only. The map itself is the same live Islamabad
                  map citizens see.
                </p>
              </motion.section>

              {/* KPI stat cards */}
              <motion.section
                variants={riseVariants}
                id="overview"
                aria-label="Platform totals"
                className="mt-8 grid scroll-mt-24 gap-4 sm:grid-cols-2 lg:grid-cols-4"
              >
                {[
                  { label: 'Total reports', value: overview.totals.complaints },
                  { label: 'Active now', value: overview.totals.active },
                  {
                    label: 'Awaiting citizen verification',
                    value: overview.totals.resolvedAwaitingVerification,
                  },
                  { label: 'Verified by citizens', value: overview.totals.verified },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="group ct-trace ct-lift-tilt rounded-2xl border border-panel-line bg-panel p-5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="ct-square-fill flex h-10 w-10 items-center justify-center rounded-xl bg-teal-bright/10 text-teal-bright">
                        {STAT_ICONS[stat.label]}
                      </span>
                    </div>
                    <p className="mt-4 font-mono text-4xl font-extrabold tracking-tight text-console-text">
                      {stat.value}
                    </p>
                    <p className="mt-1 text-sm font-medium text-console-muted">
                      {stat.label}
                    </p>
                  </div>
                ))}
              </motion.section>

              {/* Circular gauges — resolution rate, citizen
                  verification rate, average resolution time against
                  a 72-hour target. All from the real overview
                  response; a gauge with no data yet shows "—". */}
              <motion.section
                variants={riseVariants}
                aria-label="Performance gauges"
                className="ct-trace mt-4 grid gap-4 rounded-2xl border border-panel-line bg-panel sm:grid-cols-3"
              >
                <Gauge
                  fraction={resolutionRate}
                  display={
                    resolutionRate === null
                      ? '—'
                      : `${Math.round(resolutionRate * 100)}%`
                  }
                  label="Resolution rate"
                  caption="Resolved + verified, of all reports filed"
                  tone="var(--ct-accent)"
                />
                <Gauge
                  fraction={verificationRate}
                  display={
                    verificationRate === null
                      ? '—'
                      : `${Math.round(verificationRate * 100)}%`
                  }
                  label="Citizen verification"
                  caption="Verified, of all reports that reached resolved"
                  tone="var(--ct-accent)"
                />
                <Gauge
                  fraction={avgTimeFraction}
                  display={avgHours === null ? '—' : `${avgHours}h`}
                  label="Avg. time to resolved"
                  caption={
                    avgHours === null
                      ? 'No resolved report yet to measure'
                      : avgHours > 72
                        ? 'Over the 72-hour service target'
                        : 'Share of the 72-hour service target used'
                  }
                  tone={avgTimeTone}
                />
              </motion.section>

              <div id="analytics" className="mt-6 grid scroll-mt-24 items-start gap-6 lg:grid-cols-2">
                <motion.section
                  variants={riseVariants}
                  aria-label="Reports by department"
                  className="ct-trace rounded-2xl border border-panel-line bg-panel p-5 sm:p-6"
                >
                  <h2 className="text-base font-extrabold tracking-tight text-console-text">
                    Reports by department
                  </h2>
                  <ul className="mt-4 space-y-3">
                    {overview.byDepartment.map((dept) => (
                      <li key={dept.department}>
                        <div className="flex items-baseline justify-between gap-3 text-sm">
                          <span className="font-semibold text-console-text">
                            {dept.department}
                          </span>
                          <span className="text-console-muted">
                            {dept.total} total · {dept.active} active ·{' '}
                            {dept.resolved} resolved
                          </span>
                        </div>
                        <div className="mt-1.5 flex">
                          <Bar value={dept.total} max={maxDepartment} />
                        </div>
                      </li>
                    ))}
                    {overview.byDepartment.length === 0 && (
                      <li className="text-sm text-console-muted">
                        No reports filed yet.
                      </li>
                    )}
                  </ul>
                </motion.section>

                <motion.section
                  variants={riseVariants}
                  aria-label="Analytics"
                  className="ct-trace rounded-2xl border border-panel-line bg-panel p-5 sm:p-6"
                >
                  <h2 className="text-base font-extrabold tracking-tight text-console-text">
                    Analytics
                  </h2>
                  <dl className="mt-4 space-y-3 text-sm">
                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="font-medium text-console-muted">
                        Average time to resolved
                      </dt>
                      <dd className="font-bold text-console-text">
                        {overview.averageResolutionHours === null
                          ? '—'
                          : `${overview.averageResolutionHours} hours`}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3">
                      <dt className="font-medium text-console-muted">Closed reports</dt>
                      <dd className="font-bold text-console-text">
                        {overview.totals.closed}
                      </dd>
                    </div>
                  </dl>
                  <h3 className="mt-5 text-sm font-extrabold tracking-tight text-console-text">
                    By category
                  </h3>
                  <ul className="mt-3 space-y-3">
                    {overview.byCategory.map((cat) => (
                      <li key={cat.category}>
                        <div className="flex items-baseline justify-between gap-3 text-sm">
                          <span className="font-semibold text-console-text">
                            {CATEGORY_LABELS[cat.category] ?? cat.category}
                          </span>
                          <span className="text-console-muted">{cat.total}</span>
                        </div>
                        <div className="mt-1.5 flex">
                          <Bar value={cat.total} max={maxCategory} />
                        </div>
                      </li>
                    ))}
                  </ul>
                  <h3 className="mt-5 text-sm font-extrabold tracking-tight text-console-text">
                    Hotspot areas
                  </h3>
                  {overview.hotspots.length > 0 ? (
                    <ul className="mt-2 space-y-1.5 text-sm text-console-muted">
                      {overview.hotspots.map((spot) => (
                        <li key={spot.area} className="flex justify-between gap-3">
                          <span>{spot.area}</span>
                          <span className="font-semibold text-console-text">
                            {spot.total} reports
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-sm text-console-muted">
                      No area has reports yet.
                    </p>
                  )}
                </motion.section>
              </div>

              <motion.section
                variants={riseVariants}
                id="reports"
                aria-label="Recent reports"
                className="ct-trace mt-6 scroll-mt-24 overflow-hidden rounded-2xl border border-panel-line bg-panel"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 pt-5 sm:px-6">
                  <h2 className="text-base font-extrabold tracking-tight text-console-text">
                    Reports across departments
                  </h2>
                  <p className="text-xs font-medium text-console-muted">
                    Latest {overview.recent.length} reports
                  </p>
                </div>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-y border-panel-line bg-console-chip text-[11px] font-bold uppercase tracking-wide text-console-muted">
                        <th scope="col" className="px-5 py-3 sm:px-6">Report</th>
                        <th scope="col" className="px-3 py-3">Category</th>
                        <th scope="col" className="px-3 py-3">Department</th>
                        <th scope="col" className="px-3 py-3">Area</th>
                        <th scope="col" className="px-3 py-3">Date</th>
                        <th scope="col" className="px-5 py-3 text-right sm:px-6">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-panel-line">
                      {overview.recent.map((row) => (
                        <tr key={row.id} className="transition-colors hover:bg-console-soft">
                          <td className="max-w-[260px] px-5 py-3.5 font-semibold text-console-text sm:px-6">
                            <span className="block truncate">{row.title}</span>
                          </td>
                          <td className="whitespace-nowrap px-3 py-3.5 text-console-muted">
                            {CATEGORY_LABELS[row.category] ?? row.category}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3.5 text-console-muted">
                            {row.department}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3.5 text-console-muted">
                            {row.area_label ?? '—'}
                          </td>
                          <td className="whitespace-nowrap px-3 py-3.5 text-console-muted">
                            {formatDate(row.created_at)}
                          </td>
                          <td className="px-5 py-3.5 text-right sm:px-6">
                            <DarkStatusPill status={row.status} />
                          </td>
                        </tr>
                      ))}
                      {overview.recent.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-5 py-4 text-sm text-console-muted sm:px-6">
                            No reports filed yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </motion.section>

              <motion.section
                variants={riseVariants}
                id="users"
                aria-label="User management"
                className="mt-6 scroll-mt-24 rounded-2xl border border-panel-line bg-panel p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 className="text-base font-extrabold tracking-tight text-console-text">
                    User management
                  </h2>
                  <p className="text-xs font-medium text-console-muted">
                    {users.length} {users.length === 1 ? 'account' : 'accounts'}
                  </p>
                </div>
                {notice && (
                  <motion.p
                    variants={riseVariants}
                    role="status"
                    className="mt-4 rounded-2xl border border-teal-bright/25 bg-console-notice-bg px-4 py-3 text-sm font-medium text-console-notice-text"
                  >
                    {notice}
                  </motion.p>
                )}
                {error && (
                  <motion.p
                    variants={riseVariants}
                    role="alert"
                    className="mt-4 rounded-2xl border border-red-bright/30 bg-console-error-bg px-4 py-3 text-sm font-medium text-console-error-text"
                  >
                    {error}
                  </motion.p>
                )}
                {usersPending ? (
                  <p className="mt-4 rounded-xl border border-amber-bright/25 bg-console-warn-bg px-4 py-3 text-sm leading-relaxed text-console-warn-text">
                    {usersPending}
                  </p>
                ) : (
                  <>
                    <form
                      className="mt-4 grid gap-4 rounded-2xl bg-console-soft p-4 sm:grid-cols-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleCreate();
                      }}
                    >
                      <label className="block">
                        <span className="text-xs font-bold uppercase tracking-wide text-console-muted">
                          Email
                        </span>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="officer@example.com"
                          className="mt-1.5 w-full rounded-xl border border-panel-line bg-console-input px-3.5 py-2.5 text-sm text-console-text placeholder:text-console-faint focus:border-teal-bright focus:outline-none focus:ring-2 focus:ring-teal-bright/25"
                        />
                        {emailError && (
                          <span role="alert" className="mt-1 block text-xs font-medium text-red-bright">
                            {emailError}
                          </span>
                        )}
                      </label>
                      <label className="block">
                        <span className="text-xs font-bold uppercase tracking-wide text-console-muted">
                          Temporary password
                        </span>
                        <input
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="mt-1.5 w-full rounded-xl border border-panel-line bg-console-input px-3.5 py-2.5 text-sm text-console-text placeholder:text-console-faint focus:border-teal-bright focus:outline-none focus:ring-2 focus:ring-teal-bright/25"
                        />
                        <span className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
                          {PASSWORD_RULES.map((rule) => (
                            <span
                              key={rule.label}
                              className={
                                rule.test(password)
                                  ? 'font-semibold text-teal-bright'
                                  : 'text-console-muted'
                              }
                            >
                              {rule.test(password) ? '✓' : '○'} {rule.label}
                            </span>
                          ))}
                        </span>
                      </label>
                      <label className="block">
                        <span className="text-xs font-bold uppercase tracking-wide text-console-muted">
                          Role
                        </span>
                        <select
                          value={role}
                          onChange={(e) => setRole(e.target.value as Role)}
                          className="mt-1.5 w-full rounded-xl border border-panel-line bg-console-input px-3.5 py-2.5 text-sm font-medium text-console-text focus:border-teal-bright focus:outline-none focus:ring-2 focus:ring-teal-bright/25"
                        >
                          <option value="officer">Officer</option>
                          <option value="admin">Admin</option>
                          <option value="citizen">Citizen</option>
                        </select>
                      </label>
                      <label className="block">
                        <span className="text-xs font-bold uppercase tracking-wide text-console-muted">
                          Department
                        </span>
                        <select
                          value={department}
                          disabled={role !== 'officer'}
                          onChange={(e) => setDepartment(e.target.value)}
                          className="mt-1.5 w-full rounded-xl border border-panel-line bg-console-input px-3.5 py-2.5 text-sm font-medium text-console-text focus:border-teal-bright focus:outline-none focus:ring-2 focus:ring-teal-bright/25 disabled:opacity-50"
                        >
                          {DEPARTMENTS.map((d) => (
                            <option key={d} value={d}>
                              {d}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div className="sm:col-span-2">
                        <button
                          type="submit"
                          disabled={!formValid || creating}
                          className="rounded-xl bg-brand px-5 py-3 text-sm font-bold text-white transition-all hover:bg-brand-dark active:scale-[0.97] disabled:opacity-50"
                        >
                          {creating ? 'Creating…' : 'Create account'}
                        </button>
                      </div>
                    </form>

                    <div className="mt-5 overflow-x-auto">
                      <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                        <thead>
                          <tr className="border-y border-panel-line bg-console-chip text-[11px] font-bold uppercase tracking-wide text-console-muted">
                            <th scope="col" className="px-3 py-3">User</th>
                            <th scope="col" className="px-3 py-3">Role</th>
                            <th scope="col" className="px-3 py-3">Department</th>
                            <th scope="col" className="px-3 py-3 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-panel-line">
                          {users.map((target) => {
                            const draft = drafts[target.id] ?? {
                              role: target.role,
                              department: target.department ?? DEPARTMENTS[0],
                            };
                            const changed =
                              draft.role !== target.role ||
                              (draft.role === 'officer' &&
                                draft.department !== target.department);
                            const isSelf = target.id === user.id;
                            return (
                              <Fragment key={target.id}>
                              <tr className="transition-colors hover:bg-console-soft">
                                <td className="min-w-[220px] px-3 py-3.5">
                                  <p className="truncate font-semibold text-console-text">
                                    {target.email ?? target.full_name ?? target.id}
                                  </p>
                                  <p className="text-xs text-console-muted">
                                    {target.role}
                                    {target.department
                                      ? ` · ${target.department}`
                                      : ''}{' '}
                                    · joined {formatDate(target.created_at)}
                                  </p>
                                </td>
                                <td className="px-3 py-3.5">
                                  <select
                                    aria-label={`Role for ${target.email ?? 'user'}`}
                                    value={draft.role}
                                    onChange={(e) =>
                                      setDrafts((prev) => ({
                                        ...prev,
                                        [target.id]: {
                                          ...draft,
                                          role: e.target.value as Role,
                                        },
                                      }))
                                    }
                                    className="rounded-lg border border-panel-line bg-console-input px-2.5 py-2 text-sm font-medium text-console-text focus:border-teal-bright focus:outline-none focus:ring-2 focus:ring-teal-bright/25"
                                  >
                                    <option value="citizen">Citizen</option>
                                    <option value="officer">Officer</option>
                                    <option value="admin">Admin</option>
                                  </select>
                                </td>
                                <td className="px-3 py-3.5">
                                  <select
                                    aria-label={`Department for ${target.email ?? 'user'}`}
                                    value={draft.department}
                                    disabled={draft.role !== 'officer'}
                                    onChange={(e) =>
                                      setDrafts((prev) => ({
                                        ...prev,
                                        [target.id]: {
                                          ...draft,
                                          department: e.target.value,
                                        },
                                      }))
                                    }
                                    className="w-full max-w-[220px] rounded-lg border border-panel-line bg-console-input px-2.5 py-2 text-sm font-medium text-console-text focus:border-teal-bright focus:outline-none focus:ring-2 focus:ring-teal-bright/25 disabled:opacity-50"
                                  >
                                    {DEPARTMENTS.map((d) => (
                                      <option key={d} value={d}>
                                        {d}
                                      </option>
                                    ))}
                                  </select>
                                </td>
                                <td className="px-3 py-3.5 text-right">
                                  <div className="flex items-center justify-end gap-2">
                                    <button
                                      type="button"
                                      disabled={!changed || savingId === target.id}
                                      onClick={() => void handleSaveUser(target)}
                                      className="rounded-lg bg-brand px-3.5 py-2 text-sm font-semibold text-white transition-all hover:bg-brand-dark active:scale-[0.97] disabled:opacity-40"
                                    >
                                      {savingId === target.id ? 'Saving…' : 'Save'}
                                    </button>
                                    {isSelf ? (
                                      <span
                                        className="max-w-[150px] text-left text-xs font-medium leading-tight text-console-muted"
                                        title="You cannot delete your own account — ask another admin to remove it."
                                      >
                                        Your account — can't delete
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        disabled={deletingId !== null}
                                        onClick={() => setConfirmDeleteId(target.id)}
                                        className="rounded-lg border border-red-bright/40 bg-transparent px-3.5 py-2 text-sm font-semibold text-red-bright transition-all hover:bg-red-bright/10 active:scale-[0.97] disabled:opacity-40"
                                      >
                                        Delete
                                      </button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                              {confirmDeleteId === target.id && (
                                <tr>
                                  <td colSpan={4} className="px-3 py-3">
                                    <div className="rounded-xl border border-red-bright/30 bg-console-danger-bg px-4 py-4">
                                      <p className="text-sm font-bold text-red-bright">
                                        Delete {target.email ?? 'this user'}?
                                      </p>
                                      <p className="mt-1 text-sm leading-relaxed text-red-bright/90">
                                        This permanently deletes the account,
                                        all of their reports, and their
                                        photos — every report they filed and
                                        every photo they uploaded is removed
                                        with it. This cannot be undone.
                                      </p>
                                      <div className="mt-3 flex gap-2">
                                        <button
                                          type="button"
                                          disabled={deletingId === target.id}
                                          onClick={() => void handleDeleteUser(target)}
                                          className="rounded-lg bg-red-bright px-3.5 py-2 text-sm font-bold text-console-deep transition-all hover:brightness-95 active:scale-[0.97] disabled:opacity-50"
                                        >
                                          {deletingId === target.id
                                            ? 'Deleting…'
                                            : 'Confirm delete'}
                                        </button>
                                        <button
                                          type="button"
                                          disabled={deletingId === target.id}
                                          onClick={() => setConfirmDeleteId(null)}
                                          className="rounded-lg border border-panel-line bg-panel px-3.5 py-2 text-sm font-semibold text-console-text transition-all hover:border-console-line-strong disabled:opacity-50"
                                        >
                                          Cancel
                                        </button>
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              )}
                              </Fragment>
                            );
                          })}
                          {users.length === 0 && (
                            <tr>
                              <td colSpan={4} className="px-3 py-4 text-sm text-console-muted">
                                No profiles yet.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}
              </motion.section>
            </>
          )}

          <motion.p
            variants={riseVariants}
            className="mt-8 text-center text-xs leading-relaxed text-console-muted"
          >
            CivicTrace — every number above is computed from real rows.
            <br />
            Admin shell inspired by TailAdmin, the free React admin
            dashboard template (MIT).
          </motion.p>
        </motion.main>
      </div>
    </div>
  );
}
