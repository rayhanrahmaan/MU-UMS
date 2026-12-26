import { Copy, Download } from 'lucide-react';
import type { IssuedCredential } from '@ums/shared';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';
import { downloadCsv } from '@/lib/download';

export function CredentialsModal({ items, onClose }: { items: IssuedCredential[]; onClose: () => void }) {
  const showToast = useToast();
  const single = items.length === 1 ? items[0] : undefined;

  const download = () =>
    downloadCsv('temporary-passwords.csv', [
      ['name', 'loginId', 'email', 'temporaryPassword'],
      ...items.map((item) => [item.name, item.loginId, item.email, item.temporaryPassword]),
    ]);

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      showToast('Password copied');
    } catch {
      showToast('The browser blocked copying. Select the password and copy it', 'error');
    }
  }

  return (
    <Modal title={single ? 'Temporary password' : `${items.length} accounts created`} onClose={onClose}>
      <p>
        {single
          ? 'Save this password now. It is shown only once, and the user must change it at first sign-in.'
          : 'Download the temporary passwords now. They are shown only once, and each user must change theirs at first sign-in.'}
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
          <div className="flex justify-between gap-4">
            <dt>Password</dt>
            <dd className="font-mono font-bold text-navy select-all">{single.temporaryPassword}</dd>
          </div>
        </dl>
      )}
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
        {single ? (
          <Button onClick={() => void copy(single.temporaryPassword)}>
            <Copy size={18} aria-hidden /> Copy password
          </Button>
        ) : (
          <Button onClick={download}>
            <Download size={18} aria-hidden /> Download CSV
          </Button>
        )}
      </div>
    </Modal>
  );
}
