import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { cx } from '@/lib/cx';

const base =
  'relative isolate inline-flex shrink-0 items-center overflow-hidden rounded-control font-bold transition motion-safe:active:scale-97';

interface LinkProps {
  to: string;
  children: ReactNode;
}

/** A link that looks like the main button. `isOnNavy` is the white version for the banner. */
export function MainLink({ to, isOnNavy, children }: LinkProps & { isOnNavy?: boolean }) {
  return (
    <Link
      to={to}
      className={cx(
        base,
        'main-button group/main h-[50px] pr-[74px] pl-[22px] [--main-end:84px] motion-safe:hover:-translate-y-0.5',
        isOnNavy
          ? 'bg-white text-navy hover:text-white'
          : 'bg-navy text-white hover:shadow-[0_14px_26px_-12px_rgb(227_30_36/0.6)]',
      )}
    >
      <span aria-hidden className="main-button-fill" />
      {children}
      <ArrowRight
        size={20}
        aria-hidden
        className="absolute right-5 text-white transition motion-safe:group-hover/main:translate-x-1"
      />
    </Link>
  );
}

/** A link that looks like a small action. `about` tells screen readers what it acts on. */
export function SoftLink({ to, about, children }: LinkProps & { about?: string }) {
  return (
    <Link to={to} className={cx(base, 'h-11 bg-sky px-[18px] text-sm text-royal-dark hover:bg-royal hover:text-white')}>
      {children}
      {about && <span className="sr-only">: {about}</span>}
    </Link>
  );
}
