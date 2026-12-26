import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cx } from '@/lib/cx';

interface RowProps {
  title: ReactNode;
  detail?: ReactNode;
  /** A time in front of the text. */
  time?: string;
  icon?: LucideIcon;
  iconTone?: 'info' | 'caution' | 'problem';
  /** A status label or a small action on the right. */
  end?: ReactNode;
  /** Light blue background, for the item that is on now or next. */
  isMarked?: boolean;
}

const iconTones = {
  info: 'bg-sky text-royal',
  caution: 'bg-[#fff1d6] text-[#8a5300]',
  problem: 'bg-[#fde8e8] text-crimson-dark',
};

/** Rows with thin lines between them. They stand directly in a card, without a box of their own. */
export const RowList = ({ children }: { children: ReactNode }) => (
  <ul className="-mx-3 divide-y divide-[#edf0f7]">{children}</ul>
);

export function Row({ title, detail, time, icon: Icon, iconTone = 'info', end, isMarked }: RowProps) {
  return (
    <li
      className={cx(
        'flex flex-wrap items-center gap-x-3.5 gap-y-2 rounded-control px-3 py-[13px] transition',
        isMarked ? 'bg-[#eef3ff]' : 'hover:bg-[#f3f6fd]',
      )}
    >
      {time && <span className="w-[52px] shrink-0 font-extrabold text-navy tabular-nums">{time}</span>}
      {Icon && (
        <span aria-hidden className={cx('grid size-11 shrink-0 place-items-center rounded-[13px]', iconTones[iconTone])}>
          <Icon size={20} />
        </span>
      )}
      <span className="min-w-0 flex-1 basis-36">
        <span className="block font-bold text-navy">{title}</span>
        {detail && <span className="block text-[13px]">{detail}</span>}
      </span>
      {end && <span className="ml-auto shrink-0">{end}</span>}
    </li>
  );
}
