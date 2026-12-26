import { useCallback, useState } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Pencil, Plus, Upload } from 'lucide-react';
import { Navigate, useParams } from 'react-router';
import type { IssuedCredential, Page, UserDto } from '@ums/shared';
import { EntityForm } from '@/components/forms/EntityForm';
import type { FormValues } from '@/components/forms/fields';
import { roleLabels } from '@/components/layout/navigation';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { DataTable, Pagination, type Column } from '@/components/ui/DataTable';
import { Select } from '@/components/ui/Field';
import { PageHeader } from '@/components/ui/Heading';
import { Modal } from '@/components/ui/Modal';
import { SearchInput } from '@/components/ui/SearchInput';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { TabLinks } from '@/components/ui/TabLinks';
import { useToast } from '@/components/ui/Toast';
import { useCurrentUser } from '@/features/auth/AuthProvider';
import { api, messageOf } from '@/lib/api';
import { CredentialsModal } from './CredentialsModal';
import { userGroups, type GroupKey, type UserGroup } from './groups';
import { ImportModal } from './ImportModal';

const tabs = Object.values(userGroups).map((group) => ({ to: `/app/users/${group.key}`, label: group.title }));

const groupColumns: Record<GroupKey, Column<UserDto>[]> = {
  students: [{ header: 'Cohort', cell: (user) => user.student?.cohort.label ?? 'None' }],
  teachers: [{ header: 'Department', cell: (user) => user.teacher?.department.label ?? 'None' }],
  office: [{ header: 'Role', cell: (user) => roleLabels[user.role] }],
};

function columnsFor(group: UserGroup): Column<UserDto>[] {
  return [
    { header: 'Name', cell: (user) => user.name },
    {
      header: 'Login ID',
      cell: (user) => (
        <span className="whitespace-nowrap tabular-nums">
          {user.student?.studentId ?? user.teacher?.employeeId ?? user.loginId}
        </span>
      ),
    },
    { header: 'Email', cell: (user) => user.email },
    ...groupColumns[group.key],
    {
      header: 'Status',
      cell: (user) => {
        if (!user.isActive) return <Badge tone="problem">Deactivated</Badge>;
        if (user.mustChangePassword) return <Badge tone="caution">Temporary password</Badge>;
        return <Badge tone="positive">Active</Badge>;
      },
    },
  ];
}

export function UsersPage() {
  const { group: key = '' } = useParams();
  const group = Object.hasOwn(userGroups, key) ? userGroups[key as GroupKey] : undefined;
  if (!group) return <Navigate to="/app/users/students" replace />;
  return (
    <>
      <PageHeader title="Users" description="Only administrators create accounts. There is no public sign-up." />
      <TabLinks label="Users" items={tabs} />
      <UserSection key={group.key} group={group} />
    </>
  );
}

type Dialog =
  | { kind: 'create' }
  | { kind: 'import' }
  | { kind: 'edit' | 'reset' | 'deactivate'; user: UserDto }
  | { kind: 'credentials'; items: IssuedCredential[] };

