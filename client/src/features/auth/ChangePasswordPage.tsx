import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { PASSWORD_MIN_LENGTH } from '@ums/shared';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field, PasswordInput } from '@/components/ui/Field';
import { PageHeader } from '@/components/ui/Heading';
import { FormError } from '@/components/ui/States';
import { ApiError, messageOf } from '@/lib/api';
import { useAuth } from './AuthProvider';

export function ChangePasswordPage() {
  const { user, changePassword, logout } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({ currentPassword: '', newPassword: '', repeated: '' });
  const [error, setError] = useState<unknown>(null);
  const [isBusy, setIsBusy] = useState(false);
  if (!user) return <Navigate to="/" replace />;

  const isFirstLogin = user.mustChangePassword;
  const fields = error instanceof ApiError ? error.fields : {};
  const isMismatch = values.repeated !== '' && values.repeated !== values.newPassword;

  const bind = (name: keyof typeof values, autoComplete: string) => ({
    value: values[name],
    onChange: (event: { target: { value: string } }) => setValues({ ...values, [name]: event.target.value }),
    autoComplete,
    required: true,
  });

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (values.newPassword !== values.repeated) return;
    setIsBusy(true);
    setError(null);
    try {
      await changePassword({ currentPassword: values.currentPassword, newPassword: values.newPassword });
      await navigate('/app', { replace: true });
    } catch (problem) {
      setError(problem);
      setIsBusy(false);
    }
  }

  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-[520px] px-4 py-10">
        <PageHeader
          title={isFirstLogin ? 'Choose your own password' : 'Change password'}
          description={
            isFirstLogin
              ? 'You signed in with a temporary password. Replace it to continue.'
              : 'Other devices will be signed out.'
          }
        />
        <Card>
          <form onSubmit={handleSubmit} className="space-y-5">
            <Field label={isFirstLogin ? 'Temporary password' : 'Current password'} error={fields.currentPassword}>
              {(control) => <PasswordInput {...control} {...bind('currentPassword', 'current-password')} />}
            </Field>
            <Field
              label="New password"
              hint={`At least ${PASSWORD_MIN_LENGTH} characters, with a letter and a number.`}
              error={fields.newPassword}
            >
              {(control) => <PasswordInput {...control} {...bind('newPassword', 'new-password')} />}
            </Field>
            <Field label="Repeat new password" error={isMismatch ? 'The two passwords do not match' : undefined}>
              {(control) => <PasswordInput {...control} {...bind('repeated', 'new-password')} />}
            </Field>
            {error !== null && Object.keys(fields).length === 0 && <FormError>{messageOf(error)}</FormError>}
            <div className="flex flex-wrap gap-3">
              <Button type="submit" isLoading={isBusy} disabled={isMismatch}>
                Save password
              </Button>
              {isFirstLogin ? (
                <Button variant="quiet" onClick={() => void logout().catch(setError)}>
                  Sign out
                </Button>
              ) : (
                <Button variant="quiet" onClick={() => void navigate('/app')}>
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </Card>
      </main>
    </>
  );
}
