import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './store/AuthContext';
import LandingPage from './pages/public/LandingPage';
import {
  AiPage,
  ConsolePage,
  DepartmentsPage,
  FaqPage,
  HowItWorksPage,
  PlatformPage,
} from './pages/public/PublicPages';
import LoginPage from './pages/public/LoginPage';
import MapPage from './pages/public/MapPage';
import AdminPage from './pages/admin/AdminPage';
import DashboardPage from './pages/citizen/DashboardPage';
import ReportPage from './pages/citizen/ReportPage';
import ComplaintDetailPage from './pages/citizen/ComplaintDetailPage';
import QueuePage from './pages/department/QueuePage';
import OfficerComplaintPage from './pages/department/OfficerComplaintPage';

/*
  App routes (Week 14 — React Router). The product flow starts at the
  public landing page, moves to login, and lands after sign-in on the
  dashboard. The public site is split into routed pages (home,
  how-it-works, platform, console, departments, AI, FAQ); the
  role-protected areas (/dashboard, /officer, /admin) are added here
  as they are built.
*/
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
        <Route path="/officer/complaints/:id" element={<OfficerComplaintPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  );
}
