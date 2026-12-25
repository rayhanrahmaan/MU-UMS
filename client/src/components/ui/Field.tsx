import { useId, useState, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { CircleAlert, Eye, EyeOff, type LucideIcon } from 'lucide-react';
import { cx } from '@/lib/cx';

export const controlClass =
  'h-11 w-full rounded-control border border-field bg-white px-3.5 text-navy transition placeholder:text-field hover:border-navy focus:border-royal focus:ring-1 focus:ring-royal focus:shadow-[0_0_0_5px_rgb(37_99_235/0.16)] focus:outline-hidden disabled:bg-canvas disabled:text-slate aria-invalid:not-focus:border-crimson';

interface ControlProps {
  id: string;
  'aria-invalid': boolean | undefined;
  'aria-describedby': string | undefined;
}

interface FieldProps {
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  children: (control: ControlProps) => ReactNode;
}

/** Connects a label, a hint and an error message to one control. */
export function Field({ label, hint, error, optional, children }: FieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-semibold text-navy">
        {label}
        {optional && <span className="font-medium text-slate"> (optional)</span>}
      </label>
      {children({
        id,
        'aria-invalid': error ? true : undefined,
        'aria-describedby': error || hint ? messageId : undefined,
      })}
      <FieldMessage id={messageId} error={error} hint={hint} />
    </div>
  );
}

export function FieldMessage({ id, error, hint }: { id?: string; error?: string; hint?: string }) {
  if (error) {
    return (
      <p id={id} className="mt-1.5 flex items-start gap-1.5 text-[13px] font-semibold text-crimson-dark">
        <CircleAlert size={15} className="mt-0.5 shrink-0" aria-hidden />
        {error}
      </p>
    );
  }
  return hint ? (
    <p id={id} className="mt-1.5 text-[13px]">
      {hint}
    </p>
  ) : null;
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  icon?: LucideIcon;
}

export function Input({ className, icon: Icon, ...rest }: InputProps) {
  if (!Icon) return <input className={cx(controlClass, className)} {...rest} />;
  return (
    <div className="relative">
      <input className={cx('peer pl-11', controlClass, className)} {...rest} />
      <Icon
        size={18}
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-field transition peer-focus:text-royal"
      />
    </div>
  );
}

export function Select({ className, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select className={cx(controlClass, className)} {...rest} />;
}

export function PasswordInput(props: Omit<InputProps, 'type'>) {
  const [isVisible, setIsVisible] = useState(false);
  const Icon = isVisible ? EyeOff : Eye;
  return (
    <div className="relative">
      <Input {...props} type={isVisible ? 'text' : 'password'} className="pr-12" />
      <button
        type="button"
        onClick={() => setIsVisible((value) => !value)}
        aria-label={isVisible ? 'Hide password' : 'Show password'}
        className="absolute inset-y-0 right-0 grid w-11 place-items-center rounded-control text-slate transition hover:text-navy"
      >
        <Icon size={18} aria-hidden />
      </button>
    </div>
  );
}
