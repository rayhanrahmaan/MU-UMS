import { useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import type { PublicAddress, TranscriptDto, TranscriptPreviewDto } from '@ums/shared';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { api } from '@/lib/api';

/** Says why the QR code of a new transcript will not last. Null for a normal address. */
export function addressWarning({ origin, kind }: PublicAddress): string | null {
  if (kind === 'local') return `The QR code leads to ${origin}. Phones and other computers cannot open this address.`;
  if (kind === 'temporary') {
    return `The QR code leads to ${origin}. This is a temporary tunnel address. The code stops working when the address changes, and it cannot be repaired on a printed page.`;
  }
  return null;
}

interface DialogProps {
  onDone: (preview: TranscriptPreviewDto, message: string) => void;
  onClose: () => void;
}

export function IssueDialog({ preview, onDone, onClose }: DialogProps & { preview: TranscriptPreviewDto }) {
  const [isAccepted, setIsAccepted] = useState(false);
  const warning = addressWarning(preview.address);
  const current = preview.transcripts.find((item) => item.status === 'valid');
  return (
    <ConfirmDialog
      title="Issue this transcript?"
      confirmLabel="Issue transcript"
      busyLabel="Making the PDF"
      isBlocked={warning !== null && !isAccepted}
      onConfirm={async () => {
        const updated = await api<TranscriptPreviewDto>('/transcripts', {
          method: 'POST',
          body: { student: preview.student.id, acceptAddress: isAccepted },
        });
        onDone(updated, 'The transcript is issued');
      }}
      onClose={onClose}
    >
      <p>
        The results of {preview.student.name} are frozen as you see them in the preview. The student can download the PDF
        at once.
      </p>
      {current && (
        <p className="mt-3">
          {current.serial} becomes superseded, because a student has only one valid transcript.
        </p>
      )}
      {warning && (
        <div className="mt-4 rounded-control bg-[#fff1d6] p-4 text-[#8a5300]">
          <p className="flex items-start gap-2.5 font-semibold break-words">
            <TriangleAlert size={20} className="mt-0.5 shrink-0" aria-hidden />
            <span className="min-w-0">{warning}</span>
          </p>
          <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 font-bold">
            <input
              type="checkbox"
              checked={isAccepted}
              onChange={(event) => setIsAccepted(event.target.checked)}
              className="size-5 shrink-0 accent-navy"
            />
            I understand. Issue it with this address.
          </label>
        </div>
      )}
    </ConfirmDialog>
  );
}

const MIN_REASON = 5;

export function RevokeDialog({ transcript, onDone, onClose }: DialogProps & { transcript: TranscriptDto }) {
  const [reason, setReason] = useState('');
  return (
    <ConfirmDialog
      title={`Revoke ${transcript.serial}?`}
      confirmLabel="Revoke transcript"
      busyLabel="Revoking"
      isBlocked={reason.trim().length < MIN_REASON}
      onConfirm={async () => {
        const updated = await api<TranscriptPreviewDto>(`/transcripts/${transcript.id}/revoke`, {
          method: 'POST',
          body: { reason },
        });
        onDone(updated, `${transcript.serial} is revoked`);
      }}
      onClose={onClose}
    >
      <p>Everyone who scans its QR code will see that it is not valid. You cannot undo this.</p>
      <label className="mt-5 block font-bold text-navy" htmlFor="revoke-reason">
        Reason
      </label>
      <textarea
        id="revoke-reason"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        maxLength={300}
        rows={3}
        aria-describedby="revoke-hint"
        className="mt-1.5 w-full rounded-control border border-soft bg-fill px-3.5 py-2.5 text-base text-navy transition hover:bg-white focus:border-royal focus:bg-white focus:shadow-[0_0_0_5px_rgb(37_99_235/0.16)] focus:outline-hidden"
      />
      <p id="revoke-hint" className="mt-1 text-[13px]">
        At least {MIN_REASON} characters. Only the office sees the reason.
      </p>
    </ConfirmDialog>
  );
}
