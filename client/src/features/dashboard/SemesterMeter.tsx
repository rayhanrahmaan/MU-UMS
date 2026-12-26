import type { SemesterDto } from '@ums/shared';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { semesterProgress } from '@/lib/campusTime';

export function SemesterMeter({ semester }: { semester: SemesterDto }) {
  const { passedDays, totalDays, text } = semesterProgress(semester);
  return (
    <>
      <p className="mb-2 font-bold text-navy tabular-nums">{text}</p>
      <ProgressBar value={passedDays} max={totalDays} tone="navy" />
    </>
  );
}
