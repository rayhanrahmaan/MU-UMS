import type { ButtonHTMLAttributes } from 'react';
import { ArrowRight, Check, LoaderCircle } from 'lucide-react';
import { cx } from '@/lib/cx';
import { useRipple } from './useRipple';

interface MainButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  status?: 'idle' | 'loading' | 'success';
  busyLabel?: string;
  doneLabel?: string;
}

/** The large main button that completes a form. Navy, with a slanted crimson part that sweeps across on hover. */
export function MainButton({
  status = 'idle',
  busyLabel = 'Working',
  doneLabel = 'Done',
  type = 'submit',
  disabled,
  className,
  children,
  onPointerDown,
  ...rest
}: MainButtonProps) {
  const { ripple, startRipple } = useRipple();
  const isIdle = status === 'idle';
  return (
    <button
      type={type}
      disabled={disabled || !isIdle}
      aria-busy={status === 'loading' || undefined}
      data-status={status}
      onPointerDown={(event) => {
        startRipple(event);
        onPointerDown?.(event);
      }}
      className={cx(
        'main-button group/main relative isolate flex h-[58px] w-full items-center overflow-hidden rounded-control bg-navy pr-20 pl-6 text-left text-base font-bold text-white transition enabled:hover:shadow-[0_14px_26px_-10px_rgb(20_27_77/0.6)] motion-safe:enabled:hover:-translate-y-0.5 motion-safe:enabled:active:translate-y-0 motion-safe:enabled:active:scale-97 disabled:cursor-not-allowed',
        disabled && isIdle && 'opacity-60',
        className,
      )}
      {...rest}
    >
      <span aria-hidden className="main-button-fill" />
      {isIdle ? (
        <>
          <span className="truncate">{children}</span>
          <ArrowRight
            size={22}
            aria-hidden
            className="absolute right-6 transition motion-safe:group-enabled/main:group-hover/main:translate-x-1"
          />
        </>
      ) : (
        <span className="absolute inset-0 flex items-center justify-center gap-2.5">
          {status === 'loading' ? (
            <LoaderCircle size={20} className="animate-spin" aria-hidden />
          ) : (
            <Check size={22} strokeWidth={3} className="animate-pop" aria-hidden />
          )}
          {status === 'loading' ? busyLabel : doneLabel}
        </span>
      )}
      {ripple}
    </button>
  );
}
