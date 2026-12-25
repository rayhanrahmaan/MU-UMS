import { useState, type ChangeEvent } from 'react';
import { CircleCheck, Download, FileUp } from 'lucide-react';
import { CSV_IMPORT_MAX_ROWS, university, type CsvImportResult, type IssuedCredential } from '@ums/shared';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { MainButton } from '@/components/ui/MainButton';
import { Modal } from '@/components/ui/Modal';
import { FormError, LoadingRows } from '@/components/ui/States';
import { api, messageOf } from '@/lib/api';
import { downloadCsv } from '@/lib/download';

const templates = {
  student: [
    ['studentId', 'name', 'email', 'cohort'],
    [university.studentId.example, 'Example Student', 'student@example.com', 'CSE-59-A'],
  ],
  teacher: [
    ['employeeId', 'name', 'email', 'department'],
    ['T-2001', 'Example Teacher', 'teacher@example.com', 'CSE'],
  ],
};

interface ImportModalProps {
  kind: 'student' | 'teacher';
  onClose: () => void;
  onCreated: (items: IssuedCredential[]) => void;
}

/** Checks the chosen file first. Nothing is saved until the user confirms. */
export function ImportModal({ kind, onClose, onCreated }: ImportModalProps) {
  const [csv, setCsv] = useState('');
  const [result, setResult] = useState<CsvImportResult | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [isBusy, setIsBusy] = useState(false);

  async function send(text: string, dryRun: boolean) {
    setIsBusy(true);
    setError(null);
    try {
      const next = await api<CsvImportResult>('/users/import', { method: 'POST', body: { kind, csv: text, dryRun } });
      if (next.created.length > 0) onCreated(next.created);
      else setResult(next);
    } catch (problem) {
      setError(problem);
    } finally {
      setIsBusy(false);
    }
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    setResult(null);
    setError(null);
    if (!file) return;
    const text = await file.text();
    setCsv(text);
    await send(text, true);
  }

  const isReady = result !== null && result.errors.length === 0;

  return (
    <Modal title={`Import ${kind}s from CSV`} onClose={onClose} isWide>
      <p>
        The first row must name the columns: <strong className="text-navy">{templates[kind][0]!.join(', ')}</strong>. A
        file can hold {CSV_IMPORT_MAX_ROWS} rows.
      </p>
      <Button
        variant="quiet"
        size="sm"
        className="mt-2 -ml-3"
        onClick={() => downloadCsv(`${kind}-template.csv`, templates[kind])}
      >
        <Download size={16} aria-hidden /> Download template
      </Button>

      <div className="mt-4">
        <Field label="CSV file" icon={FileUp} hint="The file is checked first. No account is created yet.">
          {(control) => (
            <input
              {...control}
              type="file"
              accept=".csv,text/csv"
              disabled={isBusy}
              onChange={(event) => void handleFile(event)}
            />
          )}
        </Field>
      </div>

      <div className="mt-5" aria-live="polite">
        {isBusy && <LoadingRows rows={2} />}
        {error !== null && <FormError>{messageOf(error)}</FormError>}
        {!isBusy && isReady && (
          <p className="flex items-center gap-2 font-bold text-positive">
            <CircleCheck size={20} aria-hidden /> {result.totalRows} rows are ready to import
          </p>
        )}
        {!isBusy && result && result.errors.length > 0 && (
          <>
            <FormError>
              {result.errors.length} {result.errors.length === 1 ? 'problem' : 'problems'} found. Fix the file and choose
              it again.
            </FormError>
            <ul className="mt-3 max-h-60 divide-y divide-line overflow-y-auto rounded-control border border-line text-sm">
              {result.errors.map((item, index) => (
                <li key={index} className="flex gap-4 px-4 py-2.5">
                  <span className="w-16 shrink-0 font-bold text-navy tabular-nums">Row {item.row}</span>
                  <span>
                    <strong className="text-navy">{item.field}:</strong> {item.message}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      <div className="mt-6 flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
        <Button variant="secondary" size="lg" onClick={onClose}>
          Cancel
        </Button>
        <MainButton
          type="button"
          disabled={!isReady}
          status={isBusy && isReady ? 'loading' : 'idle'}
          busyLabel="Creating accounts"
          onClick={() => void send(csv, false)}
          className="sm:w-64"
        >
          Create accounts
        </MainButton>
      </div>
    </Modal>
  );
}