function UserSection({ group }: { group: UserGroup }) {
  const me = useCurrentUser();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('active');
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const client = useQueryClient();
  const showToast = useToast();
  const close = () => setDialog(null);

  const query = useQuery({
    queryKey: ['users', group.key, { search, status, page }],
    queryFn: () => api<Page<UserDto>>('/users', { query: { roles: group.roles, search, status, page } }),
    placeholderData: keepPreviousData,
  });
  const refresh = () => client.invalidateQueries({ queryKey: ['users'] });

  const setActive = useMutation({
    mutationFn: ({ user, isActive }: { user: UserDto; isActive: boolean }) =>
      api<UserDto>(`/users/${user.id}/active`, { method: 'PATCH', body: { isActive } }),
    onSuccess: async (user) => {
      await refresh();
      showToast(`${user.name} ${user.isActive ? 'activated' : 'deactivated'}`);
      close();
    },
    onError: (error) => {
      showToast(messageOf(error), 'error');
      close();
    },
  });

  const reset = useMutation({
    mutationFn: (user: UserDto) => api<IssuedCredential>(`/users/${user.id}/reset-password`, { method: 'POST' }),
    onSuccess: async (credential) => {
      setDialog({ kind: 'credentials', items: [credential] });
      await refresh();
    },
    onError: (error) => {
      showToast(messageOf(error), 'error');
      close();
    },
  });

  async function create(body: FormValues) {
    const credential = await api<IssuedCredential>(`/users/${group.key}`, { method: 'POST', body });
    setDialog({ kind: 'credentials', items: [credential] });
    await refresh();
  }

  async function update(user: UserDto, body: FormValues) {
    await api(`/users/${user.id}`, { method: 'PUT', body });
    await refresh();
    showToast('Changes saved');
    close();
  }

  const handleSearch = useCallback((text: string) => {
    setSearch(text);
    setPage(1);
  }, []);

  const addButton = (variant: 'main' | 'secondary') => (
    <Button variant={variant} onClick={() => setDialog({ kind: 'create' })}>
      <Plus size={18} aria-hidden /> Add {group.singular}
    </Button>
  );

  function renderRows() {
    if (query.isPending) return <LoadingRows />;
    if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
    if (query.data.items.length === 0) {
      return search || status !== 'active' ? (
        <EmptyState title="No accounts match these filters" />
      ) : (
        <EmptyState title={`No ${group.title.toLowerCase()} yet`} action={addButton('secondary')} />
      );
    }
    return (
      <>
        <DataTable
          caption={group.title}
          columns={columnsFor(group)}
          rows={query.data.items}
          rowKey={(user) => user.id}
          actions={(user) => (
            <>
              <Button variant="soft" size="sm" onClick={() => setDialog({ kind: 'edit', user })}>
                <Pencil size={16} aria-hidden /> Edit
              </Button>
              {user.id !== me.id && (
                <>
                  <Button variant="soft" size="sm" onClick={() => setDialog({ kind: 'reset', user })}>
                    <KeyRound size={16} aria-hidden /> Reset
                    <span className="sr-only">password of {user.name}</span>
                  </Button>
                  <Button
                    variant={user.isActive ? 'danger' : 'soft'}
                    size="sm"
                    disabled={setActive.isPending}
                    onClick={() =>
                      user.isActive ? setDialog({ kind: 'deactivate', user }) : setActive.mutate({ user, isActive: true })
                    }
                  >
                    {user.isActive ? 'Deactivate' : 'Activate'}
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
      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        <SearchInput label="Search name, ID or email" onSearch={handleSearch} />
        <Select
          aria-label="Status"
          value={status}
          onChange={(event) => {
            setStatus(event.target.value);
            setPage(1);
          }}
          className="lg:w-44"
        >
          <option value="active">Active</option>
          <option value="inactive">Deactivated</option>
          <option value="all">All accounts</option>
        </Select>
        <div className="flex flex-wrap gap-2 lg:ml-auto">
          {group.importKind && (
            <Button variant="secondary" onClick={() => setDialog({ kind: 'import' })}>
              <Upload size={18} aria-hidden /> Import CSV
            </Button>
          )}
          {addButton('main')}
        </div>
      </div>
      {renderRows()}

      {dialog?.kind === 'create' && (
        <Modal title={`Add ${group.singular}`} onClose={close}>
          <EntityForm
            fields={group.createFields}
            initial={group.empty}
            saveLabel="Create account"
            onSave={create}
            onCancel={close}
          />
        </Modal>
      )}
      {dialog?.kind === 'edit' && (
        <Modal title={`Edit ${dialog.user.name}`} onClose={close}>
          <EntityForm
            fields={group.editFields}
            initial={group.toForm(dialog.user)}
            saveLabel="Save changes"
            onSave={(body) => update(dialog.user, body)}
            onCancel={close}
          />
        </Modal>
      )}
      {dialog?.kind === 'reset' && (
        <Modal title={`Reset the password of ${dialog.user.name}?`} onClose={close}>
          <p>The current password stops working and every device is signed out. You get a new temporary password.</p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button variant="danger" isLoading={reset.isPending} onClick={() => reset.mutate(dialog.user)}>
              Reset password
            </Button>
          </div>
        </Modal>
      )}
      {dialog?.kind === 'deactivate' && (
        <Modal title={`Deactivate ${dialog.user.name}?`} onClose={close}>
          <p>This person is signed out at once and cannot sign in. All records stay, and you can activate it again.</p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button
              variant="danger"
              isLoading={setActive.isPending}
              onClick={() => setActive.mutate({ user: dialog.user, isActive: false })}
            >
              Deactivate
            </Button>
          </div>
        </Modal>
      )}
      {dialog?.kind === 'import' && group.importKind && (
        <ImportModal
          kind={group.importKind}
          onClose={close}
          onCreated={(items) => {
            setDialog({ kind: 'credentials', items });
            void refresh();
          }}
        />
      )}
      {dialog?.kind === 'credentials' && <CredentialsModal items={dialog.items} onClose={close} />}
    </Card>
  );
}
