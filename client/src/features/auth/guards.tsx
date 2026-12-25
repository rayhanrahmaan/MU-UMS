import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import type { Role } from '@ums/shared';
import { useAuth } from './AuthProvider';

/** Sends guests to the login page and new users to the password page. */
export function RequireUser({ roles, children }: { roles?: Role[]; children?: ReactNode }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  if (!user) return <Navigate to="/" replace state={{ from: pathname }} />;
  if (user.mustChangePassword) return <Navigate to="/change-password" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/app" replace />;
  return children ?? <Outlet />;
}
