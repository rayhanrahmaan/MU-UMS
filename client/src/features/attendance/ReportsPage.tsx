import { useNavigate, useParams } from 'react-router';
import {
  isLowAttendance,
  LOW_ATTENDANCE_PERCENT,
  type SectionReportDto,
  type StudentAttendanceRow,
} from '@ums/shared';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { CardTitle, PageHeader } from '@/components/ui/Heading';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { useOwnSections } from '@/features/sections/useOwnSections';
import { useSectionReport } from './queries';
import { WeekTrend } from './WeekTrend';

const columns: Column<StudentAttendanceRow>[] = [
  { header: 'Student', cell: (row) => row.name },
  { header: 'Student ID', cell: (row) => <span className="whitespace-nowrap tabular-nums">{row.studentId}</span> },
  { header: 'Present', cell: (row) => row.counts.present, isNumeric: true },
  { header: 'Late', cell: (row) => row.counts.late, isNumeric: true },
  { header: 'Absent', cell: (row) => row.counts.absent, isNumeric: true },
  { header: 'Excused', cell: (row) => row.counts.excused, isNumeric: true },
  {
    header: 'Attendance',
    cell: (row) => (
      <span className="inline-flex items-center gap-2">
        {isLowAttendance(row.percent) && <Badge tone="problem">Below {LOW_ATTENDANCE_PERCENT}%</Badge>}
        <span className="font-extrabold text-navy">{row.percent === null ? 'None' : `${row.percent}%`}</span>
      </span>
    ),
    isNumeric: true,
  },
];

function Summary({ percent, lastPercent, classCount, studentCount, students }: SectionReportDto) {
  const low = students.filter((student) => isLowAttendance(student.percent)).length;
  const facts: [string, string][] = [
    ['Last class', lastPercent === null ? 'None' : `${lastPercent}%`],
    ['Classes held', String(classCount)],
    ['Students', String(studentCount)],
    [`Below ${LOW_ATTENDANCE_PERCENT}%`, String(low)],
  ];
  return (
    <Card labelledBy="average-title">
      <CardTitle id="average-title">Average attendance</CardTitle>
      <p className="mt-4 text-[44px] leading-none font-extrabold text-navy tabular-nums">
        {percent === null ? 'None' : `${percent}%`}
      </p>
      <dl className="mt-5 divide-y divide-[#edf0f7]">
        {facts.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-2.5 text-sm">
            <dt>{label}</dt>
            <dd className="font-bold text-navy tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

function SectionReport({ id }: { id: string }) {
  const report = useSectionReport(id);
  if (report.isPending) return <LoadingRows />;
  if (report.isError) return <ErrorState error={report.error} onRetry={() => void report.refetch()} />;
  const { weeks, students, section } = report.data;
  // The students who need attention come first.
  const sorted = [...students].sort(
    (a, b) => Number(isLowAttendance(b.percent)) - Number(isLowAttendance(a.percent)),
  );
  return (
    <>
      <div className="grid items-start gap-[22px] lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <Card labelledBy="trend-title">
          <CardTitle id="trend-title">Attendance by week</CardTitle>
          <div className="mt-4">
            <WeekTrend weeks={weeks} />
          </div>
        </Card>
        <Summary {...report.data} />
      </div>
      <Card labelledBy="students-title" className="mt-[22px]">
        <CardTitle id="students-title">Students</CardTitle>
        <div className="mt-5">
          {sorted.length === 0 ? (
            <EmptyState title="No students are registered" />
          ) : (
            <DataTable
              caption={`Attendance in ${section.name}`}
              columns={columns}
              rows={sorted}
              rowKey={(row) => row.student}
            />
          )}
        </div>
      </Card>
    </>
  );
}

export function ReportsPage() {
  const { section: chosen } = useParams();
  const navigate = useNavigate();
  const sections = useOwnSections();
  const id = sections.data?.find((item) => item.id === chosen)?.id ?? sections.data?.[0]?.id;

  return (
    <>
      <PageHeader title="Attendance reports" description="Attendance of your sections in closed classes." />
      {sections.isPending ? (
        <LoadingRows />
      ) : sections.isError ? (
        <ErrorState error={sections.error} onRetry={() => void sections.refetch()} />
      ) : !id ? (
        <EmptyState title="You have no sections this semester" />
      ) : (
        <>
          {sections.data.length > 1 && (
            <div className="mb-[22px]">
              <SegmentedControl
                label="Section"
                value={id}
                options={sections.data.map((item) => ({ value: item.id, label: `${item.course.label} ${item.label}` }))}
                onChange={(value) => void navigate(`/app/reports/${value}`, { replace: true })}
              />
            </div>
          )}
          <SectionReport key={id} id={id} />
        </>
      )}
    </>
  );
}
