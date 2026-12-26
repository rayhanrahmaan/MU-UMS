import { useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, ArchiveRestore, Pencil, Plus } from 'lucide-react';
import type { Page } from '@ums/shared';
import { EntityForm } from '@/components/forms/EntityForm';
import type { FieldDef, FormValues } from '@/components/forms/fields';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { Modal } from '@/components/ui/Modal';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { api, messageOf } from '@/lib/api';

interface Managed {
  id: string;
  title: string;
  isArchived: boolean;
}

interface ManagedListProps<T extends Managed> {
  /** For example "notice". */
  singular: string;
  /** Query keys start with this word, so a change also updates the bell and the lists of readers. */
  queryKey: 'notices' | 'events';
  listPath: string;
  basePath: string;
  columns: Column<T>[];
  createFields: FieldDef[];
  editFields: FieldDef[];
  empty: FormValues;
  toForm: (row: T) => FormValues;
  saveLabel: string;
  savedText: string;
}

/** List, form and archive for the records that a writer manages. */
export function ManagedList<T extends Managed>(props: ManagedListProps<T>) {
  const { singular, queryKey, listPath, basePath, columns } = props;
  const [view, setView] = useState<'active' | 'archived'>('active');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<T | 'new' | null>(null);
  const client = useQueryClient();
  const showToast = useToast();
  const isArchived = view === 'archived';

  const query = useQuery({
    queryKey: [queryKey, 'managed', { page, isArchived }],
    queryFn: () => api<Page<T>>(listPath, { query: { page, archived: isArchived } }),
    placeholderData: keepPreviousData,
  });
  const refresh = () => client.invalidateQueries({ queryKey: [queryKey] });

  const archive = useMutation({
    mutationFn: (row: T) =>
      api(`${basePath}/${row.id}/archive`, { method: 'PATCH', body: { isArchived: !row.isArchived } }),
    onSuccess: async (_data, row) => {
      await refresh();
      showToast(row.isArchived ? `The ${singular} is back in use` : `The ${singular} is archived`);
    },
    onError: (error) => showToast(messageOf(error), 'error'),
  });

  async function save(body: FormValues) {
    const isNew = editing === 'new';
    await api(isNew ? basePath : `${basePath}/${(editing as T).id}`, { method: isNew ? 'POST' : 'PUT', body });
    await refresh();
    setEditing(null);
    showToast(isNew ? props.savedText : 'Changes saved');
  }

  const addButton = (variant: 'main' | 'secondary') => (
    <Button variant={variant} onClick={() => setEditing('new')}>
      <Plus size={18} aria-hidden /> Add {singular}
    </Button>
  );

  function renderRows() {
    if (query.isPending) return <LoadingRows />;
    if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
    if (query.data.items.length === 0) {
      return isArchived ? (
        <EmptyState title="Nothing is archived" />
      ) : (
        <EmptyState title={`No ${singular}s yet`} action={addButton('secondary')} />
      );
    }
    return (
      <>
        <DataTable
          caption={`Your ${singular}s`}
          columns={columns}
          rows={query.data.items}
          rowKey={(row) => row.id}
          actions={(row) => (
            <>
              {!row.isArchived && (
                <Button variant="soft" size="sm" onClick={() => setEditing(row)}>
                  <Pencil size={16} aria-hidden /> Edit
                  <span className="sr-only">: {row.title}</span>
                </Button>
              )}
              <Button variant="soft" size="sm" disabled={archive.isPending} onClick={() => archive.mutate(row)}>
                {row.isArchived ? <ArchiveRestore size={16} aria-hidden /> : <Archive size={16} aria-hidden />}
                {row.isArchived ? 'Restore' : 'Archive'}
                <span className="sr-only">: {row.title}</span>
              </Button>
            </>
          )}
        />
        <Pagination data={query.data} onChange={setPage} />
      </>
    );
  }

  return (
    <Card>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <SegmentedControl
          label="Show"
          value={view}
          onChange={(value) => {
            setView(value);
            setPage(1);
          }}
          options={[
            { value: 'active', label: 'In use' },
            { value: 'archived', label: 'Archived' },
          ]}
        />
        {addButton('main')}
      </div>
      {renderRows()}
      {editing && (
        <Modal
          title={editing === 'new' ? `New ${singular}` : `Edit ${singular}`}
          onClose={() => setEditing(null)}
          isWide
        >
          <EntityForm
            fields={editing === 'new' ? props.createFields : props.editFields}
            initial={editing === 'new' ? props.empty : props.toForm(editing)}
            saveLabel={editing === 'new' ? props.saveLabel : 'Save changes'}
            onSave={save}
            onCancel={() => setEditing(null)}
          />
        </Modal>
      )}
    </Card>
  );
}
