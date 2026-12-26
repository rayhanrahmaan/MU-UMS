import { useState } from 'react';
import { Target } from 'lucide-react';
import { averageNeeded, gradeForAverage, MAX_GRADE_POINT, type PlannerDto } from '@ums/shared';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { CardTitle } from '@/components/ui/Heading';

/** Reads a CGPA such as 3.5 or 3,50. */
function readTarget(text: string): { target: number | null; problem?: string } {
  const value = text.trim().replace(',', '.');
  if (value === '') return { target: null };
  if (!/^\d(\.\d{0,2})?$/.test(value)) return { target: null, problem: 'Use at most two decimals, for example 3.50' };
  const target = Number(value);
  if (target > MAX_GRADE_POINT) return { target: null, problem: `The highest CGPA is ${MAX_GRADE_POINT.toFixed(2)}` };
  return { target };
}

function Answer({ data, target }: { data: PlannerDto; target: number }) {
  const answer = averageNeeded(data, target);
  const goal = target.toFixed(2);
  if (!answer.isReachable) {
    return (
      <>
        <p className="font-bold text-crimson-dark">You cannot reach {goal} this semester.</p>
        <p className="mt-3 text-[34px] leading-tight font-extrabold text-navy tabular-nums">
          {answer.highest?.toFixed(2) ?? 'None'}
        </p>
        <p className="text-[13px]">is the highest CGPA you can reach, with A+ in every course of this semester.</p>
      </>
    );
  }
  if (answer.average === 0) {
    return <p className="font-bold text-positive">You keep {goal} or more with any grades this semester.</p>;
  }
  return (
    <>
      <p className="text-[34px] leading-tight font-extrabold text-navy tabular-nums">{answer.average.toFixed(2)}</p>
      <p className="text-[13px]">
        is the average grade point you need in your {data.courses.length === 1 ? 'course' : `${data.courses.length} courses`}{' '}
        this semester. {gradeForAverage(answer.average).grade} in every course is enough.
      </p>
    </>
  );
}

/** Counts every course of this semester. The sliders do not change the answer. */
export function TargetCard({ data }: { data: PlannerDto }) {
  const [text, setText] = useState('');
  const { target, problem } = readTarget(text);
  return (
    <Card labelledBy="target-title">
      <CardTitle id="target-title">Reach a target</CardTitle>
      <div className="mt-5">
        <Field label="Target CGPA" icon={Target} error={problem} hint="For all courses of this semester together.">
          {(control) => (
            <input
              {...control}
              value={text}
              onChange={(event) => setText(event.target.value)}
              inputMode="decimal"
              placeholder="3.50"
              maxLength={5}
              autoComplete="off"
            />
          )}
        </Field>
      </div>
      {target !== null && (
        <div role="status" className="mt-3">
          <Answer data={data} target={target} />
        </div>
      )}
    </Card>
  );
}
