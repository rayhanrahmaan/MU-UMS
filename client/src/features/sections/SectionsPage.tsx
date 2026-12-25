import { useCallback, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, ArchiveRestore, Pencil, Plus } from 'lucide-react';
import { DEFAULT_MARK_DISTRIBUTION, type Page, type SectionDto } from '@ums/shared';
import { EntityForm } from '@/components/forms/EntityForm';
import type { FieldDef, FormValues } from '@/components/forms/fields';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { Select } from '@/components/ui/Field';
import { PageHeader } from '@/components/ui/Heading';
import { Modal } from '@/components/ui/Modal';
import { SearchInput } from '@/components/ui/SearchInput';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { api, messageOf } from '@/lib/api';
import { cx } from '@/lib/cx';
import { useActiveSemester, useSemesterOptions } from '@/lib/semester';
import { RegistrationPanel } from './RegistrationPanel';

const nameOf = (section: SectionDto) => `${section.course.label} ${section.label}`;

function Seats({ enrolledCount, capacity }: SectionDto) {
  const isFull = enrolledCount >= capacity;
  return (
    <span className="inline-flex items-center gap-2">
      <span aria-hidden className="hidden h-2 w-16 overflow-hidden rounded-full bg-line xl:block">
        <span
          className={cx('block h-full rounded-full', isFull ? 'bg-crimson' : 'bg-royal')}
          style={{ width: `${Math.min(100, (enrolledCount / capacity) * 100)}%` }}
        />
      </span>
      {enrolledCount} of {capacity}
      {isFull && <span className="font-bold text-crimson-dark">Full</span>}
    </span>
  );
}

const columns: Column<SectionDto>[] = [
  { header: 'Section', cell: (row) => <span className="whitespace-nowrap">{nameOf(row)}</span> },
  { header: 'Course', cell: (row) => row.course.title },
  { header: 'Teacher', cell: (row) => row.teacher.label },
  { header: 'Cohort', cell: (row) => row.cohort?.label ?? 'All cohorts' },
  { header: 'Seats taken', cell: (row) => <Seats {...row} />, isNumeric: true },
];

const course: FieldDef = {
  name: 'course',
  label: 'Course',
  kind: 'select',
  optionsPath: '/academics/courses/options',
  isWide: true,
};
const editFields: FieldDef[] = [
  { name: 'label', label: 'Section label', kind: 'text', placeholder: 'A' },
  { name: 'capacity', label: 'Seats', kind: 'number' },
  { name: 'teacher', label: 'Teacher', kind: 'select', optionsPath: '/sections/teacher-options', isWide: true },
  {
    name: 'cohort',
    label: 'Cohort',
    kind: 'select',
    optionsPath: '/academics/cohorts/options',
    isOptional: true,
    placeholder: 'Open to all cohorts',
    isWide: true,
  },
  { name: 'markDistribution', label: 'Marks', kind: 'marks', isWide: true },
];
const createFields = [course, ...editFields];

const emptyForm = {
  course: '',
  label: '',
  capacity: 40,
  teacher: '',
  cohort: '',
  markDistribution: DEFAULT_MARK_DISTRIBUTION,
};
const toForm = (section: SectionDto): FormValues => ({
  label: section.label,
  capacity: section.capacity,
  teacher: section.teacher.id,
  cohort: section.cohort?.id ?? '',
  markDistribution: section.markDistribution,
});

export function SectionsPage() {
  const active = useActiveSemester();
  const semesters = useSemesterOptions();
  const [chosen, setChosen] = useState<string | null>(null);
  const semesterId = chosen ?? active.data?.id ?? semesters.data?.[0]?.id;

  return (
    <>
      <PageHeader
        title="Sections"
        description="The classes on offer, their teachers and seats, and when students can register."
        actions={
          semesters.data && (
            <Select
              aria-label="Semester"
              value={semesterId}
              onChange={(event) => setChosen(event.target.value)}
              className="w-auto min-w-44"
            >
              {semesters.data.map((semester) => (
                <option key={semester.id} value={semester.id}>
                  {semester.label}
                </option>
              ))}
            </Select>
          )
        }
      />
      {/* Students can only register for the active semester. */}
      {active.data && active.data.id === semesterId && <RegistrationPanel semester={active.data} />}
      {semesters.isPending || active.isPending ? (
        <LoadingRows />
      ) : semesters.isError ? (
        <ErrorState error={semesters.error} onRetry={() => void semesters.refetch()} />
      ) : semesterId ? (
        <SectionList key={semesterId} semesterId={semesterId} />
      ) : (
        <EmptyState title="Add a semester first">You find it under Academic setup.</EmptyState>
      )}
    </>
  );
}

