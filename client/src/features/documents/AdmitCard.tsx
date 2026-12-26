import { CalendarClock, LockKeyhole, type LucideIcon } from 'lucide-react';
import type { AdmitCardDto, AdmitCardState } from '@ums/shared';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { DownloadButton } from '@/components/ui/DownloadButton';
import { CardTitle } from '@/components/ui/Heading';
import { Row, RowList } from '@/components/ui/Row';
import { ErrorState, LoadingRows } from '@/components/ui/States';
import { useCurrentUser } from '@/features/auth/AuthProvider';
import { formatWeekday } from '@/lib/format';
import { useAdmitCard } from './queries';

/** `short` stands on the dashboard, `text` on the documents page. */
export const admitCardStates: Record<AdmitCardState, { short: string; title: string; text: string }> = {
  ready: { short: 'Ready to download', title: 'Ready', text: '' },
  dues: {
    short: 'Locked, dues are not cleared',
    title: 'Your admit card is locked',
    text: 'Your dues are not cleared. Pay them and contact the accounts office. The card opens as soon as the office marks them as cleared.',
  },
  no_semester: { short: 'No semester is active', title: 'No semester is active', text: 'Come back when the next semester starts.' },
  no_courses: {
    short: 'No registered course',
    title: 'You have no registered course',
    text: 'The admit card lists your registered courses. Register first.',
  },
  no_exams: {
    short: 'Waiting for the exam schedule',
    title: 'The exam schedule is not ready',
    text: 'The card opens when the first of your exams has a date.',
  },
};

function LockedCard({ state }: { state: Exclude<AdmitCardState, 'ready'> }) {
  const Icon: LucideIcon = state === 'dues' ? LockKeyhole : CalendarClock;
  const { title, text } = admitCardStates[state];
  return (
    <div className="flex items-start gap-4 rounded-control bg-[#fff1d6] p-5 text-[#8a5300]">
      <Icon size={30} className="mt-0.5 shrink-0" aria-hidden />
      <div className="min-w-0">
        <p className="text-[17px] font-extrabold">{title}</p>
        <p className="mt-1 font-semibold">{text}</p>
      </div>
    </div>
  );
}

function OpenCard({ card }: { card: AdmitCardDto }) {
  const { student } = useCurrentUser();
  return (
    <>
      <RowList>
        {card.courses.map(({ name, title, exam }) => (
          <Row
            key={name}
            title={title}
            detail={name}
            end={
              exam ? (
                <span className="block text-right text-[13px] tabular-nums">
                  <span className="block font-bold text-navy">
                    {formatWeekday(exam.date)}, {exam.start} to {exam.end}
                  </span>
                  {exam.room}
                </span>
              ) : (
                <Badge tone="caution">Not set yet</Badge>
              )
            }
          />
        ))}
      </RowList>
      <p className="mt-4 mb-5 text-[13px]">
        The PDF always holds the newest schedule. Download it again before the first exam.
      </p>
      <DownloadButton
        variant="main"
        path="/admit-cards/mine/pdf"
        fileName={`Admit-card-${student?.studentId ?? ''}.pdf`}
        label="Download admit card"
      />
    </>
  );
}

export function AdmitCard() {
  const query = useAdmitCard();
  return (
    <Card labelledBy="admit-title">
      <CardTitle id="admit-title">{query.data?.semester ? `Admit card, ${query.data.semester}` : 'Admit card'}</CardTitle>
      <div className="mt-4">
        {query.isPending ? (
          <LoadingRows rows={3} />
        ) : query.isError ? (
          <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        ) : query.data.state === 'ready' ? (
          <OpenCard card={query.data} />
        ) : (
          <LockedCard state={query.data.state} />
        )}
      </div>
    </Card>
  );
}
