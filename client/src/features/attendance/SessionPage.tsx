import { useState } from 'react';
import { useParams } from 'react-router';
import type { AttendanceStatus } from '@ums/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { MainLink } from '@/components/ui/ButtonLink';
import { Card } from '@/components/ui/Card';
import { CardTitle, PageHeader } from '@/components/ui/Heading';
import { Row, RowList } from '@/components/ui/Row';
import { SearchInput } from '@/components/ui/SearchInput';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { formatTime } from '@/lib/format';
import { projectorPath, whenText } from './attendanceView';
import { CloseDialog } from './CloseDialog';
import { StatusButtons } from './StatusButtons';
import { useLiveSession } from './useLiveSession';

type Filter = 'all' | 'unmarked' | AttendanceStatus;

const methodText = { qr: 'Scanned', manual: 'Set by hand', auto: 'Absent at closing' };

/** The student list of one class, for corrections by hand. It stays live while the class is open. */
export function SessionPage() {
  const { id = '' } = useParams();
  const { query, session, mark, close } = useLiveSession(id);
  const showToast = useToast();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [isClosing, setIsClosing] = useState(false);

  if (query.isPending) return <LoadingRows />;
  if (!session) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;

  const { roster, counts, section } = session;
  const isOpen = session.status === 'open';
  const text = search.toLowerCase();
  const unmarked = roster.filter((entry) => entry.status === null).length;
  const shown = roster.filter(
    (entry) =>
      (filter === 'all' || (filter === 'unmarked' ? entry.status === null : entry.status === filter)) &&
      (entry.name.toLowerCase().includes(text) || entry.studentId.includes(text)),
  );
  const filters: { value: Filter; label: string }[] = [
    { value: 'all', label: `All ${roster.length}` },
    { value: 'unmarked', label: `Not marked ${unmarked}` },
    { value: 'present', label: `Present ${counts.present}` },
    { value: 'late', label: `Late ${counts.late}` },
    { value: 'absent', label: `Absent ${counts.absent}` },
    { value: 'excused', label: `Excused ${counts.excused}` },
  ];

  return (
    <>
      <PageHeader
        title={`${section.name}, ${section.courseTitle}`}
        description={`${whenText(session)}${section.cohort ? `, ${section.cohort}` : ''}`}
        actions={
          isOpen ? (
            <>
              <Button variant="danger" className="h-[50px]" onClick={() => setIsClosing(true)}>
                Close attendance
              </Button>
              <MainLink to={projectorPath(id)}>Show QR code</MainLink>
            </>
          ) : undefined
        }
      />
      <Card labelledBy="roster-title">
        <CardTitle
          id="roster-title"
          action={
            <span className="flex gap-2">
              {session.isExtra && <Badge tone="info">Extra class</Badge>}
              <Badge tone={isOpen ? 'positive' : 'neutral'}>{isOpen ? 'Open' : 'Closed'}</Badge>
            </span>
          }
        >
          Students
        </CardTitle>
        <div className="mt-5 flex flex-col gap-3 xl:flex-row xl:items-center">
          <SearchInput label="Search name or student ID" onSearch={setSearch} />
          <SegmentedControl label="Show" value={filter} options={filters} onChange={setFilter} />
        </div>
        <div className="mt-4">
          {shown.length === 0 ? (
            <EmptyState title={search ? `Nothing matches "${search}"` : 'No students here'} />
          ) : (
            <RowList>
              {shown.map((entry) => (
                <Row
                  key={entry.student}
                  title={entry.name}
                  detail={
                    <span className="tabular-nums">
                      {entry.studentId}
                      {entry.method && `, ${methodText[entry.method].toLowerCase()} at ${formatTime(entry.markedAt!)}`}
                    </span>
                  }
                  end={
                    <StatusButtons
                      name={entry.name}
                      value={entry.status}
                      onChange={(status) => void mark(entry, status)}
                    />
                  }
                />
              ))}
            </RowList>
          )}
        </div>
      </Card>
      {isClosing && (
        <CloseDialog
          session={session}
          onConfirm={async () => {
            await close();
            showToast('Attendance is closed');
          }}
          onClose={() => setIsClosing(false)}
        />
      )}
    </>
  );
}
