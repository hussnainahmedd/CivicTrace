import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { motion, type Variants } from 'framer-motion';
import { useAuth } from '../../store/AuthContext';
import {
  createAdminUser,
  fetchAdminOverview,
  fetchAdminUsers,
  updateAdminUser,
  type AdminOverviewData,
  type AdminUserData,
} from '../../services/api';
import {
  CATEGORY_LABELS,
  DEPARTMENTS,
  STATUS_META,
} from '../../types/complaint';
import { PASSWORD_RULES, validateEmail } from '../../utils/validators';
import Brand from '../../components/common/Brand';
import LogoMark from '../../components/common/Logo';

/*
  Admin console (Day 6) with analytics (Day 8) and user
  management (Day 7), built 2026-12-01. Everything on this page
  is computed from real complaint rows by the backend
  (GET /api/admin/overview) under migration 004's admin RLS —
  no invented totals. User management needs the Supabase service
  role on the backend; until the owner sets it, that section
  shows the backend's honest "not switched on yet" message
  instead of pretending accounts can be created.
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

type Role = AdminUserData['role'];

function formatDate(iso: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso));
}

function Bar({ value, max }: { value: number; max: number }) {
  return (
    <div className="h-2 flex-1 overflow-hidden rounded-full bg-line/70" aria-hidden>
      <div
        className="h-full rounded-full bg-brand"
        style={{ width: `${max > 0 ? Math.max(4, (value / max) * 100) : 0}%` }}
      />
    </div>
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

  // Create-user form (real-time validation, same rules as sign-up)
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<Role>('officer');
  const [department, setDepartment] = useState<string>(DEPARTMENTS[0]);
  const [creating, setCreating] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<
    Record<string, { role: Role; department: string }>
  >({});

  useEffect(() => {
    document.title = 'Admin console · CivicTrace';
  }, []);

  useEffect(() => {
    if (!accessToken) return;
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
  }, [accessToken]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper">
        <p className="text-sm text-muted">Loading your session…</p>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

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

  const maxDepartment = Math.max(
    1,
    ...(overview?.byDepartment.map((d) => d.total) ?? [1]),
  );
  const maxCategory = Math.max(
    1,
    ...(overview?.byCategory.map((c) => c.total) ?? [1]),
  );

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
        className="mx-auto w-full max-w-6xl px-5 py-9 sm:px-8 lg:py-11"
      >
        <motion.div variants={riseVariants}>
          <p className="eyebrow flex items-center gap-2.5 text-brand">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden />
            Admin console
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink sm:text-4xl">
            Every department, one view
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            Platform totals, analytics and user management — computed
            from real complaint rows, never invented.
          </p>
        </motion.div>

        {notice && (
          <motion.p
            variants={riseVariants}
            role="status"
            className="mt-5 rounded-2xl bg-brand-tint px-4 py-3 text-sm font-medium text-brand-dark"
          >
            {notice}
          </motion.p>
        )}
        {error && (
          <motion.p
            variants={riseVariants}
            role="alert"
            className="mt-5 rounded-2xl bg-[#f7e3e2] px-4 py-3 text-sm font-medium text-status-red"
          >
            {error}
          </motion.p>
        )}

        {state === 'loading' && (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-line/50" />
            ))}
          </div>
        )}

        {state === 'forbidden' && (
          <motion.div variants={riseVariants} className="mt-12 text-center">
            <div className="mx-auto w-fit opacity-90">
              <LogoMark size={52} />
            </div>
            <h2 className="mt-4 text-2xl font-extrabold tracking-tight text-ink">
              Administrators only
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
              Your account doesn't carry the admin role, so the
              console stays closed. Officers work from their
              department queue; citizens from their dashboard.
            </p>
            <Link
              to="/dashboard"
              className="mt-6 inline-block rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-white transition-all hover:bg-navy active:scale-[0.97]"
            >
              Back to your dashboard
            </Link>
          </motion.div>
        )}

        {state === 'unavailable' && (
          <motion.div variants={riseVariants} className="mt-12 text-center">
            <h2 className="text-2xl font-extrabold tracking-tight text-ink">
              The console can't be read right now
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
              The backend didn't answer — it may be waking up. Try
              again in a moment.
            </p>
          </motion.div>
        )}

        {state === 'ready' && overview && (
          <>
            <motion.section
              variants={riseVariants}
              aria-label="Platform totals"
              className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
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
                  className="rounded-2xl border border-line bg-white p-5 shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)]"
                >
                  <p className="text-4xl font-extrabold tracking-tight text-ink">
                    {stat.value}
                  </p>
                  <p className="mt-1 text-sm font-medium text-muted">
                    {stat.label}
                  </p>
                </div>
              ))}
            </motion.section>

            <div className="mt-6 grid items-start gap-6 lg:grid-cols-2">
              <motion.section
                variants={riseVariants}
                aria-label="Reports by department"
                className="rounded-2xl border border-line bg-white p-5 shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)] sm:p-6"
              >
                <h2 className="text-base font-extrabold tracking-tight text-ink">
                  Reports by department
                </h2>
                <ul className="mt-4 space-y-3">
                  {overview.byDepartment.map((dept) => (
                    <li key={dept.department}>
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="font-semibold text-ink">
                          {dept.department}
                        </span>
                        <span className="text-muted">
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
                    <li className="text-sm text-muted">
                      No reports filed yet.
                    </li>
                  )}
                </ul>
              </motion.section>

              <motion.section
                variants={riseVariants}
                aria-label="Analytics"
                className="rounded-2xl border border-line bg-white p-5 shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)] sm:p-6"
              >
                <h2 className="text-base font-extrabold tracking-tight text-ink">
                  Analytics
                </h2>
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="font-medium text-muted">
                      Average time to resolved
                    </dt>
                    <dd className="font-bold text-ink">
                      {overview.averageResolutionHours === null
                        ? '—'
                        : `${overview.averageResolutionHours} hours`}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between gap-3">
                    <dt className="font-medium text-muted">Closed reports</dt>
                    <dd className="font-bold text-ink">
                      {overview.totals.closed}
                    </dd>
                  </div>
                </dl>
                <h3 className="mt-5 text-sm font-extrabold tracking-tight text-ink">
                  By category
                </h3>
                <ul className="mt-3 space-y-3">
                  {overview.byCategory.map((cat) => (
                    <li key={cat.category}>
                      <div className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="font-semibold text-ink">
                          {CATEGORY_LABELS[cat.category] ?? cat.category}
                        </span>
                        <span className="text-muted">{cat.total}</span>
                      </div>
                      <div className="mt-1.5 flex">
                        <Bar value={cat.total} max={maxCategory} />
                      </div>
                    </li>
                  ))}
                </ul>
                <h3 className="mt-5 text-sm font-extrabold tracking-tight text-ink">
                  Hotspot areas
                </h3>
                {overview.hotspots.length > 0 ? (
                  <ul className="mt-2 space-y-1.5 text-sm text-muted">
                    {overview.hotspots.map((spot) => (
                      <li key={spot.area} className="flex justify-between gap-3">
                        <span>{spot.area}</span>
                        <span className="font-semibold text-ink">
                          {spot.total} reports
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-sm text-muted">
                    No area has reports yet.
                  </p>
                )}
              </motion.section>
            </div>

            <motion.section
              variants={riseVariants}
              aria-label="Recent reports"
              className="mt-6 rounded-2xl border border-line bg-white p-5 shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)] sm:p-6"
            >
              <h2 className="text-base font-extrabold tracking-tight text-ink">
                Recent reports across departments
              </h2>
              <ul className="mt-4 divide-y divide-line/80">
                {overview.recent.map((row) => (
                  <li
                    key={row.id}
                    className="flex flex-wrap items-center justify-between gap-3 py-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink">
                        {row.title}
                      </p>
                      <p className="text-xs text-muted">
                        {CATEGORY_LABELS[row.category] ?? row.category} ·{' '}
                        {row.department}
                        {row.area_label ? ` · ${row.area_label}` : ''} ·{' '}
                        {formatDate(row.created_at)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS_META[row.status].chip}`}
                    >
                      {STATUS_META[row.status].label}
                    </span>
                  </li>
                ))}
                {overview.recent.length === 0 && (
                  <li className="py-3 text-sm text-muted">
                    No reports filed yet.
                  </li>
                )}
              </ul>
            </motion.section>

            <motion.section
              variants={riseVariants}
              aria-label="User management"
              className="mt-6 rounded-2xl border border-line bg-white p-5 shadow-[0_18px_38px_-26px_rgb(23_43_58/0.35)] sm:p-6"
            >
              <h2 className="text-base font-extrabold tracking-tight text-ink">
                User management
              </h2>
              {usersPending ? (
                <p className="mt-3 rounded-xl bg-[#fbf3df] px-4 py-3 text-sm leading-relaxed text-status-amber">
                  {usersPending}
                </p>
              ) : (
                <>
                  <form
                    className="mt-4 grid gap-4 rounded-2xl bg-paper p-4 sm:grid-cols-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleCreate();
                    }}
                  >
                    <label className="block">
                      <span className="text-xs font-bold uppercase tracking-wide text-muted">
                        Email
                      </span>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="officer@example.com"
                        className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
                      />
                      {emailError && (
                        <span role="alert" className="mt-1 block text-xs font-medium text-status-red">
                          {emailError}
                        </span>
                      )}
                    </label>
                    <label className="block">
                      <span className="text-xs font-bold uppercase tracking-wide text-muted">
                        Temporary password
                      </span>
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
                      />
                      <span className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
                        {PASSWORD_RULES.map((rule) => (
                          <span
                            key={rule.label}
                            className={
                              rule.test(password)
                                ? 'font-semibold text-brand-dark'
                                : 'text-muted'
                            }
                          >
                            {rule.test(password) ? '✓' : '○'} {rule.label}
                          </span>
                        ))}
                      </span>
                    </label>
                    <label className="block">
                      <span className="text-xs font-bold uppercase tracking-wide text-muted">
                        Role
                      </span>
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value as Role)}
                        className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
                      >
                        <option value="officer">Officer</option>
                        <option value="admin">Admin</option>
                        <option value="citizen">Citizen</option>
                      </select>
                    </label>
                    <label className="block">
                      <span className="text-xs font-bold uppercase tracking-wide text-muted">
                        Department
                      </span>
                      <select
                        value={department}
                        disabled={role !== 'officer'}
                        onChange={(e) => setDepartment(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25 disabled:opacity-50"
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

                  <ul className="mt-5 divide-y divide-line/80">
                    {users.map((target) => {
                      const draft = drafts[target.id] ?? {
                        role: target.role,
                        department: target.department ?? DEPARTMENTS[0],
                      };
                      const changed =
                        draft.role !== target.role ||
                        (draft.role === 'officer' &&
                          draft.department !== target.department);
                      return (
                        <li
                          key={target.id}
                          className="flex flex-wrap items-center gap-3 py-3.5"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-ink">
                              {target.email ?? target.full_name ?? target.id}
                            </p>
                            <p className="text-xs text-muted">
                              {target.role}
                              {target.department
                                ? ` · ${target.department}`
                                : ''}{' '}
                              · joined {formatDate(target.created_at)}
                            </p>
                          </div>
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
                            className="rounded-lg border border-line bg-white px-2.5 py-2 text-sm font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25"
                          >
                            <option value="citizen">Citizen</option>
                            <option value="officer">Officer</option>
                            <option value="admin">Admin</option>
                          </select>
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
                            className="max-w-[220px] rounded-lg border border-line bg-white px-2.5 py-2 text-sm font-medium text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/25 disabled:opacity-50"
                          >
                            {DEPARTMENTS.map((d) => (
                              <option key={d} value={d}>
                                {d}
                              </option>
                            ))}
                          </select>
                          <button
                            type="button"
                            disabled={!changed || savingId === target.id}
                            onClick={() => void handleSaveUser(target)}
                            className="rounded-lg bg-ink px-3.5 py-2 text-sm font-semibold text-white transition-all hover:bg-navy active:scale-[0.97] disabled:opacity-40"
                          >
                            {savingId === target.id ? 'Saving…' : 'Save'}
                          </button>
                        </li>
                      );
                    })}
                    {users.length === 0 && (
                      <li className="py-3 text-sm text-muted">
                        No profiles yet.
                      </li>
                    )}
                  </ul>
                </>
              )}
            </motion.section>
          </>
        )}

        <motion.p
          variants={riseVariants}
          className="mt-8 text-center text-xs text-muted"
        >
          CivicTrace · Demonstration platform — every number above is
          computed from real rows.
        </motion.p>
      </motion.main>
    </div>
  );
}
