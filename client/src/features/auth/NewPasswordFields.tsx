import { PASSWORD_LEVELS, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH, passwordLevel } from '@ums/shared';
import { PasswordField } from '@/components/ui/Field';
import { cx } from '@/lib/cx';

const levelColours = ['bg-crimson', 'bg-caution', 'bg-royal', 'bg-positive'];

/** Four steps and a word, so the colour is never the only sign. */
function PasswordStrength({ password, loginId }: { password: string; loginId: string }) {
  const level = password ? passwordLevel(password, loginId) : -1;
  return (
    <div className="flex items-center gap-3 px-1 pb-3">
      <span aria-hidden className="grid flex-1 grid-cols-4 gap-1.5">
        {PASSWORD_LEVELS.map((name, index) => (
          <span
            key={name}
            className={cx('h-1.5 rounded-full transition', index <= level ? levelColours[level] : 'bg-[#e8ecf5]')}
          />
        ))}
      </span>
      <p aria-live="polite" className="w-32 text-right text-[13px] leading-5">
        Strength: <strong className="text-navy">{PASSWORD_LEVELS[level] ?? 'None'}</strong>
      </p>
    </div>
  );
}

interface NewPassword {
  password: string;
  repeated: string;
}

interface NewPasswordFieldsProps {
  value: NewPassword;
  onChange: (value: NewPassword) => void;
  /** The password must not contain it. */
  loginId: string;
  error?: string;
}

export const isMismatch = ({ password, repeated }: NewPassword) => repeated !== '' && repeated !== password;

/** A new password, typed twice, with a strength meter. */
export function NewPasswordFields({ value, onChange, loginId, error }: NewPasswordFieldsProps) {
  return (
    <>
      <PasswordField
        label="New password"
        hint={`At least ${PASSWORD_MIN_LENGTH} characters, with a letter and a number, without your ID.`}
        error={error}
        messageLines={2}
        value={value.password}
        onChange={(event) => onChange({ ...value, password: event.target.value })}
        maxLength={PASSWORD_MAX_LENGTH}
        autoComplete="new-password"
        required
      />
      <PasswordStrength password={value.password} loginId={loginId} />
      <PasswordField
        label="Repeat new password"
        error={isMismatch(value) ? 'The two passwords do not match' : undefined}
        value={value.repeated}
        onChange={(event) => onChange({ ...value, repeated: event.target.value })}
        maxLength={PASSWORD_MAX_LENGTH}
        autoComplete="new-password"
        required
      />
    </>
  );
}
