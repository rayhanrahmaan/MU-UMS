import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CircleAlert, CircleCheck, CloudUpload, History, LoaderCircle } from 'lucide-react';
import { useParams } from 'react-router';
import type { MarksheetDto, ResultAction } from '@ums/shared';
import { Button } from '@/components/ui/Button';
import { SoftLink } from '@/components/ui/ButtonLink';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { CardTitle, PageHeader } from '@/components/ui/Heading';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { useCurrentUser } from '@/features/auth/AuthProvider';
import { api } from '@/lib/api';
import { cx } from '@/lib/cx';
import { HistoryDialog } from './HistoryDialog';
import { MarksTable } from './MarksTable';
import { marksheetKey, useMarksheet } from './queries';
import { ResultSteps } from './ResultStatus';
import { readScore, useMarkEditor, type Edits, type SaveState } from './useMarkEditor';

interface ActionText {
  button: string;
  title: string;
  text: string;
  busy: string;
  done: string;
}

const actionTexts: Record<ResultAction, ActionText> = {
  submit: {
    button: 'Submit results',
    title: 'Submit these results?',
    text: 'The admin checks them next. You cannot change a mark after this, unless the admin reopens the results.',
    busy: 'Submitting',
    done: 'The results are submitted',
  },
  approve: {
    button: 'Approve results',
    title: 'Approve these results?',
    text: 'Students still see nothing. You publish the results in the next step.',
    busy: 'Approving',
    done: 'The results are approved',
  },
  publish: {
    button: 'Publish results',
    title: 'Publish these results?',
    text: 'Every student of this section sees the marks and the grade at once. The grades count in the CGPA.',
    busy: 'Publishing',
    done: 'The results are published',
  },
  reopen: {
    button: 'Reopen for changes',
    title: 'Reopen these results?',
    text: 'The status goes back to draft and the teacher can change marks again. Published results disappear for students until you publish them again.',
    busy: 'Reopening',
    done: 'The results are open for changes',
  },
};

function SaveSign({ state, onRetry }: { state: SaveState; onRetry: () => void }) {
  if (state.step === 'failed') {
    return (
      <span role="alert" className="flex flex-wrap items-center gap-x-3 gap-y-2 font-bold text-crimson-dark">
        <span className="flex items-center gap-2">
          <CircleAlert size={20} className="shrink-0" aria-hidden /> Not saved. {state.message}.
        </span>
        <Button variant="soft" size="sm" onClick={onRetry}>
          Try again
        </Button>
      </span>
    );
  }
  const isBusy = state.step === 'waiting' || state.step === 'saving';
  return (
    <span
      role="status"
      className={cx('flex items-center gap-2 font-bold', state.step === 'saved' ? 'text-positive' : 'text-slate')}
    >
      {isBusy ? (
        <LoaderCircle size={20} className="animate-spin" aria-hidden />
      ) : state.step === 'saved' ? (
        <CircleCheck size={20} className="animate-pop" aria-hidden />
      ) : (
        <CloudUpload size={20} aria-hidden />
      )}
      {isBusy ? 'Saving' : state.step === 'saved' ? 'Saved' : 'Marks save automatically'}
    </span>
  );
}

/** The first field with a value that cannot be saved. */
function findInvalid({ rows, parts }: MarksheetDto, edits: Edits): string | null {
  for (const row of rows) {
    for (const part of parts) {
      const text = edits[row.enrollment]?.[part.name];
      const problem = text === undefined ? null : readScore(text, part.max).problem;
      if (problem) return `${part.name} of ${row.name}: ${problem.toLowerCase()}. This mark is not saved.`;
    }
  }
  return null;
}

interface SheetProps {
  sheet: MarksheetDto;
  onAction: (action: ResultAction) => void;
}

