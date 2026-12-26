import { bestAttempts, GRADE_SCALE, projectCgpa, type Plan, type PlannerAttempt, type PlannerCourse, type PlannerDto } from '@ums/shared';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CardTitle } from '@/components/ui/Heading';
import { cx } from '@/lib/cx';
import { GradeSlider } from './GradeSlider';

const gradeOf = (point: number) => GRADE_SCALE.find((band) => band.point === point)?.grade ?? '';

/** Says which attempt counts when the student takes a course again. */
function retakeText(earlier: PlannerAttempt, planned: number | undefined): string {
  if (planned === undefined) return `You have ${earlier.grade} from before. It counts until you plan a better grade.`;
  if (planned > earlier.gradePoint) return `This replaces your earlier ${earlier.grade}.`;
  return `Your earlier ${earlier.grade} still counts, because the best result counts.`;
}

interface CoursePlanProps {
  course: PlannerCourse;
  earlier?: PlannerAttempt;
  value: number | undefined;
  onChange: (gradePoint: number | undefined) => void;
}

function CoursePlan({ course, earlier, value, onChange }: CoursePlanProps) {
  return (
    <li className="py-5 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-bold text-navy">{course.title}</h3>
          <p className="text-[13px] tabular-nums">
            {course.code}, {course.credits} credits{earlier && ', retake'}
          </p>
        </div>
        <p className="shrink-0 text-right leading-tight">
          <span className={cx('block font-extrabold text-navy tabular-nums', value === undefined ? 'text-sm' : 'text-2xl')}>
            {value === undefined ? 'Not planned' : gradeOf(value)}
          </span>
          {value !== undefined && <span className="text-[13px] tabular-nums">{value.toFixed(2)} points</span>}
        </p>
      </div>
      <div className="mt-3">
        <GradeSlider
          id={`plan-${course.courseId}`}
          label={`Planned grade for ${course.title}`}
          value={value}
          onChange={onChange}
        />
      </div>
      {earlier && <p className="mt-2 text-[13px] font-semibold text-royal-dark">{retakeText(earlier, value)}</p>}
    </li>
  );
}

function Projection({ data, plan }: { data: PlannerDto; plan: Plan }) {
  const projected = projectCgpa(data, plan);
  const isPlanned = Object.keys(plan).length > 0;
  const change = projected !== null && data.cgpa !== null ? projected - data.cgpa : 0;
  return (
    <div className="on-navy flex flex-wrap items-end justify-between gap-x-8 gap-y-3 rounded-card bg-navy px-5 py-5 text-white md:px-6">
      <div role="status">
        <p className="text-sm font-semibold text-white/80">{isPlanned ? 'Projected CGPA' : 'Official CGPA'}</p>
        <p className="text-[54px] leading-none font-extrabold tabular-nums">{projected?.toFixed(2) ?? 'None'}</p>
      </div>
      <p className="pb-1 text-sm font-semibold tabular-nums">
        {!isPlanned
          ? 'Move a slider to plan a grade.'
          : data.cgpa === null
            ? 'You have no published results yet.'
            : `Official ${data.cgpa.toFixed(2)}, ${
                change === 0 ? 'no change' : `${change > 0 ? 'up' : 'down'} ${Math.abs(change).toFixed(2)}`
              }`}
      </p>
    </div>
  );
}

interface GradePlanProps {
  data: PlannerDto;
  plan: Plan;
  onPlan: (plan: Plan) => void;
}

export function GradePlan({ data, plan, onPlan }: GradePlanProps) {
  const best = new Map(bestAttempts(data.attempts).map((attempt) => [attempt.courseId, attempt]));

  function change(courseId: string, gradePoint: number | undefined) {
    const { [courseId]: _old, ...others } = plan;
    onPlan(gradePoint === undefined ? others : { ...others, [courseId]: gradePoint });
  }

  return (
    <Card labelledBy="plan-title">
      <CardTitle
        id="plan-title"
        action={
          <Button variant="soft" size="sm" disabled={Object.keys(plan).length === 0} onClick={() => onPlan({})}>
            Clear plan
          </Button>
        }
      >
        Plan your grades
      </CardTitle>
      <div className="sticky top-16 z-10 -mx-1 bg-white px-1 py-4 lg:top-[92px]">
        <Projection data={data} plan={plan} />
      </div>
      <ul className="mt-2 divide-y divide-[#edf0f7]">
        {data.courses.map((course) => (
          <CoursePlan
            key={course.courseId}
            course={course}
            earlier={best.get(course.courseId)}
            value={plan[course.courseId]}
            onChange={(gradePoint) => change(course.courseId, gradePoint)}
          />
        ))}
      </ul>
    </Card>
  );
}
