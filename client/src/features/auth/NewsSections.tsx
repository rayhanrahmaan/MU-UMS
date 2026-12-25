import { useState } from 'react';
import { Clock, MapPin } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/Heading';
import { Modal } from '@/components/ui/Modal';
import { EmptyState } from '@/components/ui/States';
import { dateParts, formatDay, formatTime } from '@/lib/format';
import type { PublicEvent, PublicNotice } from './demoContent';

// The crimson line sits on the left edge and grows on hover.
const itemClass =
  'group/item relative overflow-hidden rounded-card border border-line bg-white p-5 shadow-card transition before:absolute before:inset-y-0 before:left-0 before:w-1 before:origin-top before:scale-y-0 before:bg-crimson before:transition-transform hover:before:scale-y-100';
const titleClass = 'font-bold text-navy transition group-hover/item:text-royal';

const NoticeMeta = ({ notice }: { notice: PublicNotice }) => (
  <div className="flex flex-wrap items-center gap-3 text-[13px] font-semibold">
    <Badge tone="navy">{notice.category}</Badge>
    <time dateTime={notice.date} className="tabular-nums">
      {formatDay(notice.date)}
    </time>
  </div>
);

export function AnnouncementsSection({ items }: { items: PublicNotice[] }) {
  const [open, setOpen] = useState<PublicNotice | null>(null);
  return (
    <section aria-labelledby="announcements" className="scroll-mt-6">
      <SectionHeading id="announcements">Announcements</SectionHeading>
      {items.length === 0 ? (
        <Card className="mt-6">
          <EmptyState title="No announcements yet">New announcements will appear here.</EmptyState>
        </Card>
      ) : (
        <ul className="mt-6 space-y-4">
          {items.map((notice) => (
            <li key={notice.id} className={itemClass}>
              <NoticeMeta notice={notice} />
              <h3 className={`mt-3 text-base ${titleClass}`}>{notice.title}</h3>
              <p className="mt-1">{notice.summary}</p>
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
          <div className="mt-4 space-y-3">
            {open.body.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
        </Modal>
      )}
    </section>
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

export function EventsSection({ items }: { items: PublicEvent[] }) {
  return (
    <section aria-labelledby="events" className="scroll-mt-6">
      <SectionHeading id="events">Events</SectionHeading>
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
    </section>
  );
}
