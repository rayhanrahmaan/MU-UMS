import type { AttendanceSessionDetailDto } from '@ums/shared';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

interface CloseDialogProps {
  session: AttendanceSessionDetailDto;
  onConfirm: () => Promise<unknown>;
  onClose: () => void;
}

export function CloseDialog({ session, onConfirm, onClose }: CloseDialogProps) {
  const missing = session.roster.filter((entry) => entry.status === null).length;
  return (
    <ConfirmDialog
      title="Close attendance?"
      confirmLabel="Close attendance"
      busyLabel="Closing"
      onConfirm={onConfirm}
      onClose={onClose}
    >
      <p>
        {missing === 0
          ? 'Every student is marked.'
          : `${missing} ${missing === 1 ? 'student is' : 'students are'} not marked yet and will be absent.`}{' '}
        Nobody can scan after this. You can still correct a student by hand.
      </p>
    </ConfirmDialog>
  );
}
