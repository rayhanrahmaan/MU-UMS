import type { ReactNode } from 'react';
import { cx } from '@/lib/cx';

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cx('rounded-card border border-line bg-white p-5 shadow-card md:p-6', className)}>{children}</div>
  );
}
