import { ATTENDANCE_STATUSES, type AttendanceStatus } from '@ums/shared';
import { cx } from '@/lib/cx';
import { statusLabels } from './attendanceView';

const chosen: Record<AttendanceStatus, string> = {
  present: 'bg-positive text-white',
  late: 'bg-caution text-white',
  absent: 'bg-crimson text-white',
  excused: 'bg-royal text-white',
};

interface StatusButtonsProps {
  name: string;
  value: AttendanceStatus | null;
  onChange: (status: AttendanceStatus) => void;
}

/** All four choices are visible, so a correction takes one click. */
export function StatusButtons({ name, value, onChange }: StatusButtonsProps) {
  return (
    <div role="group" aria-label={`Attendance of ${name}`} className="flex gap-1 rounded-[14px] bg-canvas p-1">
      {ATTENDANCE_STATUSES.map((status) => (
        <button
          key={status}
          type="button"
          aria-pressed={status === value}
          onClick={() => status !== value && onChange(status)}
          className={cx(
            'h-9 flex-1 rounded-[10px] px-2.5 text-[13px] font-bold transition focus-visible:-outline-offset-2 motion-safe:active:scale-97 sm:px-3.5',
            status === value ? chosen[status] : 'text-navy hover:bg-white',
          )}
        >
          {statusLabels[status].label}
        </button>
      ))}
    </div>
  );
}
