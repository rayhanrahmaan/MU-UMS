import { cx } from '@/lib/cx';

const tones = { royal: 'bg-royal', navy: 'bg-navy', positive: 'bg-positive', caution: 'bg-caution', problem: 'bg-crimson' };

interface ProgressBarProps {
  value: number;
  max: number;
  tone?: keyof typeof tones;
  className?: string;
}

/** Only a picture. The text next to it must hold the same numbers. */
export function ProgressBar({ value, max, tone = 'royal', className }: ProgressBarProps) {
  const percent = Math.min(100, Math.max(0, (value / Math.max(1, max)) * 100));
  return (
    <span aria-hidden className={cx('block h-[9px] overflow-hidden rounded-[5px] bg-[#e8ecf5]', className)}>
      <span className={cx('block h-full rounded-[5px]', tones[tone])} style={{ width: `${percent}%` }} />
    </span>
  );
}
