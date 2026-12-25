import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router';
import { AppLayout } from './components/layout/AppLayout';
import { FullPageLoading } from './components/ui/States';
import { ChangePasswordPage } from './features/auth/ChangePasswordPage';
import { RequireUser } from './features/auth/guards';
import { LoginPage } from './features/auth/LoginPage';
import { DashboardPage } from './features/dashboard/DashboardPage';

const AcademicsPage = lazy(() =>
  import('./features/academics/AcademicsPage').then((module) => ({ default: module.AcademicsPage })),
);
const AdminRoutinePage = lazy(() =>
  import('./features/routine/AdminRoutinePage').then((module) => ({ default: module.AdminRoutinePage })),
);
const UsersPage = lazy(() => import('./features/users/UsersPage').then((module) => ({ default: module.UsersPage })));

export function App() {
  return (
    <Suspense fallback={<FullPageLoading />}>
      <Routes>
        <Route path="/" element={<LoginPage />} />
        <Route path="/change-password" element={<ChangePasswordPage />} />
        <Route
          path="/app"
          element={
            <RequireUser>
              <AppLayout />
            </RequireUser>
          }
        >
          <Route index element={<DashboardPage />} />
          <Route element={<RequireUser roles={['admin']} />}>
            <Route path="routine" element={<AdminRoutinePage />} />
            <Route path="academics/:resource?" element={<AcademicsPage />} />
            <Route path="users/:group?" element={<UsersPage />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
