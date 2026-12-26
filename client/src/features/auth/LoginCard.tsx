import { useState, type FormEvent } from 'react';
import { CircleCheck, IdCard } from 'lucide-react';
import { Link } from 'react-router';
import { STUDENT_ID_PATTERN, university, type Portal } from '@ums/shared';
import { Field, PasswordField } from '@/components/ui/Field';
import { MainButton } from '@/components/ui/MainButton';
import { ApiError, messageOf } from '@/lib/api';
import { cx } from '@/lib/cx';
import { useAuth } from './AuthProvider';
import { LOGIN_PANEL_ID, RoleTabs, tabId } from './RoleTabs';

const portals: Record<Portal, { idLabel: string; placeholder: string; hint?: string }> = {
  student: { idLabel: 'Student ID or email', placeholder: university.studentId.example },
  teacher: { idLabel: 'Employee ID or email', placeholder: 'T-1001' },
  admin: { idLabel: 'Login ID or email', placeholder: 'admin', hint: 'Registrar staff also sign in here.' },
};

const LOGIN_CARD_ID = 'login-card';
const LOGIN_FIELD_ID = 'login-id';

/** Scrolls to the card and puts the cursor in the ID field. Used by links on the page. */
export function focusLogin() {
  document.getElementById(LOGIN_FIELD_ID)?.focus({ preventScroll: true });
  document.getElementById(LOGIN_CARD_ID)?.scrollIntoView({ block: 'center' });
}

/** Long enough to see the check mark, short enough not to wait for it. */
const SUCCESS_MS = 500;

interface LoginErrors {
  identifier?: string;
  /** Shown below the password, where two lines are kept free. */
  password?: string;
  isIdentifierInvalid?: boolean;
  isPasswordInvalid?: boolean;
}

/** Decides which field an error belongs to. A server or network problem marks no field. */
function toLoginErrors(error: unknown): LoginErrors {
  const fields = error instanceof ApiError ? error.fields : {};
  if (fields.identifier || fields.password) {
    return {
      ...fields,
      isIdentifierInvalid: Boolean(fields.identifier),
      isPasswordInvalid: Boolean(fields.password),
    };
  }
  const code = error instanceof ApiError ? error.code : '';
  return {
    password: messageOf(error),
    isIdentifierInvalid: code === 'BAD_CREDENTIALS' || code === 'WRONG_PORTAL',
    isPasswordInvalid: code === 'BAD_CREDENTIALS',
  };
}

export interface LoginStart {
  portal: Portal;
  identifier: string;
}

/** `notice` tells why the user has to sign in. `start` fills in the ID of an account that was just activated. */
export function LoginCard({ notice, start }: { notice?: string; start?: LoginStart }) {
  const { login } = useAuth();
  const [portal, setPortal] = useState<Portal>(start?.portal ?? 'student');
  const [identifier, setIdentifier] = useState(start?.identifier ?? '');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<LoginErrors>({});
  const [status, setStatus] = useState<'idle' | 'loading' | 'success'>('idle');
  const [isShaking, setIsShaking] = useState(false);
  const { idLabel, placeholder, hint } = portals[portal];
  const isValidStudentId = portal === 'student' && STUDENT_ID_PATTERN.test(identifier.trim());

  function fail(next: LoginErrors) {
    setErrors(next);
    setStatus('idle');
    setIsShaking(true);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    // Enter can still submit the form while the button shows its check mark.
    if (status !== 'idle') return;
    setIsShaking(false);

    const hasId = identifier.trim() !== '';
    if (!hasId || password === '') {
      fail({
        identifier: hasId ? undefined : 'Enter your ID or email',
        password: password === '' ? 'Enter your password' : undefined,
        isIdentifierInvalid: !hasId,
        isPasswordInvalid: password === '',
      });
      return;
    }

    setStatus('loading');
    setErrors({});
    try {
      // After this the page guard moves the user on.
      await login({ portal, identifier, password }, async () => {
        setStatus('success');
        await new Promise((resolve) => setTimeout(resolve, SUCCESS_MS));
      });
    } catch (problem) {
      fail(toLoginErrors(problem));
    }
  }

  return (
    <section
      id={LOGIN_CARD_ID}
      aria-labelledby="login-title"
      onAnimationEnd={(event) => event.target === event.currentTarget && setIsShaking(false)}
      className={cx(
        'w-full max-w-[440px] overflow-hidden rounded-[18px] bg-white shadow-[0_30px_70px_-20px_rgb(20_27_77/0.5)]',
        isShaking && 'animate-shake',
      )}
    >
      <header className="relative overflow-hidden bg-navy px-5 py-6 text-white sm:px-[34px]">
        <div aria-hidden className="absolute inset-0">
          <span className="band inset-y-0 -right-6 w-16 bg-crimson" />
          <span className="band inset-y-0 right-[52px] w-4 bg-[#A9AEB9]" />
        </div>
        <div className="relative pr-24">
          <h2 id="login-title" className="text-2xl leading-tight font-extrabold">
            Sign in
          </h2>
          <p className="mt-1 text-sm text-white/85">Choose your role to continue</p>
        </div>
      </header>

      <RoleTabs
        value={portal}
        onChange={(next) => {
          setPortal(next);
          setErrors({});
        }}
      />

      <form
        id={LOGIN_PANEL_ID}
        role="tabpanel"
        aria-labelledby={tabId(portal)}
        noValidate
        onSubmit={handleSubmit}
        className="px-5 pt-7 pb-7 sm:px-[34px]"
      >
        {notice && (
          <p role="status" className="mb-5 rounded-control bg-sky px-4 py-3 text-sm font-semibold text-royal-dark">
            {notice}
          </p>
        )}
        <Field
          id={LOGIN_FIELD_ID}
          label={idLabel}
          icon={IdCard}
          hint={hint}
          error={errors.identifier}
          isInvalid={errors.isIdentifierInvalid}
          trailing={
            isValidStudentId && (
              <span className="shrink-0 animate-pop pr-2 text-positive">
                <CircleCheck size={22} aria-hidden />
                <span className="sr-only">The student ID format is correct</span>
              </span>
            )
          }
        >
          {(control) => (
            <input
              {...control}
              value={identifier}
              onChange={(event) => {
                setIdentifier(event.target.value);
                setErrors({});
              }}
              placeholder={placeholder}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              required
            />
          )}
        </Field>
        <div className="mt-2">
          <PasswordField
            label="Password"
            error={errors.password}
            isInvalid={errors.isPasswordInvalid ?? false}
            messageLines={2}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setErrors({});
            }}
            autoComplete="current-password"
            required
          />
        </div>
        <MainButton status={status} busyLabel="Signing in" doneLabel="Signed in" className="mt-2">
          Sign in
        </MainButton>
        <p role="status" className="sr-only">
          {status === 'loading' && 'Signing in'}
          {status === 'success' && 'Signed in'}
        </p>
        <p className="mt-5 text-sm">
          First time here?{' '}
          <Link to="/activate" className="link-line font-bold text-royal-dark">
            Activate your account
          </Link>
        </p>
        <p className="mt-2 text-[13px]">Forgot your password? Ask the administrator for a new activation code.</p>
      </form>
    </section>
  );
}
