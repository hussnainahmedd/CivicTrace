import { Link, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../../store/AuthContext';
import LogoMark from '../../components/common/Logo';

/*
  File a Complaint — the next page in the build order. This is an
  honest placeholder in the same pattern the empty dashboard was:
  the route exists so the dashboard's report buttons land somewhere
  real, and the page itself says plainly that the form (photo
  upload, AI analysis card, map pin) is the next build step.
*/

const STEPS = [
  { n: '1', title: 'Pin it', text: 'Drop a pin on the real Islamabad map and add a photo.' },
  { n: '2', title: 'AI reads it', text: 'The trained models suggest the category and the department.' },
  { n: '3', title: 'It goes public', text: 'Your complaint joins the timeline and the department is assigned.' },
] as const;

export default function ReportPage() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper">
        <p className="text-sm text-muted">Loading your session…</p>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  return (
    <div className="flex min-h-screen flex-col bg-paper">
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center px-5 py-14 text-center">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 170, damping: 22 }}
          className="flex flex-col items-center"
        >
          <LogoMark size={60} />
          <p className="eyebrow mt-6 text-brand">File a complaint</p>
          <h1 className="mt-3 text-balance text-4xl font-extrabold tracking-tight text-ink">
            This form is the{' '}
            <span className="font-display font-medium italic text-brand">
              next page
            </span>{' '}
            we build.
          </h1>
          <p className="mt-3 max-w-md text-base leading-relaxed text-muted">
            The dashboard is live; the reporting form — photo upload,
            the AI analysis card and the map pin — comes next in the
            build order, wired to the complaints table.
          </p>

          <div className="mt-9 grid w-full gap-3 text-left sm:grid-cols-3">
            {STEPS.map((step) => (
              <div
                key={step.n}
                className="rounded-2xl border border-line bg-white p-4"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-tint text-xs font-extrabold text-brand-dark">
                  {step.n}
                </span>
                <h2 className="mt-3 text-sm font-extrabold text-ink">
                  {step.title}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted">
                  {step.text}
                </p>
              </div>
            ))}
          </div>

          <Link
            to="/dashboard"
            className="mt-9 rounded-xl bg-ink px-6 py-3.5 text-sm font-semibold text-white transition-all hover:bg-navy active:scale-[0.97]"
          >
            Back to your dashboard
          </Link>
        </motion.div>
      </main>
    </div>
  );
}
