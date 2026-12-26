import { Copy, Download } from 'lucide-react';
import { ACTIVATION_CODE_DAYS, showActivationCode, type IssuedCode } from '@ums/shared';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { downloadCsv } from '@/lib/download';
import { formatMoment } from '@/lib/format';

/** The only place where codes are visible. The server keeps their hashes, so it cannot show them again. */
export function CodesModal({ items, onClose }: { items: IssuedCode[]; onClose: () => void }) {
  const showToast = useToast();
  const single = items.length === 1 ? items[0] : undefined;

  const download = () =>
    downloadCsv('activation-codes.csv', [
      ['name', 'loginId', 'email', 'activationCode', 'validUntil'],
      ...items.map((item) => [
        item.name,
        item.loginId,
        item.email,
        showActivationCode(item.code),
        formatMoment(item.expiresAt),
      ]),
    ]);

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      showToast('Code copied');
    } catch {
      showToast('The browser blocked copying. Select the code and copy it', 'error');
    }
  }

  return (
    <Modal title={single ? 'Activation code' : `${items.length} accounts created`} onClose={onClose}>
      <p>
        {single
          ? 'Give this code to the user now. It is shown only once. A lost code can be replaced with a new one.'
          : `Download the activation codes now. They are shown only once and work for ${ACTIVATION_CODE_DAYS} days.`}
      </p>
      {single && (
        <dl className="mt-5 space-y-2 rounded-control bg-canvas p-4">
          <div className="flex justify-between gap-4">
            <dt>Name</dt>
            <dd className="min-w-0 text-right font-bold text-navy">{single.name}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt>Login ID</dt>
            <dd className="font-bold text-navy tabular-nums">{single.loginId}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-4">
            <dt>Code</dt>
            <dd className="font-mono text-xl font-bold text-navy select-all">{showActivationCode(single.code)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt>Valid until</dt>
            <dd className="text-right font-bold text-navy tabular-nums">{formatMoment(single.expiresAt)}</dd>
          </div>
        </dl>
      )}
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
        {single ? (
          <Button onClick={() => void copy(showActivationCode(single.code))}>
            <Copy size={18} aria-hidden /> Copy code
          </Button>
        ) : (
          <Button onClick={download}>
            <Download size={18} aria-hidden /> Download codes
          </Button>
        )}
      </div>
    </Modal>
  );
}
