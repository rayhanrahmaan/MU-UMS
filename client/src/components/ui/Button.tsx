import type { ButtonHTMLAttributes } from 'react';
import { LoaderCircle } from 'lucide-react';
import { cx } from '@/lib/cx';

const styles = {
  primary: 'bg-royal text-white hover:bg-royal-dark',
  secondary: 'border border-line bg-white text-navy hover:border-field hover:bg-canvas',
  danger: 'bg-crimson text-white hover:bg-crimson-dark',
  quiet: 'text-royal hover:bg-royal/8',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof styles;
  size?: 'md' | 'sm';
  isLoading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  type = 'button',
  className,
  disabled,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-control font-semibold transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60',
        size === 'md' ? 'h-11 px-5' : 'h-9 px-3 text-[13px]',
        styles[variant],
        className,
      )}
      {...rest}
    >
      {isLoading && <LoaderCircle size={18} className="animate-spin" aria-hidden />}
      {children}
    </button>
  );
}
