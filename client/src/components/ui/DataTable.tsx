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

/** A table on wide screens and stacked rows on phones. The first column is the row title. */
export function DataTable<T>({ caption, columns, rows, rowKey, actions }: DataTableProps<T>) {
  const [title, ...others] = columns;
  return (
    <>
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-line text-[13px] text-navy">
              {columns.map((column) => (
                <th key={column.header} scope="col" className={cx('px-3 pb-3 font-bold', column.isNumeric && 'text-right')}>
                  {column.header}
                </th>
              ))}
              {actions && (
                <th scope="col" className="px-3 pb-3 text-right font-bold">
                  Actions
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr key={rowKey(row)} className="transition hover:bg-canvas/70">
                {columns.map((column, index) => (
                  <td
                    key={column.header}
                    className={cx(
                      'px-3 py-3 align-middle',
                      index === 0 && 'font-bold text-navy',
                      column.isNumeric && 'text-right tabular-nums',
                    )}
                  >
                    {column.cell(row)}
                  </td>
                ))}
                {actions && (
                  <td className="px-3 py-2">
                    <div className="flex justify-end gap-1">{actions(row)}</div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-line md:hidden">
        {rows.map((row) => (
          <li key={rowKey(row)} className="py-4 first:pt-0 last:pb-0">
            <p className="font-bold text-navy">{title!.cell(row)}</p>
            <dl className="mt-2 space-y-1.5 text-sm">
              {others.map((column) => (
                <div key={column.header} className="flex justify-between gap-4">
                  <dt className="shrink-0">{column.header}</dt>
                  <dd className="text-right font-semibold break-words text-navy tabular-nums">{column.cell(row)}</dd>
                </div>
              ))}
            </dl>
            {actions && <div className="mt-3 flex flex-wrap gap-1">{actions(row)}</div>}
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
    <nav aria-label="Pages" className="mt-5 flex items-center justify-between gap-4 border-t border-line pt-4 text-sm">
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
