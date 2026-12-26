import { useEffect, useRef, useState } from 'react';
import type QrScanner from 'qr-scanner';
import { FormError } from '@/components/ui/States';
import { findToken } from './scanLink';

interface ScannerViewProps {
  /** Called once with the token of a valid attendance code. */
  onToken: (token: string) => void;
}

/** The camera of the phone inside the page. It loads only when a student opens it. */
export function ScannerView({ onToken }: ScannerViewProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const handler = useRef(onToken);
  const [problem, setProblem] = useState<string | null>(null);
  const [isWrongCode, setIsWrongCode] = useState(false);
  const [isReady, setIsReady] = useState(false);
  useEffect(() => {
    handler.current = onToken;
  }, [onToken]);

  useEffect(() => {
    if (!window.isSecureContext || !navigator.mediaDevices) {
      setProblem('The camera needs a secure address that starts with https. Use the camera app of your phone instead.');
      return;
    }
    let scanner: QrScanner | null = null;
    let isDone = false;

    async function start() {
      const { default: Scanner } = await import('qr-scanner');
      if (isDone || !videoRef.current) return;
      scanner = new Scanner(
        videoRef.current,
        ({ data }) => {
          if (isDone) return;
          const token = findToken(data);
          if (!token) {
            setIsWrongCode(true);
            return;
          }
          isDone = true;
          scanner?.stop();
          handler.current(token);
        },
        { returnDetailedScanResult: true, preferredCamera: 'environment', highlightScanRegion: true },
      );
      await scanner.start();
      if (!isDone) setIsReady(true);
    }

    start().catch(() => {
      if (!isDone) {
        setProblem(
          'The camera could not start. Allow the camera for this page, or use the camera app of your phone instead.',
        );
      }
    });
    return () => {
      isDone = true;
      scanner?.destroy();
    };
  }, []);

  if (problem) return <FormError>{problem}</FormError>;
  return (
    <div>
      <div className="relative aspect-square overflow-hidden rounded-[18px] bg-navy-deep [&_.scan-region-highlight-svg]:stroke-white!">
        <video ref={videoRef} muted playsInline className="size-full object-cover" />
        {!isReady && (
          <p role="status" className="absolute inset-0 grid place-items-center font-semibold text-white">
            Starting the camera
          </p>
        )}
      </div>
      <p aria-live="polite" className="mt-3 text-center text-sm font-semibold">
        {isWrongCode ? 'That is not an attendance code. Point at the code on the class screen.' : 'Point at the code on the class screen.'}
      </p>
    </div>
  );
}
