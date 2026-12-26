import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

interface CardProps {
  className?: string;
  /** Names the card for screen readers when it is a section of its own. */
  labelledBy?: string;
  children: ReactNode;
}

export function Card({ className, labelledBy, children }: CardProps) {
  const Tag = labelledBy ? 'section' : 'div';
  return (
    <Tag
      aria-labelledby={labelledBy}
      className={cx(
        'rounded-card border border-line bg-white p-5 shadow-card md:p-6 app:border-0 app:shadow-soft app:md:py-[22px]',
        className,
      )}
    >
      {children}
    </Tag>
  );
}
