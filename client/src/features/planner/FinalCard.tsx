import { useState } from 'react';
import { BookOpen, Pencil } from 'lucide-react';
import { findScoreProblem, marksNeeded, totalMarks, type NeededMarks, type PlannerCourse } from '@ums/shared';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { CardTitle } from '@/components/ui/Heading';
import { cx } from '@/lib/cx';

function readMark(text: string, max: number): { score: number | null; problem?: string } {
  const value = text.trim().replace(',', '.');
  if (value === '') return { score: null };
  if (!/^\d+(\.\d*)?$/.test(value)) return { score: null, problem: 'Enter a number' };
  const problem = findScoreProblem(Number(value), max);
  return problem ? { score: null, problem } : { score: Number(value) };
}

function NeededRow({ band, needed, max }: NeededMarks & { max: number }) {
  return (
    <li className="flex items-center gap-4 py-2.5">
      <span
        className={cx(
          'grid h-9 min-w-11 place-items-center rounded-[10px] px-2 font-extrabold',
          needed === null ? 'bg-canvas text-slate' : 'bg-sky text-royal-dark',
        )}
      >
        {band.grade}
      </span>
      <span
        className={cx(
          'ml-auto text-right text-sm tabular-nums',
          needed === null ? '' : needed === 0 ? 'font-bold text-positive' : 'font-bold text-navy',
        )}
      >
        {needed === null ? 'Out of reach' : needed === 0 ? 'You have enough' : `${needed} of ${max}`}
      </span>
    </li>
  );
}

/** The student types the marks. The app never fills them in, because they can be unpublished. */
function Estimator({ course }: { course: PlannerCourse }) {
  const { parts } = course;
  const [finalName, setFinalName] = useState(
    () => (parts.find((part) => /final/i.test(part.name)) ?? parts.at(-1)!).name,
  );
  const [texts, setTexts] = useState<Record<string, string>>({});
  const final = parts.find((part) => part.name === finalName)!;
  const others = parts.filter((part) => part !== final).map((part) => ({ ...part, ...readMark(texts[part.name] ?? '', part.max) }));
  const hasProblem = others.some((part) => part.problem);
  const missing = others.filter((part) => part.score === null && !part.problem);
  const earned = totalMarks(others.map((part) => part.score ?? 0));

  return (
    <>
      {parts.length > 1 && (
        <Field label="Marks to estimate" icon={BookOpen} hint={`Out of ${final.max}.`}>
          {(control) => (
            <select {...control} value={finalName} onChange={(event) => setFinalName(event.target.value)}>
              {parts.map((part) => (
                <option key={part.name} value={part.name}>
                  {part.name}
                </option>
              ))}
            </select>
          )}
        </Field>
      )}
      {others.map((part) => (
        <div key={part.name} className="mt-1">
          <Field label={`Your ${part.name.toLowerCase()} marks`} icon={Pencil} error={part.problem} hint={`Out of ${part.max}.`}>
            {(control) => (
              <input
                {...control}
                value={texts[part.name] ?? ''}
                onChange={(event) => setTexts({ ...texts, [part.name]: event.target.value })}
                inputMode="decimal"
                maxLength={6}
                autoComplete="off"
              />
            )}
          </Field>
        </div>
      ))}
      {!hasProblem && (
        <div role="status" className="mt-3">
          <p className="font-bold text-navy tabular-nums">
            {finalName} marks you need, with {earned} so far
          </p>
          {missing.length > 0 && (
            <p className="mt-1 text-[13px] font-semibold text-caution">
              Empty fields count as 0: {missing.map((part) => part.name.toLowerCase()).join(', ')}.
            </p>
          )}
          <ul className="mt-2 divide-y divide-[#edf0f7]">
            {marksNeeded(earned, final.max)
              .filter((item) => item.band.point > 0)
              .map((item) => (
                <NeededRow key={item.band.grade} {...item} max={final.max} />
              ))}
          </ul>
        </div>
      )}
    </>
  );
}

export function FinalCard({ courses }: { courses: PlannerCourse[] }) {
  const [courseId, setCourseId] = useState(courses[0]!.courseId);
  const course = courses.find((item) => item.courseId === courseId) ?? courses[0]!;
  return (
    <Card labelledBy="final-title">
      <CardTitle id="final-title">Marks needed in the final</CardTitle>
      <p className="mt-3 text-[13px]">Type the marks that you know. This page does not show or use marks from the system.</p>
      <div className="mt-4">
        <Field label="Course" icon={BookOpen} hint={course.code}>
          {(control) => (
            <select {...control} value={course.courseId} onChange={(event) => setCourseId(event.target.value)}>
              {courses.map((item) => (
                <option key={item.courseId} value={item.courseId}>
                  {item.title}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>
      <div className="mt-1">
        <Estimator key={course.courseId} course={course} />
      </div>
    </Card>
  );
}
