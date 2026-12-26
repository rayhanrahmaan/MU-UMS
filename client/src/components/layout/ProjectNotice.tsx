import { university } from '@/config/university.js';
import { cx } from '@/lib/cx';

/** The last line of every signed-in page. Public pages show the same text in the footer. */
export function ProjectNotice({ className = 'mt-10 text-[13px] text-slate' }: { className?: string }) {
  return <p className={cx('text-center', className)}>{university.projectNotice}</p>;
}
