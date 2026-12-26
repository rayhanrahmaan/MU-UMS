import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Page } from '@ums/shared';
import { cx } from '@/lib/cx';
import { Button } from './Button';

export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
  isNumeric?: boolean;
}

interface DataTableProps<T> {
  caption: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  actions?: (row: T) => ReactNode;
}

/** A table on wide screens and one card per row on phones. The first column is the row title. */
export function DataTable<T>({ caption, columns, rows, rowKey, actions }: DataTableProps<T>) {
  const [title, ...others] = columns;
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-separate border-spacing-0 text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="text-[13px] text-navy *:bg-canvas *:first:rounded-l-control *:last:rounded-r-control">
              {columns.map((column) => (
                <th key={column.header} scope="col" className={cx('px-4 py-3 font-bold whitespace-nowrap', column.isNumeric && 'text-right')}>
                  {column.header}
                </th>
              ))}
              {actions && (
                <th scope="col" className="px-4 py-3 text-right font-bold">
                  Actions
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={rowKey(row)} className="group/row transition hover:bg-sky/45">
                {columns.map((column, index) => (
                  <td
                    key={column.header}
                    className={cx(
                      'border-b border-line px-4 py-4 align-middle group-last/row:border-0',
                      index === 0 && 'font-bold text-navy',
                      column.isNumeric && 'text-right tabular-nums',
                    )}
                  >
                    {column.cell(row)}
                  </td>
                ))}
                {actions && (
                  <td className="border-b border-line px-4 py-2.5 group-last/row:border-0">
                    <div className="flex justify-end gap-2">{actions(row)}</div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="space-y-3 md:hidden">
        {rows.map((row) => (
          <li key={rowKey(row)} className="rounded-[14px] bg-fill p-4">
            <p className="font-bold text-navy">{title!.cell(row)}</p>
            <dl className="mt-2 space-y-1.5 text-sm">
              {others.map((column) => (
                <div key={column.header} className="flex justify-between gap-4">
                  <dt className="shrink-0">{column.header}</dt>
                  <dd className="min-w-0 text-right font-semibold break-words text-navy tabular-nums">{column.cell(row)}</dd>
                </div>
              ))}
            </dl>
            {actions && <div className="mt-4 flex flex-wrap gap-2">{actions(row)}</div>}
          </li>
        ))}
      </ul>
    </>
  );
}

export function Pagination({ data, onChange }: { data: Page<unknown>; onChange: (page: number) => void }) {
  const lastPage = Math.max(1, Math.ceil(data.total / data.pageSize));
  if (lastPage === 1) return null;
  return (
    <nav aria-label="Pages" className="mt-4 flex flex-wrap items-center justify-between gap-4 text-sm">
      <span className="tabular-nums">
        Page {data.page} of {lastPage}, {data.total} in total
      </span>
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" disabled={data.page <= 1} onClick={() => onChange(data.page - 1)}>
          <ChevronLeft size={16} aria-hidden /> Previous
        </Button>
        <Button variant="secondary" size="sm" disabled={data.page >= lastPage} onClick={() => onChange(data.page + 1)}>
          Next <ChevronRight size={16} aria-hidden />
        </Button>
      </div>
    </nav>
  );
}
