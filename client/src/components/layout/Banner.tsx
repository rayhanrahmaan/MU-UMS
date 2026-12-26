import type { ReactNode } from 'react';
import { BannerBands } from './Bands';

interface BannerProps {
  title: string;
  /** One line above the title. */
  intro?: string;
  /** One line below the title. */
  detail?: string;
  children?: ReactNode;
}

/** The navy panel at the top of each dashboard. The free space on the right keeps text off the stripes. */
export function Banner({ title, intro, detail, children }: BannerProps) {
  return (
    <header className="on-navy relative isolate mb-[22px] overflow-hidden rounded-[20px] bg-navy text-[#cdd4ee]">
      <BannerBands />
      <div className="relative py-[22px] pr-[132px] pl-5 md:py-[26px] md:pr-[180px] md:pl-[30px]">
        {intro && <p className="mb-1">{intro}</p>}
        <h1 className="text-[23px] leading-tight font-extrabold break-words text-white md:text-[27px]">{title}</h1>
        {detail && <p className="mt-1">{detail}</p>}
        {children}
      </div>
    </header>
  );
}

/** Short facts below the title. */
export function BannerFacts({ facts }: { facts: [label: string, value: string][] }) {
  return (
    <dl className="mt-[18px] flex flex-wrap gap-x-9 gap-y-3.5">
      {facts.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-[13px] text-[#b9c1e4]">{label}</dt>
          <dd className="text-lg leading-snug font-bold break-words text-white tabular-nums">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
