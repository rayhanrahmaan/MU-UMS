import type { ButtonHTMLAttributes } from 'react';
import { ArrowRight, LoaderCircle } from 'lucide-react';
import { cx } from '@/lib/cx';
import { useRipple } from './useRipple';

const sizes = { lg: 'h-[58px] px-6', md: 'h-11 px-5', sm: 'h-9 px-3 text-[13px]' };

const styles = {
  // The slanted crimson end is the same one as in `MainButton`. It sweeps across on hover.
  main: 'main-button bg-navy pr-14! text-white [--main-end:70px] enabled:hover:shadow-[0_12px_24px_-10px_rgb(20_27_77/0.6)] motion-safe:enabled:hover:-translate-y-0.5',
  danger: 'bg-[#fde8e9] text-crimson-dark enabled:hover:bg-crimson enabled:hover:text-white',
  // The navy layer sits behind the text and grows from the left.
  secondary:
    'border border-line bg-white text-navy before:absolute before:-inset-px before:-z-10 before:origin-left before:scale-x-0 before:bg-navy before:transition-transform before:duration-250 enabled:hover:border-navy enabled:hover:text-white enabled:hover:before:scale-x-100',
  soft: 'bg-sky text-royal-dark enabled:hover:bg-royal enabled:hover:text-white',
  /** Only for the login page. */
  quiet: 'text-royal enabled:hover:bg-royal/8',
};

// Every button has the same press, loading, disabled and focus states. Focus comes from index.css.
export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** `main` is the one main action of a section, `soft` a small action in a row or a form. */
  variant?: keyof typeof styles;
  /** `lg` matches the height of fields and the main button. */
  size?: 'lg' | 'md' | 'sm';
  isLoading?: boolean;
  /** Adds an arrow that slides right on hover. For buttons that move the user forward. */
  hasArrow?: boolean;
}

export function Button({
  variant = 'main',
  size = 'md',
  isLoading = false,
  hasArrow = false,
  type = 'button',
  className,
  disabled,
  children,
  onPointerDown,
  ...rest
}: ButtonProps) {
  const { ripple, startRipple } = useRipple();
  const isMain = variant === 'main';

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      data-status={isLoading ? 'loading' : 'idle'}
      onPointerDown={(event) => {
        startRipple(event);
        onPointerDown?.(event);
      }}
      className={cx(
        'group/button relative isolate inline-flex items-center justify-center gap-2 overflow-hidden rounded-control font-semibold transition motion-safe:enabled:active:translate-y-0 motion-safe:enabled:active:scale-97 disabled:cursor-not-allowed',
        disabled && !isLoading && 'opacity-60',
        sizes[size],
        styles[variant],
        className,
      )}
      {...rest}
    >
      {isMain && <span aria-hidden className="main-button-fill" />}
      {isLoading && <LoaderCircle size={18} className="animate-spin" aria-hidden />}
      {children}
      {isMain && !isLoading && (
        <ArrowRight
          size={18}
          aria-hidden
          className="absolute right-3.5 transition motion-safe:group-enabled/button:group-hover/button:translate-x-0.5"
        />
      )}
      {hasArrow && (
        <ArrowRight
          size={size === 'sm' ? 16 : 18}
          aria-hidden
          className="transition motion-safe:group-hover/button:translate-x-1"
        />
      )}
      {ripple}
    </button>
  );
}
