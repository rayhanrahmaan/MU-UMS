import { windowState, type SemesterDto, type WindowState } from '@ums/shared';
import type { Tone } from '@/components/ui/Badge';
import { formatMoment } from './format';

export const windowLabels: Record<WindowState, { label: string; tone: Tone }> = {
  open: { label: 'Open', tone: 'positive' },
  upcoming: { label: 'Not started', tone: 'caution' },
  closed: { label: 'Closed', tone: 'neutral' },
  unset: { label: 'No dates', tone: 'caution' },
};

export const windowOf = ({ registrationOpensAt: opens, registrationClosesAt: closes }: SemesterDto): WindowState =>
  windowState(opens ? new Date(opens) : null, closes ? new Date(closes) : null);

interface WindowDates {
  state: WindowState;
  opensAt: string | null;
  closesAt: string | null;
}

export function windowText({ state, opensAt, closesAt }: WindowDates): string {
  if (state === 'open') return `Registration is open until ${formatMoment(closesAt!)}`;
  if (state === 'upcoming') return `Registration opens on ${formatMoment(opensAt!)}`;
  if (state === 'closed') return `Registration closed on ${formatMoment(closesAt!)}`;
  return 'Registration has no dates yet';
}
