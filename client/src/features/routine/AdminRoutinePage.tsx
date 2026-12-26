import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Archive, Copy, Plus, Send } from 'lucide-react';
import { Link } from 'react-router';
import type { RoutineBoardDto, RoutineDto } from '@ums/shared';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Select } from '@/components/ui/Field';
import { PageHeader } from '@/components/ui/Heading';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { api, messageOf } from '@/lib/api';
import { formatMoment } from '@/lib/format';
import { useActiveSemester, useSemesterOptions } from '@/lib/semester';
import { PublishDialog } from './PublishDialog';
import { RoutineEditor } from './RoutineEditor';
import { boardKey } from './useBoardEditor';

const statusTone = { draft: 'caution', published: 'positive', archived: 'neutral' } as const;
const statusLabel = { draft: 'Draft', published: 'Live', archived: 'Archived' };

const routineName = ({ status, publishedAt, createdAt }: RoutineDto) =>
  `${statusLabel[status]}, ${formatMoment(status === 'draft' ? createdAt : (publishedAt ?? createdAt))}`;

export function AdminRoutinePage() {
  const active = useActiveSemester();
  const semesters = useSemesterOptions();
  const [chosenSemester, setChosenSemester] = useState<string | null>(null);
  const semesterId = chosenSemester ?? active.data?.id ?? semesters.data?.[0]?.id;

  return (
    <div data-wide>
      <PageHeader
        title="Class routine"
        description="Plan in a draft. Students and teachers only see the live routine."
        actions={
          semesters.data && (
            <Select
              aria-label="Semester"
              value={semesterId}
              onChange={(event) => setChosenSemester(event.target.value)}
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
      {semesters.isPending || active.isPending ? (
        <LoadingRows />
      ) : semesters.isError ? (
        <ErrorState error={semesters.error} onRetry={() => void semesters.refetch()} />
      ) : semesterId ? (
        <SemesterRoutines key={semesterId} semesterId={semesterId} />
      ) : (
        <EmptyState title="Add a semester first">You find it under Academic setup.</EmptyState>
      )}
    </div>
  );
}

function SemesterRoutines({ semesterId }: { semesterId: string }) {
  const client = useQueryClient();
  const showToast = useToast();
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);

  const list = useQuery({
    queryKey: ['routine', 'list', semesterId],
    queryFn: () => api<RoutineDto[]>('/routines', { query: { semester: semesterId } }),
  });
  const routines = list.data ?? [];
  const routine =
    routines.find((item) => item.id === chosenId) ??
    routines.find((item) => item.status === 'draft') ??
    routines.find((item) => item.status === 'published') ??
    routines[0];

  const board = useQuery({
    queryKey: boardKey(routine?.id ?? ''),
    queryFn: () => api<RoutineBoardDto>(`/routines/${routine!.id}`),
    enabled: Boolean(routine),
    // The editor keeps its own copy, so it must start from fresh data.
    gcTime: 0,
    staleTime: Infinity,
  });
  const refreshList = () => client.invalidateQueries({ queryKey: ['routine', 'list'] });

  const create = useMutation({
    mutationFn: (copyFrom?: string) =>
      api<RoutineBoardDto>('/routines', { method: 'POST', body: { semester: semesterId, copyFrom } }),
    onSuccess: async (created) => {
      client.setQueryData(boardKey(created.routine.id), created);
      await refreshList();
      setChosenId(created.routine.id);
      showToast('New draft created');
    },
    onError: (error) => showToast(messageOf(error), 'error'),
  });

  const archive = useMutation({
    mutationFn: (id: string) => api(`/routines/${id}/archive`, { method: 'POST' }),
    onSuccess: async () => {
      setChosenId(null);
      await refreshList();
      showToast('Draft archived');
    },
    onError: (error) => showToast(messageOf(error), 'error'),
  });

  if (list.isPending) return <LoadingRows />;
  if (list.isError) return <ErrorState error={list.error} onRetry={() => void list.refetch()} />;
  if (!routine) {
    return (
      <Card>
        <EmptyState
          title="This semester has no routine yet"
          action={
            <Button isLoading={create.isPending} onClick={() => create.mutate(undefined)}>
              <Plus size={18} aria-hidden /> Start a draft
            </Button>
          }
        >
          A draft starts with every class of the semester waiting for a place.
        </EmptyState>
      </Card>
    );
  }

  const isDraft = routine.status === 'draft';
  return (
    <>
      <Card className="mb-6 flex flex-wrap items-center gap-3">
        <Select
          aria-label="Routine"
          value={routine.id}
          onChange={(event) => setChosenId(event.target.value)}
          className="w-auto min-w-64"
        >
          {routines.map((item) => (
            <option key={item.id} value={item.id}>
              {routineName(item)}
            </option>
          ))}
        </Select>
        <Badge tone={statusTone[routine.status]}>{statusLabel[routine.status]}</Badge>
        <div className="flex flex-wrap gap-2 lg:ml-auto">
          <Button variant="secondary" isLoading={create.isPending} onClick={() => create.mutate(routine.id)}>
            <Copy size={16} aria-hidden /> Copy to new draft
          </Button>
          {isDraft && (
            <>
              <Button variant="secondary" isLoading={archive.isPending} onClick={() => archive.mutate(routine.id)}>
                <Archive size={16} aria-hidden /> Archive draft
              </Button>
              <Button onClick={() => setIsPublishing(true)}>
                <Send size={16} aria-hidden /> Publish
              </Button>
            </>
          )}
        </div>
      </Card>

      {board.isPending && <LoadingRows />}
      {board.isError && <ErrorState error={board.error} onRetry={() => void board.refetch()} />}
      {board.data &&
        (board.data.sections.length === 0 ? (
          <Card>
            <EmptyState
              title="This semester has no sections"
              action={
                <Link to="/app/sections" className="link-line font-bold text-royal">
                  Go to sections
                </Link>
              }
            >
              Add sections before you plan the routine.
            </EmptyState>
          </Card>
        ) : (
          <RoutineEditor key={`${routine.id}-${routine.status}`} initial={board.data} />
        ))}

      {isPublishing && (
        <PublishDialog
          routineId={routine.id}
          onClose={() => setIsPublishing(false)}
          onPublished={(published) => {
            client.setQueryData(boardKey(routine.id), published);
            setIsPublishing(false);
            showToast('The routine is live');
            void refreshList();
          }}
        />
      )}
    </>
  );
}