function EditableSheet({ sheet, onAction }: SheetProps) {
  const { edits, saveState, change, flush } = useMarkEditor(sheet.section.id);
  const invalid = findInvalid(sheet, edits);
  const isSettled = saveState.step === 'idle' || saveState.step === 'saved';
  return (
    <>
      <div className="sticky top-16 z-10 -mx-2 mt-5 flex flex-col gap-3 bg-white px-2 py-3 sm:flex-row sm:items-center sm:justify-between lg:top-[92px]">
        <div className="min-w-0 text-sm">
          <SaveSign state={saveState} onRetry={() => void flush()} />
          <p aria-live="polite" className={cx('mt-1 text-[13px]', invalid && 'font-semibold text-crimson-dark')}>
            {invalid ??
              (sheet.missing === 0
                ? 'All marks are entered.'
                : `${sheet.missing} ${sheet.missing === 1 ? 'mark is' : 'marks are'} still empty. Enter 0 for a student who missed a test.`)}
          </p>
        </div>
        <Button
          className="shrink-0"
          disabled={sheet.missing > 0 || invalid !== null || !isSettled}
          onClick={() => onAction('submit')}
        >
          {actionTexts.submit.button}
        </Button>
      </div>
      <p className="mb-3 text-[13px]">
        Enter and the arrow keys move between fields. A grey grade is not final, because some marks are empty.
      </p>
      <MarksTable
        caption={`Marks of ${sheet.section.name}`}
        parts={sheet.parts}
        rows={sheet.rows}
        edits={edits}
        onChange={change}
        onCommit={() => void flush()}
      />
    </>
  );
}

function ReadOnlySheet({ sheet, onAction }: SheetProps) {
  const isAdmin = useCurrentUser().role === 'admin';
  const next: ResultAction | null =
    sheet.status === 'submitted' ? 'approve' : sheet.status === 'approved' ? 'publish' : null;
  return (
    <>
      {isAdmin && sheet.status !== 'draft' && (
        <div className="mt-5 flex flex-wrap gap-3">
          {next && (
            <Button onClick={() => onAction(next)}>
              {actionTexts[next].button}
            </Button>
          )}
          <Button variant="secondary" onClick={() => onAction('reopen')}>
            {actionTexts.reopen.button}
          </Button>
        </div>
      )}
      <div className="mt-5">
        <MarksTable caption={`Marks of ${sheet.section.name}`} parts={sheet.parts} rows={sheet.rows} />
      </div>
    </>
  );
}

/** One section. A teacher enters marks here, and an admin checks, approves and publishes them. */
export function MarksheetPage() {
  const { id = '' } = useParams();
  const { role } = useCurrentUser();
  const client = useQueryClient();
  const showToast = useToast();
  const query = useMarksheet(id);
  const [action, setAction] = useState<ResultAction | null>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  if (query.isPending) return <LoadingRows />;
  if (!query.data) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  const sheet = query.data;
  const { section, status, teacher, studentCount } = sheet;
  const Sheet = role === 'teacher' && status === 'draft' ? EditableSheet : ReadOnlySheet;

  async function run(chosen: ResultAction) {
    try {
      const updated = await api<MarksheetDto>(`/results/sections/${id}/${chosen}`, { method: 'POST' });
      client.setQueryData(marksheetKey(id), updated);
    } catch (error) {
      // The page may show an old status, so it loads the current one behind the dialog.
      void query.refetch();
      throw error;
    }
    void client.invalidateQueries({ queryKey: ['results', 'sections'] });
    void client.invalidateQueries({ queryKey: ['sections'] });
    showToast(actionTexts[chosen].done);
  }

  return (
    <>
      <PageHeader
        title={`${section.name}, ${section.courseTitle}`}
        description={`${teacher}, ${studentCount} ${studentCount === 1 ? 'student' : 'students'}`}
        actions={
          <>
            <Button variant="secondary" onClick={() => setIsHistoryOpen(true)}>
              <History size={18} aria-hidden /> Changes
            </Button>
            <SoftLink to={role === 'teacher' ? '/app/marks' : '/app/results'}>All sections</SoftLink>
          </>
        }
      />
      <Card labelledBy="sheet-title">
        <CardTitle id="sheet-title">{role === 'teacher' ? 'Marks entry' : 'Results'}</CardTitle>
        <div className="mt-5">
          <ResultSteps status={status} />
        </div>
        {sheet.rows.length === 0 ? (
          <EmptyState title="No students are registered in this section" />
        ) : (
          <Sheet sheet={sheet} onAction={setAction} />
        )}
      </Card>
      {action && (
        <ConfirmDialog
          title={actionTexts[action].title}
          confirmLabel={actionTexts[action].button}
          busyLabel={actionTexts[action].busy}
          onConfirm={() => run(action)}
          onClose={() => setAction(null)}
        >
          <p>{actionTexts[action].text}</p>
        </ConfirmDialog>
      )}
      {isHistoryOpen && <HistoryDialog sectionId={id} onClose={() => setIsHistoryOpen(false)} />}
    </>
  );
}