function SectionList({ semesterId }: { semesterId: string }) {
  const [search, setSearch] = useState('');
  const [isArchived, setIsArchived] = useState(false);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<SectionDto | 'new' | null>(null);
  const client = useQueryClient();
  const showToast = useToast();

  const query = useQuery({
    queryKey: ['sections', semesterId, { search, isArchived, page }],
    queryFn: () =>
      api<Page<SectionDto>>('/sections', { query: { semester: semesterId, search, archived: isArchived, page } }),
    placeholderData: keepPreviousData,
  });
  const refresh = () => client.invalidateQueries({ queryKey: ['sections'] });

  const archive = useMutation({
    mutationFn: ({ section, value }: { section: SectionDto; value: boolean }) =>
      api(`/sections/${section.id}/archive`, { method: 'PATCH', body: { isArchived: value } }),
    onSuccess: async (_data, { section, value }) => {
      await refresh();
      showToast(`${nameOf(section)} ${value ? 'archived' : 'restored'}`);
    },
    onError: (error) => showToast(messageOf(error), 'error'),
  });

  async function save(body: FormValues) {
    if (editing === 'new') {
      await api('/sections', { method: 'POST', body: { ...body, semester: semesterId } });
    } else {
      await api(`/sections/${editing!.id}`, { method: 'PUT', body });
    }
    await refresh();
    showToast(editing === 'new' ? 'The section was added' : 'Changes saved');
    setEditing(null);
  }

  const handleSearch = useCallback((text: string) => {
    setSearch(text);
    setPage(1);
  }, []);

  const addButton = (
    <Button onClick={() => setEditing('new')}>
      <Plus size={18} aria-hidden /> Add section
    </Button>
  );

  function renderRows() {
    if (query.isPending) return <LoadingRows />;
    if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
    if (query.data.items.length === 0) {
      if (search) return <EmptyState title={`Nothing matches "${search}"`} />;
      if (isArchived) return <EmptyState title="Nothing is archived" />;
      return <EmptyState title="This semester has no sections yet" action={addButton} />;
    }
    return (
      <>
        <DataTable
          caption="Sections"
          columns={columns}
          rows={query.data.items}
          rowKey={(row) => row.id}
          actions={(row) =>
            row.isArchived ? (
              <Button
                variant="quiet"
                size="sm"
                disabled={archive.isPending}
                onClick={() => archive.mutate({ section: row, value: false })}
              >
                <ArchiveRestore size={16} aria-hidden /> Restore
              </Button>
            ) : (
              <>
                <Button variant="quiet" size="sm" onClick={() => setEditing(row)}>
                  <Pencil size={16} aria-hidden /> Edit
                </Button>
                <Button
                  variant="quiet"
                  size="sm"
                  disabled={archive.isPending}
                  onClick={() => archive.mutate({ section: row, value: true })}
                >
                  <Archive size={16} aria-hidden /> Archive
                </Button>
              </>
            )
          }
        />
        <Pagination data={query.data} onChange={setPage} />
      </>
    );
  }

  return (
    <Card>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput label="Search course or teacher" onSearch={handleSearch} />
        <Select
          aria-label="Show"
          value={String(isArchived)}
          onChange={(event) => {
            setIsArchived(event.target.value === 'true');
            setPage(1);
          }}
          className="sm:w-40"
        >
          <option value="false">In use</option>
          <option value="true">Archived</option>
        </Select>
        <div className="sm:ml-auto">{addButton}</div>
      </div>
      {renderRows()}

      {editing && (
        <Modal title={editing === 'new' ? 'Add section' : `Edit ${nameOf(editing)}`} onClose={() => setEditing(null)}>
          <EntityForm
            fields={editing === 'new' ? createFields : editFields}
            initial={editing === 'new' ? emptyForm : toForm(editing)}
            saveLabel={editing === 'new' ? 'Add section' : 'Save changes'}
            onSave={save}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}
    </Card>
  );
}
