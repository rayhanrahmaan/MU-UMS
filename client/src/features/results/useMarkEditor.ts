import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { findScoreProblem, type MarkInput, type MarksheetDto } from '@ums/shared';
import { api, ApiError, messageOf } from '@/lib/api';
import { marksheetKey } from './queries';

const SAVE_DELAY_MS = 700;
const RETRY_MS = 4000;

export type ReadScore = { score: number | null; problem: null } | { score: null; problem: string };

/** Reads what the teacher typed. An empty field clears the mark. */
export function readScore(text: string, max: number): ReadScore {
  const value = text.trim().replace(',', '.');
  if (value === '') return { score: null, problem: null };
  if (!/^\d*\.?\d+$|^\d+\.$/.test(value)) return { score: null, problem: 'Enter a number from 0' };
  const score = Number(value);
  const problem = findScoreProblem(score, max);
  return problem ? { score: null, problem } : { score, problem: null };
}

/** Puts saved marks into the loaded marksheet, so the counts are right without loading it again. */
function applyMarks(sheet: MarksheetDto, saved: MarkInput[]): MarksheetDto {
  const rows = sheet.rows.map((row) => {
    const own = saved.filter((item) => item.enrollment === row.enrollment);
    if (own.length === 0) return row;
    return {
      ...row,
      scores: sheet.parts.map((part, index) => {
        const change = own.find((item) => item.part === part.name);
        return change ? change.score : row.scores[index]!;
      }),
    };
  });
  const parts = sheet.parts.map((part, index) => ({
    ...part,
    entered: rows.filter((row) => row.scores[index] !== null).length,
  }));
  return { ...sheet, rows, parts, missing: parts.reduce((sum, part) => sum + rows.length - part.entered, 0) };
}

export type SaveState =
  | { step: 'idle' | 'waiting' | 'saving' | 'saved' }
  | { step: 'failed'; message: string };

/** Typed text by enrollment and part. */
export type Edits = Record<string, Record<string, string>>;

/**
 * Saves marks shortly after typing. Only one request runs at a time, so an older value can never
 * arrive after a newer one. Marks that could not be saved stay in the queue.
 */
export function useMarkEditor(sectionId: string) {
  const client = useQueryClient();
  const [edits, setEdits] = useState<Edits>({});
  const [saveState, setSaveState] = useState<SaveState>({ step: 'idle' });
  const queue = useRef(new Map<string, MarkInput>());
  const isSaving = useRef(false);
  const timer = useRef<number>(undefined);

  const flush = useCallback(async () => {
    window.clearTimeout(timer.current);
    if (isSaving.current || queue.current.size === 0) return;
    isSaving.current = true;
    setSaveState({ step: 'saving' });
    const batch = [...queue.current];
    queue.current.clear();
    const marks = batch.map(([, mark]) => mark);
    try {
      await api(`/results/sections/${sectionId}/marks`, { method: 'PUT', body: { marks } });
      client.setQueryData<MarksheetDto>(marksheetKey(sectionId), (sheet) => sheet && applyMarks(sheet, marks));
      isSaving.current = false;
      // More marks were typed in the meantime.
      const hasMore = queue.current.size > 0;
      setSaveState({ step: hasMore ? 'waiting' : 'saved' });
      if (hasMore) timer.current = window.setTimeout(() => void flush(), SAVE_DELAY_MS);
    } catch (error) {
      // A newer value of the same field wins over the one that failed.
      queue.current = new Map([...batch, ...queue.current]);
      isSaving.current = false;
      setSaveState({ step: 'failed', message: messageOf(error) });
      if (error instanceof ApiError && error.status === 0) {
        timer.current = window.setTimeout(() => void flush(), RETRY_MS);
      }
    }
  }, [client, sectionId]);

  const change = useCallback(
    (enrollment: string, part: { name: string; max: number }, text: string) => {
      setEdits((current) => ({ ...current, [enrollment]: { ...current[enrollment], [part.name]: text } }));
      const key = `${enrollment} ${part.name}`;
      const { score, problem } = readScore(text, part.max);
      window.clearTimeout(timer.current);
      if (problem) queue.current.delete(key);
      else queue.current.set(key, { enrollment, part: part.name, score });
      if (queue.current.size > 0) {
        if (!isSaving.current) setSaveState({ step: 'waiting' });
        timer.current = window.setTimeout(() => void flush(), SAVE_DELAY_MS);
      } else if (!isSaving.current) setSaveState({ step: 'idle' });
    },
    [flush],
  );

  // The browser asks before it closes a page with marks that are not saved.
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => {
      if (queue.current.size > 0 || isSaving.current) event.preventDefault();
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  // Leaving the page inside the app saves the rest and refreshes the lists.
  useEffect(
    () => () => {
      void flush().then(() => client.invalidateQueries({ queryKey: ['results', 'sections'] }));
    },
    [flush, client],
  );

  return { edits, saveState, change, flush };
}
