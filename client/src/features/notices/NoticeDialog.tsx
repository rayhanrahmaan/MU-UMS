import { useEffect } from 'react';
import { paragraphsOf, type NoticeDto } from '@ums/shared';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { formatMoment } from '@/lib/format';
import { useMarkRead } from './queries';

/** The full text of a notice. Opening it marks it as read. */
export function NoticeDialog({ notice, onClose }: { notice: NoticeDto; onClose: () => void }) {
  const { mutate } = useMarkRead();
  const { id, isRead } = notice;
  useEffect(() => {
    if (!isRead) mutate(id);
  }, [id, isRead, mutate]);

  return (
    <Modal title={notice.title} onClose={onClose}>
      <p className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[13px] font-semibold">
        <Badge tone="navy">{notice.category}</Badge>
        <span className="tabular-nums">{formatMoment(notice.publishedAt)}</span>
      </p>
      <div className="mt-4 space-y-3 break-words">
        {paragraphsOf(notice.body).map((paragraph, index) => (
          <p key={index} className="whitespace-pre-line">
            {paragraph}
          </p>
        ))}
      </div>
      <p className="mt-6 border-t border-line pt-4 text-[13px] break-words">
        From {notice.author}, for {notice.audienceLabel}
      </p>
    </Modal>
  );
}
