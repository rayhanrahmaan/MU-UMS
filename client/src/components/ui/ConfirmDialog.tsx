import { useState, type ReactNode } from 'react';
import { messageOf } from '@/lib/api';
import { Button } from './Button';
import { MainButton } from './MainButton';
import { Modal } from './Modal';
import { FormError } from './States';

interface ConfirmDialogProps {
  title: string;
  confirmLabel: string;
  busyLabel: string;
  /** True while something is missing that the action needs. */
  isBlocked?: boolean;
  /** The dialog stays open and shows the error when this fails. */
  onConfirm: () => Promise<unknown>;
  onClose: () => void;
  children: ReactNode;
}

/** Asks before an action that changes something for other people. */
export function ConfirmDialog({
  title,
  confirmLabel,
  busyLabel,
  isBlocked = false,
  onConfirm,
  onClose,
  children,
}: ConfirmDialogProps) {
  const [error, setError] = useState<unknown>(null);
  const [isBusy, setIsBusy] = useState(false);

  async function confirm() {
    setIsBusy(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch (problem) {
      setError(problem);
      setIsBusy(false);
    }
  }

  return (
    <Modal title={title} onClose={onClose}>
      {children}
      {error !== null && (
        <div className="mt-4">
          <FormError>{messageOf(error)}</FormError>
        </div>
      )}
      <div className="mt-6 flex flex-col-reverse gap-3 border-t border-line pt-5 sm:flex-row sm:justify-end">
        <Button variant="secondary" size="lg" onClick={onClose}>
          Cancel
        </Button>
        <MainButton
          type="button"
          status={isBusy ? 'loading' : 'idle'}
          busyLabel={busyLabel}
          disabled={isBlocked}
          onClick={() => void confirm()}
          className="sm:w-64"
        >
          {confirmLabel}
        </MainButton>
      </div>
    </Modal>
  );
}
