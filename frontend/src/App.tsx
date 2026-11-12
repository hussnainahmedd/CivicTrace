import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './store/AuthContext';
import LoginPage from './pages/public/LoginPage';
import SignedInPage from './pages/citizen/SignedInPage';

/*
  App routes (Week 14 — React Router). Today the app has the login page
  and the post-login landing; each new page adds its route here, with
  role-protected areas (/dashboard, /department, /admin) as they are built.
*/
export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/dashboard" element={<SignedInPage />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </AuthProvider>
  );
}
