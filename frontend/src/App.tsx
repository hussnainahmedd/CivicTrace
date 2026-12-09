import { lazy, Suspense, useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './store/AuthContext';
import PageLoading from './components/common/PageLoading';

/*
  App routes (Week 14 — React Router). The product flow starts at the
  public landing page, moves to login, and lands after sign-in on the
  dashboard. The public site is split into routed pages (home,
  how-it-works, platform, console, departments, AI, FAQ); the
  role-protected areas (/dashboard, /officer, /admin) are added here
  as they are built.

  Speed (2026-12-09): every route is lazy-loaded. The old build
  shipped the whole app — landing, login, maps, admin, officer,
  citizen — as one 1.9 MB JavaScript file, so every first visit
  sat on a blank white page for ~11 s on a normal connection while
  the bundle downloaded. Now each visit downloads only the chunk
  its page needs (the login chunk is a fraction of the old bundle),
  and the map library travels with the map chunks, not with the
  login form. While a chunk arrives, the Suspense fallback paints
  the branded loading shell immediately — a route change never
  blanks the page.
*/
const LandingPage = lazy(() => import('./pages/public/LandingPage'));
const HowItWorksPage = lazy(() =>
  import('./pages/public/PublicPages').then((m) => ({
    default: m.HowItWorksPage,
  })),
);
const PlatformPage = lazy(() =>
  import('./pages/public/PublicPages').then((m) => ({
    default: m.PlatformPage,
  })),
);
const ConsolePage = lazy(() =>
  import('./pages/public/PublicPages').then((m) => ({
    default: m.ConsolePage,
  })),
);
const DepartmentsPage = lazy(() =>
  import('./pages/public/PublicPages').then((m) => ({
    default: m.DepartmentsPage,
  })),
);
const AiPage = lazy(() =>
  import('./pages/public/PublicPages').then((m) => ({
    default: m.AiPage,
  })),
);
const FaqPage = lazy(() =>
  import('./pages/public/PublicPages').then((m) => ({
    default: m.FaqPage,
  })),
);
const MapPage = lazy(() => import('./pages/public/MapPage'));
const LoginPage = lazy(() => import('./pages/public/LoginPage'));
const AdminPage = lazy(() => import('./pages/admin/AdminPage'));
const DashboardPage = lazy(() => import('./pages/citizen/DashboardPage'));
const ReportPage = lazy(() => import('./pages/citizen/ReportPage'));
const ComplaintDetailPage = lazy(
  () => import('./pages/citizen/ComplaintDetailPage'),
);
const QueuePage = lazy(() => import('./pages/department/QueuePage'));
const OfficerComplaintPage = lazy(
  () => import('./pages/department/OfficerComplaintPage'),
);

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);

  return null;
}

export default function App() {
  return (
    <AuthProvider>
      <ScrollToTop />
      <Suspense fallback={<PageLoading message="Loading the page…" />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/platform" element={<PlatformPage />} />
          <Route path="/console" element={<ConsolePage />} />
          <Route path="/departments" element={<DepartmentsPage />} />
          <Route path="/ai" element={<AiPage />} />
          <Route path="/faq" element={<FaqPage />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/report" element={<ReportPage />} />
          <Route path="/complaints/:id" element={<ComplaintDetailPage />} />
          <Route path="/officer" element={<QueuePage />} />
          <Route
            path="/officer/complaints/:id"
            element={<OfficerComplaintPage />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </AuthProvider>
  );
}
