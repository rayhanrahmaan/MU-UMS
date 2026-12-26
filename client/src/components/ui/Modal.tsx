import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { cx } from '@/lib/cx';

interface ModalProps {
  title: string;
  onClose: () => void;
  isWide?: boolean;
  children: ReactNode;
}

/** The native dialog keeps focus inside, closes with Escape and returns focus on close. */
export function Modal({ title, onClose, isWide, children }: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        // File inputs also send a cancel event, which bubbles up to here.
        if (event.target !== ref.current) return;
        event.preventDefault();
        onClose();
      }}
      onClose={() => {
        // Browsers can close the dialog without asking when Escape is pressed twice.
        if (ref.current && !ref.current.open) onClose();
      }}
      className={cx(
        'm-auto max-h-[92dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-card border border-line bg-white p-0 text-slate shadow-raised backdrop:bg-navy/55 app:border-0',
        isWide ? 'max-w-3xl' : 'max-w-lg',
      )}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-line bg-white px-5 py-4 md:px-6">
        <h2 id={titleId} className="flex items-center gap-3 text-lg font-bold text-navy">
          <span aria-hidden className="hidden h-5 w-1.5 shrink-0 -skew-x-[18deg] rounded-[1px] bg-crimson app:block" />
          {title}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="grid size-10 place-items-center rounded-control text-slate transition hover:bg-canvas hover:text-navy app:hover:bg-sky app:hover:text-royal-dark"
        >
          <X size={20} aria-hidden />
        </button>
      </div>
      <div className="p-5 md:p-6">{children}</div>
    </dialog>
  );
}
