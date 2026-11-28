import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './store/AuthContext';
import LandingPage from './pages/public/LandingPage';
import LoginPage from './pages/public/LoginPage';
import DashboardPage from './pages/citizen/DashboardPage';
import ReportPage from './pages/citizen/ReportPage';
import ComplaintDetailPage from './pages/citizen/ComplaintDetailPage';
import QueuePage from './pages/department/QueuePage';
import OfficerComplaintPage from './pages/department/OfficerComplaintPage';

/*
  App routes (Week 14 — React Router). The product flow starts at the
  public landing page, moves to login, and lands after sign-in on the
  dashboard. Role-protected areas (/dashboard, /department, /admin)
  are added here as they are built.
*/
export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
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
