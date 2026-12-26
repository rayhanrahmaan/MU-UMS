import type { ReactNode } from 'react';
import { usePageTitle } from '@/lib/usePageTitle';

const Underline = () => <span aria-hidden className="mt-2 block h-1 w-11 bg-crimson" />;

/** The heading of the login page sections. Cards in the signed-in area use `CardTitle`. */
export function SectionHeading({ id, children, className }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <h2 id={id} className="text-xl leading-tight font-bold text-navy">
        {children}
      </h2>
      <Underline />
    </div>
  );
}

/** The title of a card in the signed-in area, with a slanted crimson mark. */
export function CardTitle({ id, children, action }: { id?: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <h2 id={id} className="flex min-w-0 items-center gap-3 text-[17px] leading-tight font-extrabold text-navy">
        <span aria-hidden className="h-[18px] w-[7px] shrink-0 -skew-x-[18deg] bg-crimson" />
        {children}
      </h2>
      {action}
    </div>
  );
}

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  usePageTitle(title);
  return (
    <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="flex items-center gap-3.5 text-2xl leading-tight font-extrabold text-navy md:text-[27px]">
          <span aria-hidden className="h-6 w-2 shrink-0 -skew-x-[18deg] bg-crimson" />
          {title}
        </h1>
        {description && <p className="mt-2 max-w-2xl">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}
