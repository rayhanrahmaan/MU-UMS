import { useState } from 'react';
import { Download } from 'lucide-react';
import { apiFile, messageOf } from '@/lib/api';
import { saveFile } from '@/lib/download';
import { Button } from './Button';
import { useToast } from './Toast';

interface DownloadButtonProps {
  /** API path of the file. */
  path: string;
  fileName: string;
  label: string;
  variant?: 'main' | 'soft' | 'secondary';
  size?: 'md' | 'sm';
  /** Tells screen readers which document it is. */
  about?: string;
}

/** Loads a protected PDF with the access token. A plain link could not send the token. */
export function DownloadButton({ path, fileName, label, variant = 'soft', size, about }: DownloadButtonProps) {
  const [isBusy, setIsBusy] = useState(false);
  const showToast = useToast();

  async function download() {
    setIsBusy(true);
    try {
      saveFile(await apiFile(path), fileName);
    } catch (error) {
      showToast(messageOf(error), 'error');
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <Button variant={variant} size={size} isLoading={isBusy} onClick={() => void download()}>
      {!isBusy && variant !== 'main' && <Download size={size === 'sm' ? 16 : 18} aria-hidden />}
      {label}
      {about && <span className="sr-only">: {about}</span>}
    </Button>
  );
}
