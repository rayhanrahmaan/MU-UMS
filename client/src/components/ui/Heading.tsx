import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

const Underline = () => <span aria-hidden className="mt-2 block h-1 w-11 bg-crimson" />;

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

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, description, actions }: PageHeaderProps) {
  return (
    <header className={cx('mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between')}>
      <div>
        <h1 className="text-2xl leading-tight font-extrabold text-navy md:text-[28px]">{title}</h1>
        <Underline />
        {description && <p className="mt-3 max-w-2xl">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </header>
  );
}
