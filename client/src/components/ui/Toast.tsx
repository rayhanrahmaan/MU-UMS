import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { CircleAlert, CircleCheck } from 'lucide-react';

interface Toast {
  text: string;
  tone: 'success' | 'error';
}
type ShowToast = (text: string, tone?: Toast['tone']) => void;

const ToastContext = createContext<ShowToast>(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<number>(undefined);

  const show = useCallback<ShowToast>((text, tone = 'success') => {
    window.clearTimeout(timer.current);
    setToast({ text, tone });
    timer.current = window.setTimeout(() => setToast(null), 5000);
  }, []);

  const Icon = toast?.tone === 'error' ? CircleAlert : CircleCheck;
  return (
    <ToastContext value={show}>
      {children}
      <div aria-live="polite" className="toast-area pointer-events-none fixed inset-x-4 bottom-6 z-50 flex justify-center">
        {toast && (
          <p className="on-navy flex items-center gap-2.5 rounded-control bg-navy px-5 py-3 font-semibold text-white shadow-raised">
            <Icon size={18} className="shrink-0" aria-hidden /> {toast.text}
          </p>
        )}
      </div>
    </ToastContext>
  );
}
