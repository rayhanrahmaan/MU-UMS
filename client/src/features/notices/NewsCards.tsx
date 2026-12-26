import { useState } from 'react';
import type { NoticeDto } from '@ums/shared';
import { Card } from '@/components/ui/Card';
import { CardTitle } from '@/components/ui/Heading';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { CardLink, CardNote } from '@/features/dashboard/RoutineCards';
import { EventRows } from './EventRows';
import { NoticeDialog } from './NoticeDialog';
import { NoticeItem } from './NoticeItem';
import { useInbox } from './queries';

const ROWS = 3;

/** The newest notices on a dashboard. It shares its data with the bell. */
export function NoticesCard() {
  const query = useInbox();
  const [open, setOpen] = useState<NoticeDto | null>(null);
  const unread = query.data?.unread ?? 0;

  function renderList() {
    if (query.isPending) return <LoadingRows rows={ROWS} />;
    if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
    if (query.data.items.length === 0) return <EmptyState title="No notices yet" />;
    return (
      <ul className="-mx-3 divide-y divide-[#edf0f7]">
        {query.data.items.slice(0, ROWS).map((notice) => (
          <NoticeItem key={notice.id} notice={notice} onOpen={() => setOpen(notice)} />
        ))}
      </ul>
    );
  }

  return (
    <Card labelledBy="notices-title">
      <CardTitle id="notices-title" action={unread > 0 && <CardNote>{unread} unread</CardNote>}>
        Notices
      </CardTitle>
      <div className="mt-3">{renderList()}</div>
      <p className="mt-3">
        <CardLink to="/app/notices">See all notices</CardLink>
      </p>
      {open && <NoticeDialog notice={open} onClose={() => setOpen(null)} />}
    </Card>
  );
}

export const EventsCard = () => (
  <Card labelledBy="events-title">
    <CardTitle id="events-title">Upcoming events</CardTitle>
    <div className="mt-3">
      <EventRows limit={3} />
    </div>
  </Card>
);
