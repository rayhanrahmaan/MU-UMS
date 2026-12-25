import {
  useId,
  useState,
  type InputHTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type SelectHTMLAttributes,
} from 'react';
import { CircleAlert, Eye, EyeOff, LockKeyhole, TriangleAlert, type LucideIcon } from 'lucide-react';
import { cx } from '@/lib/cx';

interface ControlProps {
  id: string;
  className: string;
  /** Never empty, because the label position depends on `:placeholder-shown`. */
  placeholder: string;
  'aria-invalid': boolean | undefined;
  'aria-describedby': string;
}

interface FieldProps {
  label: string;
  id?: string;
  icon?: LucideIcon;
  hint?: string;
  warning?: string;
  error?: string;
  /** Marks the field red. Follows `error` when it is not set. */
  isInvalid?: boolean;
  optional?: boolean;
  /** Content at the right end of the field, such as a check mark or a button. */
  trailing?: ReactNode;
  /** Lines kept free below the field, so that a message does not move the form. */
  messageLines?: 1 | 2;
  children: (control: ControlProps) => ReactNode;
}

/** A field with its label inside. Pass the control props to one native input or select. */
export function Field({
  label,
  id: givenId,
  icon: Icon,
  hint,
  warning,
  error,
  isInvalid = Boolean(error),
  optional,
  trailing,
  messageLines = 1,
  children,
}: FieldProps) {
  const ownId = useId();
  const id = givenId ?? ownId;
  const messageId = `${id}-message`;
  return (
    <div>
      <div className="field-box" data-invalid={isInvalid}>
        {Icon && (
          <span className="field-icon">
            <Icon size={20} aria-hidden />
          </span>
        )}
        <div className="field-main">
          {children({
            id,
            className: 'field-input',
            placeholder: ' ',
            'aria-invalid': isInvalid || undefined,
            'aria-describedby': messageId,
          })}
          <label htmlFor={id} className="field-label">
            {label}
            {optional && ' (optional)'}
          </label>
        </div>
        {trailing}
      </div>
      <FieldMessage id={messageId} error={error} warning={warning} hint={hint} lines={messageLines} />
    </div>
  );
}

interface FieldMessageProps {
  id?: string;
  error?: string;
  warning?: string;
  hint?: string;
  lines?: 1 | 2;
}

export function FieldMessage({ id, error, warning, hint, lines = 1 }: FieldMessageProps) {
  const text = error ?? warning ?? hint;
  const Icon = error ? CircleAlert : warning ? TriangleAlert : null;
  return (
    <p
      id={id}
      aria-live="polite"
      className={cx(
        'mt-1.5 flex items-start gap-1.5 px-1 text-[13px] leading-5',
        lines === 2 ? 'min-h-10' : 'min-h-5',
        error && 'font-semibold text-crimson-dark',
        !error && warning && 'font-semibold text-caution',
      )}
    >
      {Icon && <Icon size={15} className="mt-[3px] shrink-0" aria-hidden />}
      {text}
    </p>
  );
}

interface PasswordFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'children'> {
  label: string;
  hint?: string;
  error?: string;
  isInvalid?: boolean;
  messageLines?: 1 | 2;
}

/** A password field with a show button and a Caps Lock warning. */
export function PasswordField({ label, hint, error, isInvalid, messageLines, ...input }: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isCapsLockOn, setIsCapsLockOn] = useState(false);
  const Icon = isVisible ? EyeOff : Eye;
  const checkCapsLock = (event: KeyboardEvent) => setIsCapsLockOn(event.getModifierState('CapsLock'));

  return (
    <Field
      label={label}
      icon={LockKeyhole}
      hint={hint}
      error={error}
      isInvalid={isInvalid}
      warning={isCapsLockOn ? 'Caps Lock is on' : undefined}
      messageLines={messageLines}
      trailing={
        <button
          type="button"
          onClick={() => setIsVisible((value) => !value)}
          aria-label={isVisible ? 'Hide password' : 'Show password'}
          className="grid size-10 shrink-0 place-items-center rounded-[10px] text-slate transition hover:bg-sky hover:text-royal"
        >
          <Icon size={20} aria-hidden />
        </button>
      }
    >
      {(control) => (
        <input
          {...control}
          {...input}
          type={isVisible ? 'text' : 'password'}
          autoCapitalize="none"
          spellCheck={false}
          onKeyDown={checkCapsLock}
          onKeyUp={checkCapsLock}
          onBlur={() => setIsCapsLockOn(false)}
        />
      )}
    </Field>
  );
}

// Compact controls for search, filters and rows inside a form, where a label does not fit.
const compactClass =
  'h-11 w-full rounded-control border border-soft bg-fill px-3.5 text-navy transition placeholder:text-field hover:bg-white focus:border-royal focus:bg-white focus:ring-1 focus:ring-royal focus:shadow-[0_0_0_5px_rgb(37_99_235/0.16)] focus:outline-hidden disabled:opacity-60';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  icon?: LucideIcon;
}

export function Input({ className, icon: Icon, ...rest }: InputProps) {
  if (!Icon) return <input className={cx(compactClass, className)} {...rest} />;
  return (
    <div className="relative">
      <input className={cx('peer pl-11', compactClass, className)} {...rest} />
      <Icon
        size={18}
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-field transition peer-focus:text-royal"
      />
    </div>
  );
}

export function Select({ className, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cx(compactClass, className)} {...rest} />;
}
