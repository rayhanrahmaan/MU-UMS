import { useEffect, useRef, useState } from 'react';
import { BriefcaseBusiness, GraduationCap, School, Users, type LucideIcon } from 'lucide-react';
import { SectionHeading } from '@/components/ui/Heading';
import { university } from '@/config/university.js';
import { cx } from '@/lib/cx';

const icons: Record<string, LucideIcon> = {
  students: Users,
  faculty: BriefcaseBusiness,
  campus: School,
  alumni: GraduationCap,
};

const COUNT_MS = 1200;

/** Goes from 0 to 1 once, when the element first comes into view. */
function useCountProgress<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [progress, setProgress] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 0,
  );
  const isDone = useRef(progress === 1);

  useEffect(() => {
    const element = ref.current;
    if (!element || isDone.current) return;
    let frame = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const time = Math.min(1, Math.max(0, now - start) / COUNT_MS);
          setProgress(1 - (1 - time) ** 3);
          if (time < 1) frame = requestAnimationFrame(tick);
          else isDone.current = true;
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.25 },
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  return { ref, progress };
}

/** Scales the number inside a text such as "6,000+" and keeps the rest of it. */
const scaleValue = (value: string, progress: number) =>
  value.replace(/[\d,]+/, (digits) =>
    Math.round(Number(digits.replaceAll(',', '')) * progress).toLocaleString('en-US'),
  );

export function GlanceSection() {
  const { ref, progress } = useCountProgress<HTMLUListElement>();
  return (
    <section aria-labelledby="glance" className="mx-auto max-w-[1200px] scroll-mt-6 px-4 py-14 md:px-8">
      <SectionHeading id="glance">University at a Glance</SectionHeading>
      <ul ref={ref} className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-[1.45fr_1fr_1fr_1fr]">
        {university.stats.map(({ value, label, note, icon }, index) => {
          const Icon = icons[icon] ?? School;
          const isMain = index === 0;
          return (
            <li
              key={label}
              className={cx(
                'group/stat @container relative flex flex-col overflow-hidden rounded-card border p-6 shadow-card transition hover:border-royal hover:shadow-raised motion-safe:hover:-translate-y-1',
                isMain ? 'border-navy bg-navy text-white' : 'border-line bg-white',
              )}
            >
              {isMain && (
                <span aria-hidden className="absolute top-0 right-8 flex h-20 -skew-x-[18deg] gap-1.5">
                  <span className="w-6 bg-crimson" />
                  <span className="w-3 bg-[#A9AEB9]" />
                </span>
              )}
              <span className="grid size-12 place-items-center rounded-control bg-royal text-white transition group-hover/stat:bg-crimson">
                <Icon size={24} aria-hidden />
              </span>
              {/* cqi follows the width of the card, so a long number shrinks instead of breaking. */}
              <p
                className={cx(
                  'mt-6 leading-none font-extrabold whitespace-nowrap tabular-nums',
                  isMain ? 'text-[min(52px,24cqi)] lg:text-[min(60px,24cqi)]' : 'text-[min(36px,20cqi)] text-navy',
                )}
              >
                <span aria-hidden>{scaleValue(value, progress)}</span>
                <span className="sr-only">{value}</span>
              </p>
              <p className={cx('mt-3 font-bold', isMain ? 'text-lg' : 'text-navy')}>{label}</p>
              <p className={cx('mt-1 text-sm', isMain && 'text-white/85')}>{note}</p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
