import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Portal, SessionDto, UserDto } from '@ums/shared';
import { ErrorState, FullPageLoading } from '@/components/ui/States';
import { api, ApiError, refreshSession, setAccessToken, setSessionEndedHandler } from '@/lib/api';
import { queryClient } from '@/lib/queryClient';

interface LoginValues {
  portal: Portal;
  identifier: string;
  password: string;
}

interface AuthValue {
  user: UserDto | null;
  /** `beforeEnter` runs after a correct password and before the page changes. */
  login: (values: LoginValues, beforeEnter?: () => Promise<void>) => Promise<void>;
  logout: () => Promise<void>;
  changePassword: (values: { currentPassword: string; newPassword: string }) => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserDto | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [error, setError] = useState<unknown>(null);

  const accept = useCallback((session: SessionDto | null) => {
    setAccessToken(session?.accessToken ?? null);
    setUser(session?.user ?? null);
  }, []);

  const restore = useCallback(async () => {
    setStatus('loading');
    try {
      accept(await refreshSession());
      setStatus('ready');
    } catch (problem) {
      if (problem instanceof ApiError && problem.status === 401) {
        accept(null);
        setStatus('ready');
      } else {
        setError(problem);
        setStatus('failed');
      }
    }
  }, [accept]);

  useEffect(() => {
    setSessionEndedHandler(() => {
      setUser(null);
      queryClient.clear();
    });
    void restore();
  }, [restore]);

  const value = useMemo<AuthValue>(
    () => ({
      user,
      async login(values, beforeEnter) {
        const session = await api<SessionDto>('/auth/login', { method: 'POST', body: values });
        await beforeEnter?.();
        queryClient.clear();
        accept(session);
      },
      async logout() {
        await api('/auth/logout', { method: 'POST' });
        accept(null);
        queryClient.clear();
      },
      async changePassword(values) {
        accept(await api<SessionDto>('/auth/change-password', { method: 'POST', body: values }));
      },
    }),
    [user, accept],
  );

  if (status === 'loading') return <FullPageLoading />;
  if (status === 'failed') return <ErrorState error={error} onRetry={() => void restore()} />;
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth needs an AuthProvider');
  return value;
}

/** For pages behind the sign-in guard, where a user always exists. */
export function useCurrentUser(): UserDto {
  const { user } = useAuth();
  if (!user) throw new Error('This page needs a signed-in user');
  return user;
}
