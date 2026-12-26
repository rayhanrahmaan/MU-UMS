import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

const tones = {
  positive: 'bg-[#e3f6ea] text-[#12693a]',
  caution: 'bg-[#fff1d6] text-[#8a5300]',
  problem: 'bg-[#fde8e8] text-crimson-dark',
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
        'inline-block rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap',
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}
