import { useQuery } from '@tanstack/react-query';
import { ChevronRight, CircleCheck, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router';
import type { SetupSummaryDto } from '@ums/shared';
import { Card } from '@/components/ui/Card';
import { PageHeader, SectionHeading } from '@/components/ui/Heading';
import { ErrorState, LoadingRows } from '@/components/ui/States';
import { api } from '@/lib/api';

interface SetupItem {
  label: string;
  detail: string;
  to: string;
  isDone: boolean;
}

function setupItems(data: SetupSummaryDto): SetupItem[] {
  const count = (label: string, value: number, to: string): SetupItem => ({
    label,
    detail: value > 0 ? `${value} added` : 'None yet',
    to,
    isDone: value > 0,
  });
  return [
    {
      label: 'Active semester',
      detail: data.activeSemester ?? 'Not chosen',
      to: '/app/academics/semesters',
      isDone: data.activeSemester !== null,
    },
    count('Departments', data.departments, '/app/academics/departments'),
    {
      label: 'Student ID codes',
      detail:
        data.departmentsWithoutIdCode > 0 ? `${data.departmentsWithoutIdCode} departments have no code` : 'All set',
      to: '/app/academics/departments',
      isDone: data.departments > 0 && data.departmentsWithoutIdCode === 0,
    },
    count('Programs', data.programs, '/app/academics/programs'),
    count('Cohorts', data.cohorts, '/app/academics/cohorts'),
    count('Courses', data.courses, '/app/academics/courses'),
    count('Rooms', data.rooms, '/app/academics/rooms'),
    count('Teachers', data.teachers, '/app/users/teachers'),
    count('Students', data.students, '/app/users/students'),
  ];
}

export function AdminDashboard() {
  const query = useQuery({
    queryKey: ['academics', 'summary'],
    queryFn: () => api<SetupSummaryDto>('/academics/summary'),
    staleTime: 0,
  });

  function renderContent() {
    if (query.isPending) return <LoadingRows rows={6} />;
    if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
    const items = setupItems(query.data);
    const done = items.filter((item) => item.isDone).length;
    return (
      <div className="grid gap-8 lg:grid-cols-[260px_1fr]">
        <div>
          <SectionHeading>Setup status</SectionHeading>
          <p className="mt-6 text-5xl font-extrabold text-navy tabular-nums">
            {done}
            <span className="text-2xl text-slate"> of {items.length}</span>
          </p>
          <p className="mt-2">
            {done === items.length ? 'Everything the routine needs is ready.' : 'Finish the open items before you plan the routine.'}
          </p>
        </div>
        <ul className="divide-y divide-line">
          {items.map(({ label, detail, to, isDone }) => (
            <li key={label}>
              <Link to={to} className="flex items-center gap-3 rounded-control px-2 py-3 transition hover:bg-canvas">
                {isDone ? (
                  <CircleCheck size={20} className="shrink-0 text-positive" aria-label="Done" />
                ) : (
                  <TriangleAlert size={20} className="shrink-0 text-caution" aria-label="Open" />
                )}
                <span className="font-bold text-navy">{label}</span>
                <span className="ml-auto text-right text-sm tabular-nums">{detail}</span>
                <ChevronRight size={18} className="shrink-0 text-field" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <>
      <PageHeader title="Dashboard" />
      <Card>{renderContent()}</Card>
    </>
  );
}
