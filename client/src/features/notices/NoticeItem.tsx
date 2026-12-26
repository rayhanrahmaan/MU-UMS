import type { NoticeDto } from '@ums/shared';
import { cx } from '@/lib/cx';
import { formatMoment } from '@/lib/format';

/** One notice in a list. An unread one has a crimson mark, bold text and a hidden word. */
export function NoticeItem({ notice, onOpen }: { notice: NoticeDto; onOpen: () => void }) {
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="flex w-full items-start gap-3 rounded-control px-3 py-3 text-left transition hover:bg-[#f3f6fd] focus-visible:-outline-offset-3"
      >
        <span
          aria-hidden
          className={cx('mt-1.5 h-3 w-1.5 shrink-0 -skew-x-[18deg]', notice.isRead ? 'bg-line' : 'bg-crimson')}
        />
        <span className="min-w-0 flex-1">
          <span className={cx('line-clamp-2 break-words text-navy', notice.isRead ? 'font-semibold' : 'font-extrabold')}>
            {!notice.isRead && <span className="sr-only">Unread: </span>}
            {notice.title}
          </span>
          <span className="mt-0.5 block text-[13px] break-words tabular-nums">
            {notice.category}, {formatMoment(notice.publishedAt)}
          </span>
        </span>
      </button>
    </li>
  );
}
