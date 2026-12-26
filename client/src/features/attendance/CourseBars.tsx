import { isLowAttendance, LOW_ATTENDANCE_PERCENT, type CourseAttendance } from '@ums/shared';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { cx } from '@/lib/cx';

/** Attendance of each course as a bar, with a warning for the courses that are too low. */
export function CourseBars({ courses }: { courses: CourseAttendance[] }) {
  const low = courses.filter((course) => isLowAttendance(course.percent));
  return (
    <>
      <ul className="space-y-[15px]">
        {courses.map(({ section, percent }) => (
          <li key={section.id}>
            <p className="flex justify-between gap-3 text-sm font-semibold text-navy">
              <span className="min-w-0">{section.courseTitle}</span>
              <span className={cx('shrink-0 tabular-nums', isLowAttendance(percent) && 'font-extrabold text-crimson-dark')}>
                {percent === null ? 'No classes yet' : `${percent}%`}
              </span>
            </p>
            <ProgressBar
              value={percent ?? 0}
              max={100}
              tone={isLowAttendance(percent) ? 'problem' : 'royal'}
              className="mt-[7px]"
            />
          </li>
        ))}
      </ul>
      {low.length > 0 && (
        <p className="mt-4 text-[13px] font-bold text-crimson-dark">
          {low.map((course) => course.section.courseTitle).join(', ')} {low.length === 1 ? 'is' : 'are'} below{' '}
          {LOW_ATTENDANCE_PERCENT}%.
        </p>
      )}
    </>
  );
}
