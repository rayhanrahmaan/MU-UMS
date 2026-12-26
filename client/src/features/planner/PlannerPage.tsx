import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Info } from 'lucide-react';
import type { Plan, PlannerDto } from '@ums/shared';
import { SoftLink } from '@/components/ui/ButtonLink';
import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/Heading';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { api } from '@/lib/api';
import { FinalCard } from './FinalCard';
import { GradePlan } from './GradePlan';
import { TargetCard } from './TargetCard';

function Planner({ data }: { data: PlannerDto }) {
  const [plan, setPlan] = useState<Plan>({});
  if (data.courses.length === 0) {
    return (
      <Card>
        <EmptyState
          title="There is no course to plan"
          action={<SoftLink to="/app/registration">Go to registration</SoftLink>}
        >
          {data.cgpa !== null && `Your official CGPA is ${data.cgpa.toFixed(2)}. `}
          Register a course this semester, and it appears here.
        </EmptyState>
      </Card>
    );
  }
  return (
    <div className="grid items-start gap-[22px] lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
      <GradePlan data={data} plan={plan} onPlan={setPlan} />
      <div className="space-y-[22px]">
        <TargetCard data={data} />
        <FinalCard courses={data.courses} />
      </div>
    </div>
  );
}

export function PlannerPage() {
  const query = useQuery({ queryKey: ['planner'], queryFn: () => api<PlannerDto>('/planner') });
  return (
    <>
      <PageHeader
        title="CGPA planner"
        description="Try grades for the courses of this semester and see what they do to your CGPA."
      />
      <p className="mb-[22px] flex items-start gap-2.5 rounded-control bg-sky px-4 py-3 font-semibold text-navy">
        <Info size={20} className="mt-0.5 shrink-0 text-royal" aria-hidden />
        This is only a calculator. Nothing is saved or sent, and your plan is gone when you leave this page.
      </p>
      {query.isPending ? (
        <LoadingRows />
      ) : query.isError ? (
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
      ) : (
        <Planner data={query.data} />
      )}
    </>
  );
}
