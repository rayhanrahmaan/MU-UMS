import { useState, type FormEvent } from 'react';
import { PORTALS, university, type Portal } from '@ums/shared';
import { Button } from '@/components/ui/Button';
import { Field, Input, PasswordInput } from '@/components/ui/Field';
import { FormError } from '@/components/ui/States';
import { ApiError, messageOf } from '@/lib/api';
import { cx } from '@/lib/cx';
import { useAuth } from './AuthProvider';

const portals: Record<Portal, { tab: string; idLabel: string; placeholder: string; hint?: string }> = {
  student: { tab: 'Student', idLabel: 'Student ID or email', placeholder: university.studentId.example },
  teacher: { tab: 'Teacher', idLabel: 'Employee ID or email', placeholder: 'T-1001' },
  admin: {
    tab: 'Admin',
    idLabel: 'Login ID or email',
    placeholder: 'admin',
    hint: 'Registrar staff also sign in here.',
  },
};

export function LoginCard() {
  const { login } = useAuth();
  const [portal, setPortal] = useState<Portal>('student');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [isBusy, setIsBusy] = useState(false);
  const { idLabel, placeholder, hint } = portals[portal];
  const fields = error instanceof ApiError ? error.fields : {};

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setIsBusy(true);
    setError(null);
    try {
      // On success the page guard moves the user on.
      await login({ portal, identifier, password });
    } catch (problem) {
      setError(problem);
      setIsBusy(false);
    }
  }

  return (
    <section
      aria-labelledby="login-title"
      className="w-full max-w-[440px] rounded-3xl border border-line bg-white p-6 shadow-raised sm:p-8"
    >
      <h2 id="login-title" className="text-2xl font-extrabold text-navy">
        Sign in
      </h2>
      <span aria-hidden className="mt-2 block h-1 w-11 bg-crimson" />

      <div role="group" aria-label="Account type" className="mt-6 grid grid-cols-3 gap-1 rounded-[14px] bg-canvas p-1">
        {PORTALS.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={item === portal}
            onClick={() => {
              setPortal(item);
              setError(null);
            }}
            className={cx(
              'h-10 rounded-[10px] text-sm font-bold transition',
              item === portal ? 'bg-crimson text-white' : 'text-navy hover:bg-white',
            )}
          >
            {portals[item].tab}
          </button>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <Field label={idLabel} hint={hint} error={fields.identifier}>
          {(control) => (
            <Input
              {...control}
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              placeholder={placeholder}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
              className="tabular-nums"
            />
          )}
        </Field>
        <Field label="Password" error={fields.password}>
          {(control) => (
            <PasswordInput
              {...control}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
          )}
        </Field>
        {error !== null && Object.keys(fields).length === 0 && <FormError>{messageOf(error)}</FormError>}
        <Button type="submit" isLoading={isBusy} className="h-12 w-full">
          Sign in
        </Button>
      </form>
      <p className="mt-5 text-[13px]">Forgot your password? Ask the administrator for a temporary one.</p>
    </section>
  );
}
