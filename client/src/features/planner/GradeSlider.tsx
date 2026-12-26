import type { CSSProperties } from 'react';
import { GRADE_SCALE } from '@ums/shared';
import { cx } from '@/lib/cx';

/** From F to A+. Position 0 of the slider means that the course is not planned. */
const steps = [...GRADE_SCALE].reverse();

interface GradeSliderProps {
  id: string;
  label: string;
  /** Planned grade point, or undefined while the course is not planned. */
  value: number | undefined;
  onChange: (gradePoint: number | undefined) => void;
}

export function GradeSlider({ id, label, value, onChange }: GradeSliderProps) {
  const position = value === undefined ? 0 : steps.findIndex((step) => step.point === value) + 1;
  const text = position === 0 ? 'Not planned' : `${steps[position - 1]!.grade}, ${value!.toFixed(2)} points`;
  return (
    <div>
      <input
        id={id}
        type="range"
        min={0}
        max={steps.length}
        step={1}
        value={position}
        aria-label={label}
        aria-valuetext={text}
        onChange={(event) => onChange(steps[Number(event.target.value) - 1]?.point)}
        className="grade-slider"
        style={{ '--filled': `${(position / steps.length) * 100}%` } as CSSProperties}
      />
      <div aria-hidden className="mx-3 flex justify-between text-xs font-semibold tabular-nums">
        {['None', ...steps.map((step) => step.grade)].map((grade, index) => (
          <span
            key={grade}
            className={cx(
              'flex w-0 justify-center whitespace-nowrap',
              index === position && 'font-extrabold text-navy',
            )}
          >
            {grade}
          </span>
        ))}
      </div>
    </div>
  );
}
