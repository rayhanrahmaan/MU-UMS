import type { ReactNode } from 'react';
import { CircleAlert, Inbox, TriangleAlert } from 'lucide-react';
import { messageOf } from '@/lib/api';
import { cx } from '@/lib/cx';
import { Button } from './Button';

export const Skeleton = ({ className }: { className?: string }) => (
  <div aria-hidden className={cx('animate-pulse rounded-control bg-line app:bg-navy/8', className)} />
);

export function LoadingRows({ rows = 5 }: { rows?: number }) {
  return (
    <div role="status" className="space-y-3">
      <span className="sr-only">Loading</span>
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className="h-12" />
      ))}
    </div>
  );
}

export function EmptyState({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-4 py-10 text-center">
      <Inbox
        size={32}
        strokeWidth={1.5}
        className="text-field app:size-16 app:rounded-full app:bg-sky app:p-4 app:text-royal"
        aria-hidden
      />
      <p className="mt-3 font-bold text-navy">{title}</p>
      {children && <p className="mt-1 max-w-md">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center px-4 py-10 text-center">
      <TriangleAlert size={32} strokeWidth={1.5} className="text-crimson app:size-16 app:rounded-full app:bg-crimson/8 app:p-4" aria-hidden />
      <p className="mt-3 max-w-md font-bold text-navy">{messageOf(error)}</p>
      {onRetry && (
        <Button variant="secondary" className="mt-5" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

export function FormError({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="flex items-start gap-2 rounded-control border border-crimson/30 bg-crimson/5 px-3.5 app:border-0 app:bg-crimson/8 py-3 text-sm font-semibold text-crimson-dark"
    >
      <CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden />
      {children}
    </p>
  );
}

export function FullPageLoading() {
  return (
    <div role="status" className="grid min-h-[60vh] place-items-center font-semibold text-navy">
      Loading
    </div>
  );
}
