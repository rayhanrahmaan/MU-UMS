import { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarCheck, CalendarX } from 'lucide-react';
import type { RegistrationDto, RegistrationSection } from '@ums/shared';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CardTitle, PageHeader } from '@/components/ui/Heading';
import { Modal } from '@/components/ui/Modal';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { api, messageOf } from '@/lib/api';
import { cx } from '@/lib/cx';
import { windowText } from '@/lib/registrationWindow';
import { CourseItem } from './CourseItem';
import { CreditMeter } from './CreditMeter';
import { MiniWeek, type MiniBlock } from './MiniWeek';

const registrationKey = ['registration'];
type Filter = 'all' | 'cohort' | 'mine';

export function RegistrationPage() {
  const client = useQueryClient();
  const showToast = useToast();
  const [filter, setFilter] = useState<Filter>('all');
  const [preview, setPreview] = useState<RegistrationSection | null>(null);
  const [dropping, setDropping] = useState<{ id: string; name: string } | null>(null);

  const query = useQuery({
    queryKey: registrationKey,
    queryFn: () => api<RegistrationDto>('/registration'),
    // Other students take seats while this page is open.
    refetchInterval: 15_000,
    staleTime: 0,
  });

  const change = useMutation({
    mutationFn: ({ id, method }: { id: string; method: 'PUT' | 'DELETE'; done: string }) =>
      api<RegistrationDto>(`/registration/sections/${id}`, { method }),
    // An older answer of the timer must not replace the new state.
    onMutate: () => client.cancelQueries({ queryKey: registrationKey }),
    onSuccess: (data, { done }) => {
      client.setQueryData(registrationKey, data);
      void client.invalidateQueries({ queryKey: ['routine', 'mine'] });
      showToast(done);
    },
    onError: (error) => {
      showToast(messageOf(error), 'error');
      void client.invalidateQueries({ queryKey: registrationKey });
    },
    onSettled: () => setDropping(null),
  });

  const data = query.data;
  const courseBySection = useMemo(
    () => new Map(data?.courses.flatMap((course) => course.sections.map((section) => [section.id, course] as const))),
    [data],
  );

  if (query.isPending) return <LoadingRows />;
  if (query.isError && !data) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  if (!data?.semester) {
    return (
      <>
        <PageHeader title="Course registration" />
        <EmptyState title="No semester is active" />
      </>
    );
  }

  const { courses, credits, week, window, hasTimes } = data;
  const isOpen = window.state === 'open';
  const registered = courses.flatMap((course) =>
    course.sections.filter((section) => section.isRegistered).map((section) => ({ course, section })),
  );
  const visible = courses.filter((course) => {
    if (filter === 'mine') return course.sections.some((section) => section.isRegistered);
    if (filter === 'cohort') return course.sections.some((section) => section.isOwnCohort);
    return true;
  });

  const previewCourse = preview && !preview.isRegistered ? courseBySection.get(preview.id) : undefined;
  const blocks: MiniBlock[] = registered.flatMap(({ course, section }) =>
    section.slots.map((slot, index) => ({
      ...slot,
      key: `${section.id}-${index}`,
      label: course.label,
      tone: 'registered' as const,
    })),
  );
  if (preview && previewCourse) {
    blocks.push(
      ...preview.slots.map((slot, index) => ({
        ...slot,
        key: `preview-${index}`,
        label: previewCourse.label,
        tone: preview.block?.code === 'TIME_CLASH' ? ('clash' as const) : ('preview' as const),
      })),
    );
  }
  // Changing section inside one course does not add credits.
  const hasCourse = previewCourse?.sections.some((section) => section.isRegistered);
  const extraCredits = previewCourse && !hasCourse ? previewCourse.credits : 0;
  const nameOf = (section: RegistrationSection) => `${courseBySection.get(section.id)?.label} ${section.label}`;

  return (
    <>
      <PageHeader title="Course registration" description={data.semester} />
      <p
        className={cx(
          'mb-6 flex items-center gap-2.5 rounded-control px-4 py-3 font-semibold',
          isOpen ? 'bg-positive/10 text-positive' : 'bg-caution/10 text-caution',
        )}
      >
        {isOpen ? <CalendarCheck size={20} aria-hidden /> : <CalendarX size={20} aria-hidden />}
        {windowText(window)}
      </p>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* The week stays in view. On a phone it is smaller, and it scrolls away when the screen is very low. */}
        <Card className="z-10 max-lg:p-4 max-lg:shadow-raised lg:sticky lg:top-21 lg:order-last max-lg:[@media(min-height:640px)]:sticky max-lg:[@media(min-height:640px)]:top-[72px]">
          <CreditMeter used={credits.used} max={credits.max} extra={extraCredits} />
          <div className="mt-3 mb-3 lg:mt-7 lg:mb-4">
            <div className="max-lg:sr-only">
              <CardTitle>My week</CardTitle>
            </div>
          </div>
          <MiniWeek
            week={week}
            blocks={blocks}
            summary={
              registered.length > 0
                ? `Week with ${registered.map(({ course, section }) => `${course.label} ${section.label}`).join(', ')}`
                : 'Empty week'
            }
          />
          <p
            className={cx(
              'mt-3 text-[13px]',
              preview?.block?.code === 'TIME_CLASH' ? 'font-semibold text-crimson-dark' : 'max-lg:sr-only',
            )}
            aria-live="polite"
          >
            {!hasTimes
              ? 'Class times appear when the routine is published.'
              : preview?.block?.code === 'TIME_CLASH'
                ? preview.block.message
                : 'Point at a section to see it in your week.'}
          </p>
        </Card>

        <div className="min-w-0">
          <SegmentedControl
            label="Show courses"
            value={filter}
            options={[
              { value: 'all', label: 'All courses' },
              { value: 'cohort', label: 'For my Batch-Section' },
              { value: 'mine', label: `Registered (${registered.length})` },
            ]}
            onChange={setFilter}
          />
          {visible.length === 0 ? (
            <Card className="mt-5">
              <EmptyState
                title={filter === 'mine' ? 'You have not registered any course yet' : 'No courses are on offer yet'}
              />
            </Card>
          ) : (
            <ul className="mt-5 space-y-5">
              {visible.map((course) => (
                <CourseItem
                  key={course.id}
                  course={course}
                  week={week}
                  hasTimes={hasTimes}
                  canChange={isOpen}
                  busyId={change.isPending ? change.variables.id : null}
                  onPreview={setPreview}
                  onAdd={(section) =>
                    change.mutate({ id: section.id, method: 'PUT', done: `${nameOf(section)} added` })
                  }
                  onDrop={(section) => setDropping({ id: section.id, name: nameOf(section) })}
                />
              ))}
            </ul>
          )}
        </div>
      </div>

      {dropping && (
        <Modal title={`Drop ${dropping.name}?`} onClose={() => setDropping(null)}>
          <p>Your seat becomes free at once, and another student can take it.</p>
          <div className="mt-6 flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDropping(null)}>
              Keep course
            </Button>
            <Button
              variant="danger"
              isLoading={change.isPending}
              onClick={() => change.mutate({ id: dropping.id, method: 'DELETE', done: `${dropping.name} dropped` })}
            >
              Drop course
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
