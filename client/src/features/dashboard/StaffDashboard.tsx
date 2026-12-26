import { useQuery } from '@tanstack/react-query';
import type { Page, TranscriptDto } from '@ums/shared';
import { Banner, BannerFacts } from '@/components/layout/Banner';
import { roleLabels } from '@/components/layout/navigation';
import { Badge } from '@/components/ui/Badge';
import { MainLink } from '@/components/ui/ButtonLink';
import { Card } from '@/components/ui/Card';
import { CardTitle } from '@/components/ui/Heading';
import { Row, RowList } from '@/components/ui/Row';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { useCurrentUser } from '@/features/auth/AuthProvider';
import { NoticesCard } from '@/features/notices/NewsCards';
import { transcriptLabels } from '@/features/transcripts/transcriptView';
import { api } from '@/lib/api';
import { formatDay, formatMoment } from '@/lib/format';
import { windowLabels, windowOf } from '@/lib/registrationWindow';
import { useActiveSemester } from '@/lib/semester';
import { SemesterMeter } from './SemesterMeter';

function NewestTranscripts() {
  const query = useQuery({
    queryKey: ['transcripts', 'list', 'newest'],
    queryFn: () => api<Page<TranscriptDto>>('/transcripts', { query: { pageSize: 5 } }),
  });
  if (query.isPending) return <LoadingRows rows={3} />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (query.data.items.length === 0) return <EmptyState title="No transcript is issued yet" />;
  return (
    <RowList>
      {query.data.items.map((item) => (
        <Row
          key={item.id}
          title={item.student.name}
          detail={
            <span className="tabular-nums">
              {item.serial}, {formatMoment(item.issuedAt)}
            </span>
          }
          end={<Badge tone={transcriptLabels[item.status].tone}>{transcriptLabels[item.status].label}</Badge>}
        />
      ))}
    </RowList>
  );
}

export function StaffDashboard() {
  const { name, email, role } = useCurrentUser();
  const semester = useActiveSemester();

  function renderSemester() {
    if (semester.isPending) return <LoadingRows rows={2} />;
    if (semester.isError) return <ErrorState error={semester.error} onRetry={() => void semester.refetch()} />;
    if (!semester.data) return <EmptyState title="No semester is active" />;
    const { startDate, endDate } = semester.data;
    const state = windowLabels[windowOf(semester.data)];
    const rows = [
      ['First day', formatDay(startDate)],
      ['Last day', formatDay(endDate)],
    ];
    return (
      <>
        <SemesterMeter semester={semester.data} />
        <dl className="mt-5 divide-y divide-line">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 py-3">
              <dt>{label}</dt>
              <dd className="text-right font-bold text-navy tabular-nums">{value}</dd>
            </div>
          ))}
          <div className="flex items-center justify-between gap-4 pt-3">
            <dt>Course registration</dt>
            <dd>
              <Badge tone={state.tone}>{state.label}</Badge>
            </dd>
          </div>
        </dl>
      </>
    );
  }

  return (
    <>
      <Banner title={name} intro={roleLabels[role]}>
        <BannerFacts facts={[['Email', email]]} />
        <div className="mt-5">
          <MainLink to="/app/transcripts" isOnNavy>
            Find a student
          </MainLink>
        </div>
      </Banner>
      <div className="grid items-start gap-[22px] lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="space-y-[22px]">
          <Card labelledBy="transcripts-title">
            <CardTitle id="transcripts-title">Newest transcripts</CardTitle>
            <div className="mt-3">
              <NewestTranscripts />
            </div>
          </Card>
          <NoticesCard />
        </div>
        <Card labelledBy="semester-title">
          <CardTitle id="semester-title">{semester.data?.name ?? 'Semester'}</CardTitle>
          <div className="mt-5">{renderSemester()}</div>
        </Card>
      </div>
    </>
  );
}
