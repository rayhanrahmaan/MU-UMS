import { useState, type FormEvent } from 'react';
import { IdCard, KeyRound } from 'lucide-react';
import { Link, Navigate, useNavigate } from 'react-router';
import {
  ACTIVATION_CODE_LENGTH,
  cleanActivationCode,
  findPasswordProblem,
  STUDENT_ID_PATTERN,
  university,
  type Portal,
} from '@ums/shared';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { CardTitle, PageHeader } from '@/components/ui/Heading';
import { MainButton } from '@/components/ui/MainButton';
import { FormError } from '@/components/ui/States';
import { api, ApiError, messageOf } from '@/lib/api';
import { useAuth } from './AuthProvider';
import { NewPasswordFields } from './NewPasswordFields';

const noErrors: Record<string, string> = {};

/** Turns an ID and a one-time code into an account with a password. The user signs in afterwards. */
export function ActivatePage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState<'code' | 'password'>('code');
  const [loginId, setLoginId] = useState('');
  const [code, setCode] = useState('');
  const [passwords, setPasswords] = useState({ password: '', repeated: '' });
  const [fields, setFields] = useState(noErrors);
  const [error, setError] = useState<unknown>(null);
  const [isBusy, setIsBusy] = useState(false);
  if (user) return <Navigate to="/app" replace />;

  /** Runs one request with the busy state and the errors of the form. */
  async function run(work: () => Promise<void>) {
    if (isBusy) return;
    setIsBusy(true);
    setFields(noErrors);
    setError(null);
    try {
      await work();
    } catch (problem) {
      const next = problem instanceof ApiError ? problem.fields : noErrors;
      setFields(next);
      setError(Object.keys(next).length === 0 ? problem : null);
    } finally {
      setIsBusy(false);
    }
  }

  function handleCode(event: FormEvent) {
    event.preventDefault();
    const next: Record<string, string> = {};
    if (loginId.trim() === '') next.loginId = 'Enter your ID';
    if (cleanActivationCode(code).length !== ACTIVATION_CODE_LENGTH) next.code = 'Enter the 8 characters of the code';
    if (Object.keys(next).length > 0) {
      setError(null);
      setFields(next);
      return;
    }
    void run(async () => {
      await api('/auth/activation/check', { method: 'POST', body: { loginId, code } });
      setStep('password');
    });
  }

  function handlePassword(event: FormEvent) {
    event.preventDefault();
    if (passwords.password !== passwords.repeated) return;
    const problem = findPasswordProblem(passwords.password, loginId);
    if (problem) {
      setError(null);
      setFields({ password: problem });
      return;
    }
    void run(async () => {
      await api('/auth/activate', { method: 'POST', body: { loginId, code, password: passwords.password } });
      const portal: Portal = STUDENT_ID_PATTERN.test(loginId.trim()) ? 'student' : 'teacher';
      await navigate('/', {
        replace: true,
        state: {
          notice: 'Your account is active. Sign in with your new password.',
          start: { portal, identifier: loginId.trim() },
        },
      });
    });
  }

  return (
    <>
      <PublicHeader />
      <main className="app-shell min-h-[60vh]">
        <div className="mx-auto max-w-[520px] px-4 py-10">
          <PageHeader
            title="Activate your account"
            description="For new students and teachers. The administrator gives you a code that works once."
          />
          <Card>
            <CardTitle>{step === 'code' ? 'Step 1 of 2: your ID and code' : 'Step 2 of 2: your password'}</CardTitle>
            {step === 'code' ? (
              <form noValidate onSubmit={handleCode} className="mt-5 space-y-2">
                <Field label="Student or employee ID" icon={IdCard} error={fields.loginId}>
                  {(control) => (
                    <input
                      {...control}
                      value={loginId}
                      onChange={(event) => setLoginId(event.target.value)}
                      placeholder={university.studentId.example}
                      maxLength={40}
                      autoComplete="username"
                      autoCapitalize="none"
                      spellCheck={false}
                      required
                    />
                  )}
                </Field>
                <Field
                  label="Activation code"
                  icon={KeyRound}
                  hint="8 letters and numbers. Capital letters and the dash do not matter."
                  error={fields.code}
                >
                  {(control) => (
                    <input
                      {...control}
                      value={code}
                      onChange={(event) => setCode(event.target.value)}
                      placeholder="ABCD-2345"
                      maxLength={20}
                      autoComplete="one-time-code"
                      autoCapitalize="characters"
                      spellCheck={false}
                      required
                    />
                  )}
                </Field>
                {error !== null && <FormError>{messageOf(error)}</FormError>}
                <div className="pt-2">
                  <MainButton status={isBusy ? 'loading' : 'idle'} busyLabel="Checking">
                    Continue
                  </MainButton>
                </div>
              </form>
            ) : (
              <form noValidate onSubmit={handlePassword} className="mt-4 space-y-2">
                {/* Password managers save the new password under this ID. */}
                <input type="hidden" name="username" autoComplete="username" value={loginId} readOnly />
                <p className="pb-2">
                  You activate <strong className="text-navy tabular-nums">{loginId.trim()}</strong>.
                </p>
                <NewPasswordFields
                  value={passwords}
                  onChange={setPasswords}
                  loginId={loginId}
                  error={fields.password}
                />
                {error !== null && <FormError>{messageOf(error)}</FormError>}
                <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                  <MainButton
                    status={isBusy ? 'loading' : 'idle'}
                    busyLabel="Activating"
                    disabled={passwords.password === '' || passwords.password !== passwords.repeated}
                    className="sm:w-64"
                  >
                    Activate account
                  </MainButton>
                  <Button
                    variant="secondary"
                    size="lg"
                    disabled={isBusy}
                    onClick={() => {
                      setError(null);
                      setFields(noErrors);
                      setStep('code');
                    }}
                  >
                    Back
                  </Button>
                </div>
              </form>
            )}
          </Card>
          <p className="mt-6">
            Already active?{' '}
            <Link to="/" className="link-line font-bold text-royal-dark">
              Sign in
            </Link>
          </p>
        </div>
      </main>
      <PublicFooter links={[{ href: '/', label: 'Sign in' }]} />
    </>
  );
}
