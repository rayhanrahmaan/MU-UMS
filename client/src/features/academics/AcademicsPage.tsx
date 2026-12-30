import { useCallback, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, ArchiveRestore, BadgeCheck, Pencil, Plus } from 'lucide-react';
import { Navigate, useParams } from 'react-router';
import type { Page, SemesterDto } from '@ums/shared';
import { EntityForm } from '@/components/forms/EntityForm';
import type { FormValues } from '@/components/forms/fields';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataTable, Pagination } from '@/components/ui/DataTable';
import { Select } from '@/components/ui/Field';
import { PageHeader } from '@/components/ui/Heading';
import { Modal } from '@/components/ui/Modal';
import { SearchInput } from '@/components/ui/SearchInput';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { TabLinks } from '@/components/ui/TabLinks';
import { useToast } from '@/components/ui/Toast';
import { api, messageOf } from '@/lib/api';
import { resourceViews, type AcademicRecord, type ResourceView } from './resources';

const tabs = Object.values(resourceViews).map((view) => ({ to: `/app/academics/${view.path}`, label: view.title }));

export function AcademicsPage() {
  const { resource = '' } = useParams();
  const view = Object.hasOwn(resourceViews, resource) ? resourceViews[resource] : undefined;
  if (!view) return <Navigate to="/app/academics/departments" replace />;
  return (
    <>
      <PageHeader title="Academic setup" description="The records that routines, registration and results build on." />
      <TabLinks label="Academic setup" items={tabs} />
      {/* The key clears search, page and dialogs when the tab changes. */}
      <ResourceSection key={view.path} view={view} />
    </>
  );
}

function ResourceSection({ view }: { view: ResourceView<AcademicRecord> }) {
  const [search, setSearch] = useState('');
  const [isArchived, setIsArchived] = useState(false);
  const [page, setPage] = useState(1);
  // "Batch-Sections" keeps its capital letters in the middle of a sentence.
  const listName = view.path === 'cohorts' ? view.title : view.title.toLowerCase();
  const [editing, setEditing] = useState<AcademicRecord | 'new' | null>(null);
  const [archiving, setArchiving] = useState<AcademicRecord | null>(null);
  const client = useQueryClient();
  const showToast = useToast();
  const basePath = `/academics/${view.path}`;

  const query = useQuery({
    queryKey: ['academics', view.path, { search, isArchived, page }],
    queryFn: () => api<Page<AcademicRecord>>(basePath, { query: { search, page, archived: isArchived } }),
    placeholderData: keepPreviousData,
  });

  const refresh = () =>
    Promise.all(['academics', 'options', 'semester'].map((key) => client.invalidateQueries({ queryKey: [key] })));

  const action = useMutation({
    mutationFn: ({ path, method, body }: { path: string; method: 'PATCH' | 'POST'; body?: unknown; done: string }) =>
      api(`${basePath}/${path}`, { method, body }),
    onSuccess: async (_data, { done }) => {
      await refresh();
      showToast(done);
    },
    onError: (error) => showToast(messageOf(error), 'error'),
    onSettled: () => setArchiving(null),
  });

  const setArchived = (row: AcademicRecord, value: boolean) =>
    action.mutate({
      path: `${row.id}/archive`,
      method: 'PATCH',
      body: { isArchived: value },
      done: `${view.nameOf(row)} ${value ? 'archived' : 'restored'}`,
    });

  async function save(body: FormValues) {
    const isNew = editing === 'new';
    const path = isNew ? basePath : `${basePath}/${(editing as AcademicRecord).id}`;
    await api(path, { method: isNew ? 'POST' : 'PUT', body });
    await refresh();
    setEditing(null);
    showToast(isNew ? `The ${view.singular} was added` : 'Changes saved');
  }

  const handleSearch = useCallback((text: string) => {
    setSearch(text);
    setPage(1);
  }, []);

  const addButton = (variant: 'main' | 'secondary') => (
    <Button variant={variant} onClick={() => setEditing('new')}>
      <Plus size={18} aria-hidden /> Add {view.singular}
    </Button>
  );

  function renderRows() {
    if (query.isPending) return <LoadingRows />;
    if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
    if (query.data.items.length === 0) {
      if (search) return <EmptyState title={`Nothing matches "${search}"`} />;
      if (isArchived) return <EmptyState title="Nothing is archived" />;
      return <EmptyState title={`No ${listName} yet`} action={addButton('secondary')} />;
    }
    return (
      <>
        <DataTable
          caption={view.title}
          columns={view.columns}
          rows={query.data.items}
          rowKey={(row) => row.id}
          actions={(row) => (
            <>
              {view.path === 'semesters' && !row.isArchived && !(row as SemesterDto).isActive && (
                <Button
                  variant="soft"
                  size="sm"
                  disabled={action.isPending}
                  onClick={() =>
                    action.mutate({ path: `${row.id}/activate`, method: 'POST', done: `${view.nameOf(row)} is active now` })
                  }
                >
                  <BadgeCheck size={16} aria-hidden /> Activate
                </Button>
              )}
              {row.isArchived ? (
                <Button variant="soft" size="sm" disabled={action.isPending} onClick={() => setArchived(row, false)}>
                  <ArchiveRestore size={16} aria-hidden /> Restore
                </Button>
              ) : (
                <>
                  <Button variant="soft" size="sm" onClick={() => setEditing(row)}>
                    <Pencil size={16} aria-hidden /> Edit
                  </Button>
                  <Button variant="soft" size="sm" onClick={() => setArchiving(row)}>
                    <Archive size={16} aria-hidden /> Archive
                  </Button>
                </>
              )}
            </>
          )}
        />
        <Pagination data={query.data} onChange={setPage} />
      </>
    );
  }

  return (
    <Card>
      <p className="mb-5 max-w-3xl">{view.description}</p>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput label={`Search ${listName}`} onSearch={handleSearch} />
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
        <div className="sm:ml-auto">{addButton('main')}</div>
      </div>
      {renderRows()}

      {editing && (
        <Modal
          title={editing === 'new' ? `Add ${view.singular}` : `Edit ${view.nameOf(editing)}`}
          onClose={() => setEditing(null)}
          isWide={view.fields.length > 5}
        >
          <EntityForm
            fields={view.fields}
            initial={editing === 'new' ? view.empty : view.toForm(editing)}
            saveLabel={editing === 'new' ? `Add ${view.singular}` : 'Save changes'}
            onSave={save}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}
      {archiving && (
        <Modal title={`Archive ${view.nameOf(archiving)}?`} onClose={() => setArchiving(null)}>
          <p>It will no longer appear in lists and forms. Existing records keep it, and you can restore it later.</p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setArchiving(null)}>
              Cancel
            </Button>
            <Button variant="danger" isLoading={action.isPending} onClick={() => setArchived(archiving, true)}>
              Archive
            </Button>
          </div>
        </Modal>
      )}
    </Card>
  );
}
