import { useState, type FormEvent } from 'react';
import { Check, GraduationCap, LockKeyhole, Presentation, ShieldCheck, UserRound, type LucideIcon } from 'lucide-react';
import { PORTALS, university, type Portal } from '@ums/shared';
import { Button } from '@/components/ui/Button';
import { Field, Input, PasswordInput } from '@/components/ui/Field';
import { SlidingBlock, useSlidingBlock } from '@/components/ui/SlidingBlock';
import { FormError } from '@/components/ui/States';
import { ApiError, messageOf } from '@/lib/api';
import { cx } from '@/lib/cx';
import { useAuth } from './AuthProvider';

interface PortalText {
  tab: string;
  icon: LucideIcon;
  idLabel: string;
  placeholder: string;
  hint?: string;
}

const portals: Record<Portal, PortalText> = {
  student: {
    tab: 'Student',
    icon: GraduationCap,
    idLabel: 'Student ID or email',
    placeholder: university.studentId.example,
  },
  teacher: { tab: 'Teacher', icon: Presentation, idLabel: 'Employee ID or email', placeholder: 'T-1001' },
  admin: {
    tab: 'Admin',
    icon: ShieldCheck,
    idLabel: 'Login ID or email',
    placeholder: 'admin',
    hint: 'Registrar staff also sign in here.',
  },
};

/** Long enough to see the check mark, short enough not to wait for it. */
const SUCCESS_MS = 500;

export function LoginCard() {
  const { login } = useAuth();
  const [portal, setPortal] = useState<Portal>('student');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<unknown>(null);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success'>('idle');
  const [isShaking, setIsShaking] = useState(false);
  const { listRef, block } = useSlidingBlock<HTMLDivElement>(portal);
  const { idLabel, placeholder, hint } = portals[portal];
  const fields = error instanceof ApiError ? error.fields : {};

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    // Enter can still submit the form while the button shows its check mark.
    if (status !== 'idle') return;
    setStatus('loading');
    setError(null);
    setIsShaking(false);
    try {
      // After this the page guard moves the user on.
      await login({ portal, identifier, password }, async () => {
        setStatus('success');
        await new Promise((resolve) => setTimeout(resolve, SUCCESS_MS));
      });
    } catch (problem) {
      setError(problem);
      setStatus('idle');
      setIsShaking(true);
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

      <div
        ref={listRef}
        role="group"
        aria-label="Account type"
        className="relative mt-6 grid grid-cols-3 gap-1 rounded-[14px] bg-canvas p-1"
      >
        <SlidingBlock block={block} />
        {PORTALS.map((item) => {
          const { tab, icon: Icon } = portals[item];
          const isSelected = item === portal;
          return (
            <button
              key={item}
              type="button"
              aria-pressed={isSelected}
              onClick={() => {
                setPortal(item);
                setError(null);
              }}
              className={cx(
                'group/tab relative flex h-11 items-center justify-center gap-1.5 rounded-[10px] text-sm font-bold transition motion-safe:active:scale-97',
                isSelected ? 'text-white' : 'text-navy hover:bg-crimson/8',
              )}
            >
              <Icon
                size={17}
                aria-hidden
                className={cx('transition', !isSelected && 'motion-safe:group-hover/tab:-translate-y-0.5')}
              />
              {tab}
            </button>
          );
        })}
      </div>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <Field label={idLabel} hint={hint} error={fields.identifier}>
          {(control) => (
            <Input
              {...control}
              icon={UserRound}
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
              icon={LockKeyhole}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
          )}
        </Field>
        {error !== null && Object.keys(fields).length === 0 && <FormError>{messageOf(error)}</FormError>}
        <div className={cx(isShaking && 'animate-shake')} onAnimationEnd={(event) => event.target === event.currentTarget && setIsShaking(false)}>
          <Button type="submit" isLoading={status === 'loading'} hasArrow={status === 'idle'} className="h-12 w-full">
            {status === 'success' && <Check size={20} strokeWidth={3} className="animate-pop" aria-hidden />}
            {{ idle: 'Sign in', loading: 'Signing in', success: 'Signed in' }[status]}
          </Button>
        </div>
        <p role="status" className="sr-only">
          {status === 'loading' && 'Signing in'}
          {status === 'success' && 'Signed in'}
        </p>
      </form>
      <p className="mt-5 text-[13px]">Forgot your password? Ask the administrator for a temporary one.</p>
    </section>
  );
}
