import { useState, type DragEvent } from 'react';
import { CircleCheck, CircleX, FileSearch, LoaderCircle, type LucideIcon } from 'lucide-react';
import { cx } from '@/lib/cx';

type Result = { step: 'idle' | 'checking' } | { step: 'same' | 'different'; name: string } | { step: 'failed'; message: string };

const MAX_BYTES = 30 * 1024 * 1024;

async function hashFile(file: File): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function Answer({ icon: Icon, className, title, text }: { icon: LucideIcon; className: string; title: string; text: string }) {
  return (
    <div className={cx('mt-4 flex items-start gap-3 rounded-control p-4', className)}>
      <Icon size={24} className="mt-0.5 shrink-0" aria-hidden />
      <div className="min-w-0">
        <p className="font-extrabold">{title}</p>
        <p className="mt-0.5 text-sm break-words">{text}</p>
      </div>
    </div>
  );
}

/** Compares a PDF with the official one. The file stays on the device, only its fingerprint is calculated. */
export function FileCheck({ pdfHash }: { pdfHash: string }) {
  const [result, setResult] = useState<Result>({ step: 'idle' });
  const [isOver, setIsOver] = useState(false);

  async function check(file: File | undefined) {
    if (!file) return;
    if (!window.isSecureContext) {
      setResult({ step: 'failed', message: 'This check needs a secure address that starts with https.' });
      return;
    }
    if (file.size > MAX_BYTES) {
      setResult({ step: 'different', name: file.name });
      return;
    }
    setResult({ step: 'checking' });
    try {
      setResult({ step: (await hashFile(file)) === pdfHash ? 'same' : 'different', name: file.name });
    } catch {
      setResult({ step: 'failed', message: 'The file could not be read. Try again.' });
    }
  }

  const handleDrag = (event: DragEvent, isInside: boolean) => {
    event.preventDefault();
    setIsOver(isInside);
  };

  return (
    <>
      <p>Did you get the transcript as a PDF? Check that it is the original file.</p>
      <label
        onDragEnter={(event) => handleDrag(event, true)}
        onDragOver={(event) => handleDrag(event, true)}
        onDragLeave={(event) => handleDrag(event, false)}
        onDrop={(event) => {
          handleDrag(event, false);
          void check(event.dataTransfer.files[0]);
        }}
        className={cx(
          'mt-4 flex cursor-pointer flex-col items-center gap-2 rounded-[14px] border-2 border-dashed px-5 py-8 text-center transition has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-royal',
          isOver ? 'border-royal bg-sky' : 'border-soft bg-fill hover:border-royal hover:bg-white',
        )}
      >
        <FileSearch size={34} strokeWidth={1.7} className="text-royal" aria-hidden />
        <span className="font-bold text-navy">Drop the PDF here, or click to choose it</span>
        <span className="text-[13px]">The file stays on your device. Nothing is uploaded.</span>
        <input
          type="file"
          accept="application/pdf,.pdf"
          className="sr-only"
          onChange={(event) => {
            void check(event.target.files?.[0]);
            // Lets the same file be chosen again.
            event.target.value = '';
          }}
        />
      </label>
      <div role="status">
        {result.step === 'checking' && (
          <Answer icon={LoaderCircle} className="bg-sky text-royal-dark" title="Checking the file" text="One moment." />
        )}
        {result.step === 'same' && (
          <Answer
            icon={CircleCheck}
            className="bg-[#e3f6ea] text-[#12693a]"
            title="This is the original file"
            text={`${result.name} is identical to the PDF that the university issued.`}
          />
        )}
        {result.step === 'different' && (
          <Answer
            icon={CircleX}
            className="bg-[#fde8e8] text-crimson-dark"
            title="This is not the original file"
            text={`${result.name} differs from the PDF that the university issued. Compare its content with the official results on this page.`}
          />
        )}
        {result.step === 'failed' && (
          <Answer icon={CircleX} className="bg-[#fff1d6] text-[#8a5300]" title="Not checked" text={result.message} />
        )}
      </div>
      <p className="mt-4 text-[13px]">
        The check compares every byte. A file that somebody opened and saved again, printed to PDF, scanned or compressed
        also counts as changed, even when it looks the same.
      </p>
    </>
  );
}
