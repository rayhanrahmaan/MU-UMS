interface CreditMeterProps {
  used: number;
  max: number;
  /** Credits of the section under the pointer. */
  extra: number;
}

export function CreditMeter({ used, max, extra }: CreditMeterProps) {
  const percent = (value: number) => `${Math.min(100, Math.max(0, (value / Math.max(1, max)) * 100))}%`;
  const isOver = used + extra > max;
  return (
    <div>
      <p className="flex items-baseline justify-between gap-3">
        <span className="font-bold text-navy">Credits</span>
        <span className="tabular-nums">
          <strong className="text-2xl font-extrabold text-navy">{used}</strong>
          {extra > 0 && <strong className={isOver ? 'text-crimson-dark' : 'text-royal'}> + {extra}</strong>} of {max}
        </span>
      </p>
      <div
        role="meter"
        aria-label="Registered credits"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={used}
        className="relative mt-2 h-3 overflow-hidden rounded-full bg-navy/8"
      >
        <span
          className={`absolute inset-y-0 left-0 rounded-full transition-[width] ${isOver ? 'bg-crimson/50' : 'bg-royal/40'}`}
          style={{ width: percent(used + extra) }}
        />
        <span className="absolute inset-y-0 left-0 rounded-full bg-navy transition-[width]" style={{ width: percent(used) }} />
      </div>
    </div>
  );
}
