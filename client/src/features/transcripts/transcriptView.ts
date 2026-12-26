import type { TranscriptStatus } from '@ums/shared';
import type { Tone } from '@/components/ui/Badge';

export const transcriptLabels: Record<TranscriptStatus, { label: string; tone: Tone }> = {
  valid: { label: 'Valid', tone: 'positive' },
  superseded: { label: 'Superseded', tone: 'caution' },
  revoked: { label: 'Revoked', tone: 'problem' },
};
