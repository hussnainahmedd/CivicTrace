import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../store/AuthContext';

/*
  The page after login — intentionally EMPTY for now.
  It is the slot where the next page (citizen dashboard) will be built.
  The route itself is the authorization demonstration (Week 9): only a
  signed-in user can reach it; everyone else is bounced to /login.
*/
export default function SignedInPage() {
  const { user, loading, signOut } = useAuth();
  const navigate = useNavigate();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-muted">Loading your session…</p>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  async function handleSignOut() {
    await signOut();
    navigate('/login', { replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between border-b border-line bg-white px-5 py-3 sm:px-8">
        <p className="text-base font-extrabold tracking-tight text-ink">
          CIVIC<span className="text-brand">TRACE</span>
        </p>
        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-muted sm:block">
            {user.label}
          </span>
          <span className="rounded-full bg-brand-tint px-2.5 py-1 text-xs font-semibold text-brand-dark">
            citizen
          </span>
          <button
            onClick={handleSignOut}
            className="rounded-lg border border-line px-3 py-1.5 text-sm font-medium text-ink transition-colors hover:border-muted/50"
          >
            Sign out
          </button>
        </div>
      </header>

      {/* Empty on purpose — the citizen dashboard is built here next. */}
      <main className="flex flex-1 items-center justify-center px-5">
        <p className="max-w-sm text-center text-sm text-muted">
          This page is intentionally empty. The citizen dashboard — your
          complaints, the live map and progress tracking — is the next page
          we build, and it will live here.
        </p>
      </main>
    </div>
  );
}
