import type { EventDto } from '@ums/shared';
import { formatShortDay, formatTime } from '@/lib/format';
import { Row, RowList } from '@/components/ui/Row';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { useUpcomingEvents } from './queries';

/** The campus day of an event. It does not depend on the time zone of the device. */
const campusDay = (value: string) =>
  new Date(value).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });

export function eventTimes({ startsAt, endsAt }: Pick<EventDto, 'startsAt' | 'endsAt'>): string {
  const [first, last] = [campusDay(startsAt), campusDay(endsAt)];
  if (first === last) return `${formatShortDay(first)}, ${formatTime(startsAt)} to ${formatTime(endsAt)}`;
  return `${formatShortDay(first)}, ${formatTime(startsAt)} to ${formatShortDay(last)}, ${formatTime(endsAt)}`;
}

export function EventRows({ limit }: { limit?: number }) {
  const query = useUpcomingEvents();
  if (query.isPending) return <LoadingRows rows={2} />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (query.data.length === 0) return <EmptyState title="No upcoming events" />;
  return (
    <RowList>
      {query.data.slice(0, limit).map((event) => (
        <Row
          key={event.id}
          title={<span className="break-words">{event.title}</span>}
          detail={
            <span className="tabular-nums">
              {eventTimes(event)}
              <span className="block break-words">{event.place}</span>
            </span>
          }
        />
      ))}
    </RowList>
  );
}
