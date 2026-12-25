import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CalendarClock, DoorClosed, DoorOpen } from 'lucide-react';
import { windowState, type SemesterDto, type WindowState } from '@ums/shared';
import { EntityForm } from '@/components/forms/EntityForm';
import type { FieldDef } from '@/components/forms/fields';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { SectionHeading } from '@/components/ui/Heading';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { api, messageOf } from '@/lib/api';
import { formatMoment, toLocalInput } from '@/lib/format';

const TWO_WEEKS_MS = 14 * 86_400_000;

const states: Record<WindowState, { label: string; tone: 'positive' | 'caution' | 'neutral' }> = {
  open: { label: 'Open', tone: 'positive' },
  upcoming: { label: 'Not started', tone: 'caution' },
  closed: { label: 'Closed', tone: 'neutral' },
  unset: { label: 'No dates', tone: 'neutral' },
};

const fields: FieldDef[] = [
  { name: 'registrationOpensAt', label: 'Opens', kind: 'datetime', isWide: true },
  { name: 'registrationClosesAt', label: 'Closes', kind: 'datetime', isWide: true },
  { name: 'maxCredits', label: 'Credit limit per student', kind: 'number', isWide: true },
];

interface WindowValues {
  registrationOpensAt: string | null;
  registrationClosesAt: string | null;
  maxCredits: number;
}

export function RegistrationPanel({ semester }: { semester: SemesterDto }) {
  const [isEditing, setIsEditing] = useState(false);
  const client = useQueryClient();
  const showToast = useToast();
  const { registrationOpensAt: opensAt, registrationClosesAt: closesAt, maxCredits } = semester;
  const state = windowState(opensAt ? new Date(opensAt) : null, closesAt ? new Date(closesAt) : null);

  const send = async (body: object) => {
    await api(`/academics/semesters/${semester.id}/registration`, { method: 'PATCH', body });
    await Promise.all([
      client.invalidateQueries({ queryKey: ['semester'] }),
      client.invalidateQueries({ queryKey: ['academics'] }),
    ]);
  };
  const quick = useMutation({
    mutationFn: ({ body }: { body: WindowValues; done: string }) => send(body),
    onSuccess: (_data, { done }) => showToast(done),
    onError: (error) => showToast(messageOf(error), 'error'),
  });

  function openNow() {
    const now = Date.now();
    const keepsEnd = closesAt !== null && Date.parse(closesAt) > now;
    quick.mutate({
      body: {
        registrationOpensAt: new Date(now).toISOString(),
        registrationClosesAt: keepsEnd ? closesAt : new Date(now + TWO_WEEKS_MS).toISOString(),
        maxCredits,
      },
      done: keepsEnd ? 'Registration is open' : 'Registration is open for two weeks',
    });
  }

  function closeNow() {
    quick.mutate({
      body: { registrationOpensAt: opensAt, registrationClosesAt: new Date().toISOString(), maxCredits },
      done: 'Registration is closed',
    });
  }

  return (
    <Card className="mb-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-start gap-3">
            <SectionHeading>Registration, {semester.name}</SectionHeading>
            <Badge tone={states[state].tone}>{states[state].label}</Badge>
          </div>
          <p className="mt-3 tabular-nums">
            {opensAt && closesAt ? `${formatMoment(opensAt)} to ${formatMoment(closesAt)}` : 'Set the dates to let students register'}
            . At most {maxCredits} credits per student.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {state === 'open' ? (
            <Button variant="secondary" isLoading={quick.isPending} onClick={closeNow}>
              <DoorClosed size={18} aria-hidden /> Close now
            </Button>
          ) : (
            <Button isLoading={quick.isPending} onClick={openNow}>
              <DoorOpen size={18} aria-hidden /> Open now
            </Button>
          )}
          <Button variant="secondary" onClick={() => setIsEditing(true)}>
            <CalendarClock size={18} aria-hidden /> Change dates
          </Button>
        </div>
      </div>

      {isEditing && (
        <Modal title="Registration window" onClose={() => setIsEditing(false)}>
          <EntityForm
            fields={fields}
            initial={{
              registrationOpensAt: toLocalInput(opensAt),
              registrationClosesAt: toLocalInput(closesAt),
              maxCredits,
            }}
            saveLabel="Save dates"
            onSave={async (body) => {
              await send(body);
              setIsEditing(false);
              showToast('Registration dates saved');
            }}
            onCancel={() => setIsEditing(false)}
          />
        </Modal>
      )}
    </Card>
  );
}
