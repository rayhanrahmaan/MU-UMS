import { useState } from 'react';
import { CheckCheck } from 'lucide-react';
import { Navigate, useParams } from 'react-router';
import type { NoticeDto, Role } from '@ums/shared';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Pagination } from '@/components/ui/DataTable';
import { CardTitle, PageHeader } from '@/components/ui/Heading';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { TabLinks } from '@/components/ui/TabLinks';
import { useCurrentUser } from '@/features/auth/AuthProvider';
import { EventRows } from './EventRows';
import { NoticeDialog } from './NoticeDialog';
import { NoticeItem } from './NoticeItem';
import { useInbox, useMarkRead } from './queries';
import { WrittenEvents, WrittenNotices } from './writers';

const inboxTab = { to: '/app/notices/inbox', label: 'For me' };
const tabs: Partial<Record<Role, { to: string; label: string }[]>> = {
  admin: [
    inboxTab,
    { to: '/app/notices/written', label: 'All notices' },
    { to: '/app/notices/events', label: 'Events' },
  ],
  teacher: [inboxTab, { to: '/app/notices/written', label: 'My notices' }],
};

function Inbox() {
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<NoticeDto | null>(null);
  const query = useInbox(page, 15);
  const markRead = useMarkRead();
  const unread = query.data?.unread ?? 0;

  function renderList() {
    if (query.isPending) return <LoadingRows />;
    if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
    if (query.data.items.length === 0) return <EmptyState title="No notices yet">New ones appear here at once.</EmptyState>;
    return (
      <>
        <ul className="-mx-3 divide-y divide-[#edf0f7]">
          {query.data.items.map((notice) => (
            <NoticeItem key={notice.id} notice={notice} onOpen={() => setOpen(notice)} />
          ))}
        </ul>
        <Pagination data={query.data} onChange={setPage} />
      </>
    );
  }

  return (
    <div className="grid items-start gap-[22px] lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
      <Card labelledBy="inbox-title">
        <CardTitle
          id="inbox-title"
          action={
            unread > 0 && (
              <Button variant="soft" size="sm" isLoading={markRead.isPending} onClick={() => markRead.mutate(null)}>
                <CheckCheck size={16} aria-hidden /> Mark all as read
              </Button>
            )
          }
        >
          {unread > 0 ? `${unread} unread` : 'All read'}
        </CardTitle>
        <div className="mt-3">{renderList()}</div>
      </Card>
      <Card labelledBy="events-title">
        <CardTitle id="events-title">Upcoming events</CardTitle>
        <div className="mt-3">
          <EventRows />
        </div>
      </Card>
      {open && <NoticeDialog notice={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

export function NoticesPage() {
  const { tab } = useParams();
  const { role } = useCurrentUser();
  const items = tabs[role];
  const isKnown = tab === 'inbox' || items?.some((item) => item.to.endsWith(`/${tab}`));
  if (!isKnown) return <Navigate to="/app/notices/inbox" replace />;
  return (
    <>
      <PageHeader title="Notices" description="News for you, and the next events on campus." />
      {items && <TabLinks label="Notices" items={items} />}
      {tab === 'inbox' && <Inbox />}
      {tab === 'written' && <WrittenNotices />}
      {tab === 'events' && <WrittenEvents />}
    </>
  );
}
