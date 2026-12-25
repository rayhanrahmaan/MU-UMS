import { useState, type ButtonHTMLAttributes, type PointerEvent } from 'react';
import { ArrowRight, LoaderCircle } from 'lucide-react';
import { cx } from '@/lib/cx';

const lift = 'motion-safe:enabled:hover:-translate-y-0.5';

const styles = {
  primary: `bg-royal text-white enabled:hover:bg-royal-dark enabled:hover:shadow-[0_10px_22px_-8px_rgb(37_99_235/0.6)] ${lift}`,
  danger: `bg-crimson text-white enabled:hover:bg-crimson-dark enabled:hover:shadow-[0_10px_22px_-8px_rgb(227_30_36/0.55)] ${lift}`,
  // The navy layer sits behind the text and grows from the left.
  secondary:
    'border border-line bg-white text-navy before:absolute before:-inset-px before:-z-10 before:origin-left before:scale-x-0 before:bg-navy before:transition-transform before:duration-250 enabled:hover:border-navy enabled:hover:text-white enabled:hover:before:scale-x-100',
  quiet: 'text-royal enabled:hover:bg-royal/8',
};

interface Ripple {
  key: number;
  size: number;
  left: number;
  top: number;
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof styles;
  size?: 'md' | 'sm';
  isLoading?: boolean;
  /** Adds an arrow that slides right on hover. For buttons that move the user forward. */
  hasArrow?: boolean;
}

export function Button({
  variant = 'primary',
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
  const [ripple, setRipple] = useState<Ripple | null>(null);

  function handlePointerDown(event: PointerEvent<HTMLButtonElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const radius = Math.hypot(box.width, box.height);
    setRipple({
      key: event.timeStamp,
      size: radius * 2,
      left: event.clientX - box.left - radius,
      top: event.clientY - box.top - radius,
    });
    onPointerDown?.(event);
  }

  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
      onPointerDown={handlePointerDown}
      className={cx(
        'group/button relative isolate inline-flex items-center justify-center gap-2 overflow-hidden rounded-control font-semibold transition motion-safe:enabled:active:translate-y-0 motion-safe:enabled:active:scale-97 disabled:cursor-not-allowed',
        disabled && !isLoading && 'opacity-60',
        size === 'md' ? 'h-11 px-5' : 'h-9 px-3 text-[13px]',
        styles[variant],
        className,
      )}
      {...rest}
    >
      {isLoading && <LoaderCircle size={18} className="animate-spin" aria-hidden />}
      {children}
      {hasArrow && (
        <ArrowRight
          size={size === 'md' ? 18 : 16}
          aria-hidden
          className="transition motion-safe:group-hover/button:translate-x-1"
        />
      )}
      {ripple && (
        <span
          key={ripple.key}
          aria-hidden
          onAnimationEnd={() => setRipple(null)}
          className="pointer-events-none absolute animate-ripple rounded-full bg-current motion-reduce:hidden"
          style={{ width: ripple.size, height: ripple.size, left: ripple.left, top: ripple.top }}
        />
      )}
    </button>
  );
}
