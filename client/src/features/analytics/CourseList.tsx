import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { ProgressBar } from '@/components/ui/ProgressBar';

const FIRST_ROWS = 6;

interface CourseListProps {
  rows: { code: string; title: string; value: number; max: number; text: string; isProblem: boolean }[];
}

/** One bar for each course with its numbers. Long lists open with a button. */
export function CourseList({ rows }: CourseListProps) {
  const [isOpen, setIsOpen] = useState(false);
  const shown = isOpen ? rows : rows.slice(0, FIRST_ROWS);
  return (
    <>
      <ul className="space-y-[15px]">
        {shown.map(({ code, title, value, max, text, isProblem }) => (
          <li key={code}>
            <p className="flex justify-between gap-3 text-sm font-semibold text-navy">
              <span className="min-w-0 break-words">
                {code}, {title}
              </span>
              <span className="shrink-0 tabular-nums">{text}</span>
            </p>
            <ProgressBar value={value} max={max} tone={isProblem ? 'problem' : 'royal'} className="mt-[7px]" />
          </li>
        ))}
      </ul>
      {rows.length > FIRST_ROWS && (
        <Button variant="soft" size="sm" className="mt-5" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
          {isOpen ? 'Show fewer' : `Show all ${rows.length} courses`}
        </Button>
      )}
    </>
  );
}
