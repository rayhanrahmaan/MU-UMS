import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { ProjectNotice } from '@/components/layout/ProjectNotice';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { PasswordField } from '@/components/ui/Field';
import { PageHeader } from '@/components/ui/Heading';
import { MainButton } from '@/components/ui/MainButton';
import { FormError } from '@/components/ui/States';
import { ApiError, messageOf } from '@/lib/api';
import { useAuth } from './AuthProvider';
import { isMismatch, NewPasswordFields } from './NewPasswordFields';

export function ChangePasswordPage() {
  const { user, changePassword, logout } = useAuth();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState('');
  const [passwords, setPasswords] = useState({ password: '', repeated: '' });
  const [error, setError] = useState<unknown>(null);
  const [isBusy, setIsBusy] = useState(false);
  if (!user) return <Navigate to="/" replace />;

  const isFirstLogin = user.mustChangePassword;
  const fields = error instanceof ApiError ? error.fields : {};

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (passwords.password !== passwords.repeated) return;
    setIsBusy(true);
    setError(null);
    try {
      await changePassword({ currentPassword, newPassword: passwords.password });
      await navigate('/app', { replace: true });
    } catch (problem) {
      setError(problem);
      setIsBusy(false);
    }
  }

  return (
    <>
      <PublicHeader />
      <main className="app-shell min-h-dvh">
        <div className="mx-auto max-w-[520px] px-4 py-10">
          <PageHeader
            title={isFirstLogin ? 'Choose your own password' : 'Change password'}
            description={
              isFirstLogin
                ? 'You signed in with a temporary password. Replace it to continue.'
                : 'Other devices will be signed out.'
            }
          />
          <Card>
            <form onSubmit={handleSubmit} className="space-y-2">
              <PasswordField
                label={isFirstLogin ? 'Temporary password' : 'Current password'}
                error={fields.currentPassword}
                value={currentPassword}
                onChange={(event) => setCurrentPassword(event.target.value)}
                autoComplete="current-password"
                required
              />
              <NewPasswordFields
                value={passwords}
                onChange={setPasswords}
                loginId={user.loginId}
                error={fields.newPassword}
              />
              {error !== null && Object.keys(fields).length === 0 && <FormError>{messageOf(error)}</FormError>}
              <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                <MainButton
                  status={isBusy ? 'loading' : 'idle'}
                  busyLabel="Saving"
                  disabled={isMismatch(passwords)}
                  className="sm:w-64"
                >
                  Save password
                </MainButton>
                {isFirstLogin ? (
                  <Button variant="secondary" size="lg" onClick={() => void logout().catch(setError)}>
                    Sign out
                  </Button>
                ) : (
                  <Button variant="secondary" size="lg" onClick={() => void navigate('/app')}>
                    Cancel
                  </Button>
                )}
              </div>
            </form>
          </Card>
          <ProjectNotice />
        </div>
      </main>
    </>
  );
}
