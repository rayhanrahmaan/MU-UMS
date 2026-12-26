import type { TranscriptSnapshot } from '@ums/shared';
import { cx } from '@/lib/cx';

const cell = 'border-b border-[#edf0f7] py-2.5 align-top';

/** The results as they stand on the paper, in the same order. */
export function TranscriptRecord({ snapshot }: { snapshot: TranscriptSnapshot }) {
  const { student, semesters, cgpa, completedCredits, totalCredits } = snapshot;
  const facts: [string, string][] = [
    ['Student', student.name],
    ['Student ID', student.studentId],
    ['Program', student.program],
    ['Batch and cohort', `${student.batch}, ${student.cohort}`],
    ['Completed credits', `${completedCredits} of ${totalCredits}`],
  ];
  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-x-10 gap-y-5">
        <dl className="grid min-w-0 flex-1 basis-72 gap-x-8 gap-y-3 sm:grid-cols-2">
          {facts.map(([label, value]) => (
            <div key={label} className={cx('min-w-0', label === 'Program' && 'sm:col-span-2')}>
              <dt className="text-[13px]">{label}</dt>
              <dd className="font-bold break-words text-navy tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <p className="shrink-0 leading-tight">
          <span className="block text-[13px]">CGPA</span>
          <span className="text-[44px] leading-none font-extrabold text-navy tabular-nums">{cgpa.toFixed(2)}</span>
        </p>
      </div>
      {semesters.map((semester) => (
        <section key={semester.name} aria-label={semester.name} className="mt-7">
          <h3 className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b-2 border-navy pb-2">
            <span className="font-extrabold text-navy">{semester.name}</span>
            <span className="text-[13px] font-semibold tabular-nums">
              {semester.credits} credits, GPA {semester.gpa.toFixed(2)}, CGPA {semester.cgpa.toFixed(2)}
            </span>
          </h3>
          <table className="w-full text-sm">
            <caption className="sr-only">Results of {semester.name}</caption>
            <thead className="text-left text-[13px] text-navy">
              <tr>
                <th scope="col" className="py-2 font-bold">
                  Course
                </th>
                <th scope="col" className="hidden py-2 text-right font-bold sm:table-cell">
                  Credits
                </th>
                <th scope="col" className="w-16 py-2 text-center font-bold">
                  Grade
                </th>
                <th scope="col" className="w-14 py-2 text-right font-bold">
                  Points
                </th>
              </tr>
            </thead>
            <tbody>
              {semester.courses.map((course) => (
                <tr key={course.code}>
                  <th scope="row" className={cx(cell, 'pr-3 text-left font-medium')}>
                    <span className="block font-bold text-navy">{course.title}</span>
                    <span className="text-[13px] tabular-nums">
                      {course.code}
                      <span className="sm:hidden">, {course.credits} credits</span>
                    </span>
                  </th>
                  <td className={cx(cell, 'hidden text-right tabular-nums sm:table-cell')}>{course.credits}</td>
                  <td className={cx(cell, 'text-center font-extrabold text-navy')}>{course.grade}</td>
                  <td className={cx(cell, 'text-right tabular-nums')}>{course.gradePoint.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ))}
    </>
  );
}
