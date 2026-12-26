import { useState, type ReactNode } from 'react';
import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { Clock, MapPin } from 'lucide-react';
import { paragraphsOf, type EventDto, type PublicNewsDto, type PublicNoticeDto } from '@ums/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/Heading';
import { Modal } from '@/components/ui/Modal';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { api } from '@/lib/api';
import { dateParts, formatTime } from '@/lib/format';

const campusDateFormat = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Asia/Dhaka',
});
const campusDate = (value: string) => campusDateFormat.format(new Date(value));

// The crimson line sits on the left edge and grows on hover.
const itemClass =
  'group/item relative overflow-hidden rounded-card border border-line bg-white p-5 shadow-card transition before:absolute before:inset-y-0 before:left-0 before:w-1 before:origin-top before:scale-y-0 before:bg-crimson before:transition-transform hover:before:scale-y-100';
const titleClass = 'font-bold text-navy transition group-hover/item:text-royal';

const NoticeMeta = ({ notice }: { notice: PublicNoticeDto }) => (
  <div className="flex flex-wrap items-center gap-3 text-[13px] font-semibold">
    <Badge tone="navy">{notice.category}</Badge>
    <time dateTime={notice.publishedAt} className="tabular-nums">
      {campusDate(notice.publishedAt)}
    </time>
  </div>
);

function Announcements({ items }: { items: PublicNoticeDto[] }) {
  const [open, setOpen] = useState<PublicNoticeDto | null>(null);
  return (
    <>
      {items.length === 0 ? (
        <Card className="mt-6">
          <EmptyState title="No announcements yet">New announcements will appear here.</EmptyState>
        </Card>
      ) : (
        <ul className="mt-6 space-y-4">
          {items.map((notice) => (
            <li key={notice.id} className={itemClass}>
              <NoticeMeta notice={notice} />
              <h3 className={`mt-3 text-base break-words ${titleClass}`}>{notice.title}</h3>
              <p className="mt-1 line-clamp-2 break-words">{paragraphsOf(notice.body)[0]}</p>
              <Button variant="quiet" size="sm" hasArrow className="mt-2 -ml-3" onClick={() => setOpen(notice)}>
                Read more
                <span className="sr-only">: {notice.title}</span>
              </Button>
            </li>
          ))}
        </ul>
      )}
      {open && (
        <Modal title={open.title} onClose={() => setOpen(null)}>
          <NoticeMeta notice={open} />
          <div className="mt-4 space-y-3 break-words">
            {paragraphsOf(open.body).map((paragraph, index) => (
              <p key={index} className="whitespace-pre-line">
                {paragraph}
              </p>
            ))}
          </div>
        </Modal>
      )}
    </>
  );
}

function DateBlock({ value }: { value: string }) {
  const { day, month } = dateParts(value);
  return (
    <time
      dateTime={value}
      className="w-16 shrink-0 self-start overflow-hidden rounded-control text-center font-bold text-white"
    >
      <span className="block bg-crimson py-1 text-[13px]">{month}</span>
      <span className="block bg-navy py-2 text-2xl leading-none font-extrabold tabular-nums">{day}</span>
    </time>
  );
}

function Events({ items }: { items: EventDto[] }) {
  return (
    <>
      {items.length === 0 ? (
        <Card className="mt-6">
          <EmptyState title="No upcoming events">Dates for the semester will appear here.</EmptyState>
        </Card>
      ) : (
        <ul className="mt-6 space-y-4">
          {items.map((event) => (
            <li key={event.id} className={`flex gap-4 ${itemClass}`}>
              <DateBlock value={event.startsAt} />
              <div className="min-w-0 text-sm">
                <h3 className={`text-base leading-snug ${titleClass}`}>{event.title}</h3>
                <p className="mt-2 flex items-center gap-2 tabular-nums">
                  <Clock size={15} className="shrink-0 text-royal" aria-hidden />
                  {formatTime(event.startsAt)} to {formatTime(event.endsAt)}
                </p>
                <p className="mt-1 flex items-center gap-2">
                  <MapPin size={15} className="shrink-0 text-royal" aria-hidden />
                  {event.place}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function Section({
  id,
  title,
  query,
  render,
}: {
  id: string;
  title: string;
  query: UseQueryResult<PublicNewsDto>;
  render: (news: PublicNewsDto) => ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="min-w-0 scroll-mt-6">
      <SectionHeading id={id}>{title}</SectionHeading>
      {query.isSuccess ? (
        render(query.data)
      ) : (
        <Card className="mt-6">
          {query.isPending ? (
            <LoadingRows rows={4} />
          ) : (
            <ErrorState error={query.error} onRetry={() => void query.refetch()} />
          )}
        </Card>
      )}
    </section>
  );
}

/** The public notices and events. An admin writes them on the Notices page. */
export function NewsSections() {
  const query = useQuery({ queryKey: ['news'], queryFn: () => api<PublicNewsDto>('/news') });
  return (
    <>
      <Section
        id="announcements"
        title="Announcements"
        query={query}
        render={({ notices }) => <Announcements items={notices} />}
      />
      <Section id="events" title="Events" query={query} render={({ events }) => <Events items={events} />} />
    </>
  );
}
