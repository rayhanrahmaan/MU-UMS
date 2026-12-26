import { memo, useCallback, useRef, type KeyboardEvent } from 'react';
import { addMarks, type MarkPart, type MarksheetRow } from '@ums/shared';
import { cx } from '@/lib/cx';
import { readScore, type Edits } from './useMarkEditor';

const cellId = (row: number, column: number) => `${row}-${column}`;

interface MarkRowProps {
  row: MarksheetRow;
  index: number;
  parts: MarkPart[];
  /** Typed text by part. */
  edits?: Record<string, string>;
  /** Without it the marks are read only. */
  onChange?: (enrollment: string, part: MarkPart, text: string) => void;
}

const MarkRow = memo(function MarkRow({ row, index, parts, edits, onChange }: MarkRowProps) {
  const cells = parts.map((part, column) => {
    const text = edits?.[part.name] ?? row.scores[column]?.toString() ?? '';
    return { part, text, ...readScore(text, part.max) };
  });
  const { total, band, isComplete } = addMarks(cells.map((cell) => cell.score));
  return (
    <tr className="group/row transition focus-within:bg-sky/45 hover:bg-sky/45">
      <th
        scope="row"
        className="sticky left-0 z-[1] min-w-40 border-b border-line bg-white px-3 py-2.5 text-left group-last/row:border-0 group-focus-within/row:bg-[#f2f6ff] group-hover/row:bg-[#f2f6ff]"
      >
        <span className="block leading-snug font-bold text-navy">{row.name}</span>
        <span className="block text-[13px] font-medium tabular-nums">{row.studentId}</span>
      </th>
      {cells.map(({ part, text, problem }, column) => (
        <td key={part.name} className="border-b border-line px-2 py-2.5 text-center group-last/row:border-0">
          {onChange ? (
            <input
              data-cell={cellId(index, column)}
              value={text}
              onChange={(event) => onChange(row.enrollment, part, event.target.value)}
              onFocus={(event) => event.target.select()}
              inputMode="decimal"
              autoComplete="off"
              maxLength={6}
              aria-label={`${part.name} of ${row.name}, at most ${part.max}`}
              aria-invalid={problem ? true : undefined}
              title={problem ?? undefined}
              className={cx(
                'h-11 w-20 scroll-mt-64 scroll-mb-28 rounded-control border text-center text-base font-bold tabular-nums transition focus:outline-hidden',
                problem
                  ? 'border-crimson bg-[#fdeeef] text-crimson-dark focus:ring-2 focus:ring-crimson'
                  : 'border-soft bg-fill text-navy hover:bg-white focus:border-royal focus:bg-white focus:ring-1 focus:ring-royal focus:shadow-[0_0_0_5px_rgb(37_99_235/0.16)]',
              )}
            />
          ) : (
            <span className="font-semibold text-navy tabular-nums">{text || <span className="text-slate">Empty</span>}</span>
          )}
        </td>
      ))}
      <td className="border-b border-line px-3 text-right text-lg font-extrabold text-navy tabular-nums group-last/row:border-0">
        {total ?? ''}
      </td>
      <td className="border-b border-line px-3 text-center group-last/row:border-0">
        {band && (
          <span
            title={isComplete ? undefined : 'Not final. Some marks are empty'}
            className={cx(
              'inline-block min-w-11 rounded-lg px-2 py-1 font-extrabold tabular-nums',
              !isComplete ? 'text-slate/70' : band.point === 0 ? 'bg-[#fde8e8] text-crimson-dark' : 'bg-sky text-royal-dark',
            )}
          >
            {band.grade}
            {!isComplete && <span className="sr-only">, not final</span>}
          </span>
        )}
      </td>
    </tr>
  );
});

interface MarksTableProps {
  caption: string;
  parts: MarkPart[];
  rows: MarksheetRow[];
  edits?: Edits;
  onChange?: MarkRowProps['onChange'];
  /** Called when the teacher moves on with Enter or leaves the table. */
  onCommit?: () => void;
}

export function MarksTable({ caption, parts, rows, edits, onChange, onCommit }: MarksTableProps) {
  const bodyRef = useRef<HTMLTableSectionElement>(null);

  const moveTo = useCallback((row: number, column: number) => {
    const target = bodyRef.current?.querySelector<HTMLInputElement>(`[data-cell="${cellId(row, column)}"]`);
    target?.focus();
    target?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    return Boolean(target);
  }, []);

  /** Works like a spreadsheet. Left and right leave a field only when the cursor is at its end. */
  function handleKey(event: KeyboardEvent<HTMLTableSectionElement>) {
    const input = event.target as HTMLInputElement;
    const cell = input.dataset.cell;
    if (!cell || event.altKey || event.ctrlKey || event.metaKey) return;
    const [row, column] = cell.split('-').map(Number) as [number, number];
    const { selectionStart: start, selectionEnd: end, value } = input;
    const isAllSelected = start === 0 && end === value.length;

    if (event.key === 'Enter') {
      event.preventDefault();
      onCommit?.();
      if (event.shiftKey) moveTo(row - 1, column);
      else if (!moveTo(row + 1, column)) moveTo(0, column + 1);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      moveTo(row + 1, column);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      moveTo(row - 1, column);
    } else if (event.key === 'ArrowLeft' && !event.shiftKey && (isAllSelected || end === 0)) {
      event.preventDefault();
      moveTo(row, column - 1);
    } else if (event.key === 'ArrowRight' && !event.shiftKey && (isAllSelected || start === value.length)) {
      event.preventDefault();
      moveTo(row, column + 1);
    }
  }

  return (
    <div className="-mx-2 overflow-x-auto px-2">
      <table className="w-full border-separate border-spacing-0 text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="text-[13px] text-navy *:bg-canvas *:first:rounded-l-control *:last:rounded-r-control">
            <th scope="col" className="sticky left-0 z-[1] px-3 py-3 text-left font-bold">
              Student
            </th>
            {parts.map((part) => (
              <th key={part.name} scope="col" className="px-2 py-3 text-center font-bold whitespace-nowrap">
                {part.name}
                <span className="block font-semibold text-slate tabular-nums">of {part.max}</span>
              </th>
            ))}
            <th scope="col" className="px-3 py-3 text-right font-bold">
              Total
            </th>
            <th scope="col" className="px-3 py-3 text-center font-bold">
              Grade
            </th>
          </tr>
        </thead>
        <tbody
          ref={bodyRef}
          onKeyDown={handleKey}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) onCommit?.();
          }}
        >
          {rows.map((row, index) => (
            <MarkRow
              key={row.enrollment}
              row={row}
              index={index}
              parts={parts}
              edits={edits?.[row.enrollment]}
              onChange={onChange}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}
