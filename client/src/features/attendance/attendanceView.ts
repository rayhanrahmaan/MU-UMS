import type { AttendanceSessionDto, AttendanceStatus } from '@ums/shared';
import type { Tone } from '@/components/ui/Badge';
import { formatDay } from '@/lib/format';

export const statusLabels: Record<AttendanceStatus, { label: string; tone: Tone }> = {
  present: { label: 'Present', tone: 'positive' },
  late: { label: 'Late', tone: 'caution' },
  absent: { label: 'Absent', tone: 'problem' },
  excused: { label: 'Excused', tone: 'info' },
};

export const whenText = ({ date, start, end }: Pick<AttendanceSessionDto, 'date' | 'start' | 'end'>) =>
  `${formatDay(date)}, ${start} to ${end}`;

export const projectorPath = (id: string) => `/attendance/${id}/live`;
export const sessionPath = (id: string) => `/app/attendance/${id}`;
