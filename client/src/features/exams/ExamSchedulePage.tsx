import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarPlus, Pencil, Trash2 } from 'lucide-react';
import type { ExamScheduleDto, ExamSectionDto } from '@ums/shared';
import { EntityForm } from '@/components/forms/EntityForm';
import type { FieldDef, FormValues } from '@/components/forms/fields';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { PageHeader } from '@/components/ui/Heading';
import { Modal } from '@/components/ui/Modal';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { api } from '@/lib/api';
import { formatDay, formatWeekday } from '@/lib/format';

const columns: Column<ExamSectionDto>[] = [
  { header: 'Section', cell: ({ section }) => <span className="whitespace-nowrap">{section.name}</span> },
  { header: 'Course', cell: ({ section }) => section.courseTitle },
  { header: 'Batch-Section', cell: ({ section }) => section.cohort ?? 'All Batch-Sections' },
  {
    header: 'Date',
    cell: ({ exam, clashCount }) =>
      exam ? (
        <span className="tabular-nums">
          {formatWeekday(exam.date)}
          {clashCount > 0 && (
            <span className="mt-1.5 block">
              <Badge tone="problem">
                {clashCount === 1 ? '1 student has two exams' : `${clashCount} students have two exams`}
              </Badge>
            </span>
          )}
        </span>
      ) : (
        <Badge tone="caution">Not set yet</Badge>
      ),
  },
  {
    header: 'Time',
    cell: ({ exam }) => (exam ? <span className="whitespace-nowrap tabular-nums">{`${exam.start} to ${exam.end}`}</span> : ''),
  },
  { header: 'Room', cell: ({ exam }) => exam?.room.label ?? '' },
];

/** Exams in the order of their time. Sections without an exam come first, because they need work. */
const sortKey = ({ exam, section }: ExamSectionDto) => `${exam ? `${exam.date} ${exam.start}` : ''} ${section.name}`;

type Filter = 'all' | 'open';

function ExamForm({
  item,
  schedule,
  onSave,
  onClose,
}: {
  item: ExamSectionDto;
  schedule: ExamScheduleDto;
  onSave: (body: FormValues) => Promise<void>;
  onClose: () => void;
}) {
  const { from, to } = schedule.semester!;
  const fields: FieldDef[] = [
    { name: 'date', label: 'Date', kind: 'date', hint: `From ${formatDay(from)} to ${formatDay(to)}`, isWide: true },
    { name: 'start', label: 'Starts at', kind: 'time' },
    { name: 'end', label: 'Ends at', kind: 'time' },
    {
      name: 'room',
      label: 'Room',
      kind: 'select',
      options: schedule.rooms.map((room) => ({ id: room.id, label: `${room.label}, ${room.capacity} seats` })),
      hint: `The section needs ${item.capacity} seats`,
      isWide: true,
    },
  ];
  const { exam } = item;
  return (
    <Modal title={`Exam of ${item.section.name}`} onClose={onClose}>
      <EntityForm
        fields={fields}
        initial={{
          date: exam?.date ?? '',
          start: exam?.start ?? '10:00',
          end: exam?.end ?? '12:00',
          room: exam?.room.id ?? '',
        }}
        saveLabel="Save exam"
        onSave={onSave}
        onCancel={onClose}
      />
    </Modal>
  );
}

export function ExamSchedulePage() {
  const client = useQueryClient();
  const showToast = useToast();
  const [filter, setFilter] = useState<Filter>('all');
  const [editing, setEditing] = useState<ExamSectionDto | null>(null);
  const [removing, setRemoving] = useState<ExamSectionDto | null>(null);
  const query = useQuery({ queryKey: ['exams'], queryFn: () => api<ExamScheduleDto>('/exams') });

  const update = (schedule: ExamScheduleDto, message: string) => {
    client.setQueryData(['exams'], schedule);
    showToast(message);
  };

  function renderContent() {
    if (query.isPending) return <LoadingRows />;
    if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
    const { semester, sections } = query.data;
    if (!semester) return <EmptyState title="No semester is active">Activate one under Academic setup.</EmptyState>;
    if (sections.length === 0) {
      return <EmptyState title={`${semester.name} has no sections yet`}>Add them on the Sections page.</EmptyState>;
    }
    const open = sections.filter((item) => !item.exam);
    const rows = [...(filter === 'open' ? open : sections)].sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
    return (
      <>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <SegmentedControl
            label="Show"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All sections' },
              { value: 'open', label: 'Not set yet' },
            ]}
          />
          <p className="font-semibold tabular-nums">
            {sections.length - open.length} of {sections.length} exams are set
          </p>
        </div>
        {rows.length === 0 ? (
          <EmptyState title="Every section has an exam" />
        ) : (
          <DataTable
            caption={`Exams of ${semester.name}`}
            columns={columns}
            rows={rows}
            rowKey={(row) => row.section.id}
            actions={(row) => (
              <>
                <Button variant="soft" size="sm" onClick={() => setEditing(row)}>
                  {row.exam ? <Pencil size={16} aria-hidden /> : <CalendarPlus size={16} aria-hidden />}
                  {row.exam ? 'Change' : 'Set exam'}
                  <span className="sr-only">: {row.section.name}</span>
                </Button>
                {row.exam && (
                  <Button variant="danger" size="sm" onClick={() => setRemoving(row)}>
                    <Trash2 size={16} aria-hidden /> Remove
                    <span className="sr-only">: {row.section.name}</span>
                  </Button>
                )}
              </>
            )}
          />
        )}
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Exam schedule"
        description="Date, time and room of each exam. A room, a Batch-Section or a student cannot have two exams at the same time."
      />
      <Card>{renderContent()}</Card>
      {editing && query.data?.semester && (
        <ExamForm
          item={editing}
          schedule={query.data}
          onClose={() => setEditing(null)}
          onSave={async (body) => {
            const schedule = await api<ExamScheduleDto>(`/exams/${editing.section.id}`, { method: 'PUT', body });
            update(schedule, `The exam of ${editing.section.name} is saved`);
            setEditing(null);
          }}
        />
      )}
      {removing && (
        <ConfirmDialog
          title={`Remove the exam of ${removing.section.name}?`}
          confirmLabel="Remove exam"
          busyLabel="Removing"
          onClose={() => setRemoving(null)}
          onConfirm={async () => {
            const schedule = await api<ExamScheduleDto>(`/exams/${removing.section.id}`, { method: 'DELETE' });
            update(schedule, `The exam of ${removing.section.name} is removed`);
          }}
        >
          <p>The admit cards of its students then show &quot;Not set yet&quot; for this course.</p>
        </ConfirmDialog>
      )}
    </>
  );
}
