import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

const tones = {
  positive: 'bg-positive/10 text-positive',
  caution: 'bg-caution/10 text-caution',
  problem: 'bg-crimson/10 text-crimson-dark',
  info: 'bg-sky text-royal-dark',
  neutral: 'bg-canvas text-slate',
  navy: 'bg-navy/8 text-navy',
};
export type Tone = keyof typeof tones;

/** A status label. The text always says what the colour means. */
export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span
      className={cx(
        'inline-block rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap app:rounded-full app:px-3',
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}
