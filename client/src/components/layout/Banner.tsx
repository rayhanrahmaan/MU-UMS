import type { ReactNode } from 'react';
import { BannerBands } from './Bands';

interface BannerProps {
  title: string;
  /** One line above the title. */
  intro?: string;
  children?: ReactNode;
}

/** The navy panel at the top of each dashboard. The free space on the right keeps text off the stripes. */
export function Banner({ title, intro, children }: BannerProps) {
  return (
    <header className="on-navy relative isolate mb-6 overflow-hidden rounded-card bg-navy text-white shadow-soft">
      <BannerBands />
      <div className="relative py-6 pr-28 pl-5 md:py-8 md:pr-60 md:pl-8">
        {intro && <p className="font-semibold text-white/80">{intro}</p>}
        <h1 className="text-2xl leading-tight font-extrabold break-words md:text-[30px]">{title}</h1>
        {children}
      </div>
    </header>
  );
}

/** Short facts below the title. */
export function BannerFacts({ facts }: { facts: [label: string, value: string][] }) {
  return (
    <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
      {facts.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-[13px] text-white/75">{label}</dt>
          <dd className="font-bold break-words tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
