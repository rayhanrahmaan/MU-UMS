import { Navigate, Route, Routes } from 'react-router';
import { ChangePasswordPage } from './features/auth/ChangePasswordPage';
import { RequireUser } from './features/auth/guards';
import { LoginPage } from './features/auth/LoginPage';
import { DashboardPage } from './features/dashboard/DashboardPage';

export function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route path="/change-password" element={<ChangePasswordPage />} />
      <Route path="/app" element={<RequireUser />}>
        <Route index element={<DashboardPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
