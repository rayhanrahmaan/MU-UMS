import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CircleCheck, Clock, LoaderCircle, ScanLine, TriangleAlert, type LucideIcon } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router';
import type { ScanResultDto } from '@ums/shared';
import { ProjectNotice } from '@/components/layout/ProjectNotice';
import { PublicHeader } from '@/components/layout/PublicHeader';
import { MainLink } from '@/components/ui/ButtonLink';
import { Card } from '@/components/ui/Card';
import { PageHeader } from '@/components/ui/Heading';
import { MainButton } from '@/components/ui/MainButton';
import { useAuth } from '@/features/auth/AuthProvider';
import { api, ApiError, messageOf } from '@/lib/api';
import { cx } from '@/lib/cx';
import { getDeviceId } from '@/lib/device';
import { formatTime } from '@/lib/format';
import { ScannerView } from './ScannerView';
import { findToken } from './scanLink';

type State =
  | { step: 'idle' | 'camera' | 'sending' }
  | { step: 'done'; result: ScanResultDto }
  | { step: 'failed'; message: string };

const tones = {
  positive: 'bg-[#e3f6ea] text-[#12693a]',
  caution: 'bg-[#fff1d6] text-[#8a5300]',
  problem: 'bg-[#fde8e8] text-crimson-dark',
  info: 'bg-sky text-royal',
};

interface MessageProps {
  icon: LucideIcon;
  tone: keyof typeof tones;
  title: string;
  text: string;
  isSpinning?: boolean;
}

const Message = ({ icon: Icon, tone, title, text, isSpinning }: MessageProps) => (
  <div role={tone === 'problem' ? 'alert' : 'status'} className="py-3 text-center">
    <span aria-hidden className={cx('mx-auto grid size-24 animate-pop place-items-center rounded-full', tones[tone])}>
      <Icon size={48} className={cx(isSpinning && 'animate-spin')} />
    </span>
    <p className="mt-5 text-2xl leading-tight font-extrabold text-navy">{title}</p>
    <p className="mt-2 tabular-nums">{text}</p>
  </div>
);

function ResultMessage({ status, section, courseTitle, markedAt, wasMarked }: ScanResultDto) {
  const where = `${section}, ${courseTitle}`;
  const when = wasMarked ? `You were marked before, at ${formatTime(markedAt)}.` : `Marked at ${formatTime(markedAt)}.`;
  if (status === 'late') return <Message icon={Clock} tone="caution" title="You are marked late" text={`${where}. ${when}`} />;
  if (status === 'present') {
    return <Message icon={CircleCheck} tone="positive" title="You are present" text={`${where}. ${when}`} />;
  }
  return (
    <Message
      icon={TriangleAlert}
      tone="caution"
      title={`Your teacher marked you ${status}`}
      text={`${where}. Talk to your teacher if this is wrong.`}
    />
  );
}

/** The page behind the QR code. A phone opens it from its camera app, or a student scans inside the page. */
export function AttendPage() {
  const { user } = useAuth();
  const { hash, search } = useLocation();
  const navigate = useNavigate();
  const client = useQueryClient();
  const [state, setState] = useState<State>({ step: 'idle' });
  const lastToken = useRef<string | null>(null);

  const send = useCallback(
    async (token: string) => {
      setState({ step: 'sending' });
      try {
        const result = await api<ScanResultDto>('/attendance/scan', {
          method: 'POST',
          body: { token, deviceId: getDeviceId() },
        });
        setState({ step: 'done', result });
        void client.invalidateQueries({ queryKey: ['attendance'] });
      } catch (error) {
        // The API client has ended the session, so the effect below sends the student to the login page.
        if (error instanceof ApiError && error.status === 401) return;
        setState({ step: 'failed', message: messageOf(error) });
      }
    },
    [client],
  );

  useEffect(() => {
    if (!user) {
      // The code expires in seconds, so it is not kept during the login.
      const hasScanned = Boolean(hash || lastToken.current);
      void navigate('/', {
        replace: true,
        state: {
          from: hasScanned ? '/attend?again' : '/attend',
          notice: hasScanned ? 'Sign in first. Then scan the code on the class screen again.' : undefined,
        },
      });
      return;
    }
    if (user.mustChangePassword) {
      void navigate('/change-password', { replace: true });
      return;
    }
    if (!hash) return;
    // The token leaves the address bar and the history at once.
    void navigate('/attend', { replace: true });
    const token = findToken(hash);
    if (!token) {
      setState({ step: 'failed', message: 'This is not an attendance code' });
      return;
    }
    // Effects can run twice in development.
    if (token === lastToken.current) return;
    lastToken.current = token;
    if (user.role === 'student') void send(token);
  }, [user, hash, navigate, send]);

  if (!user) return null;

  function renderContent() {
    if (user!.role !== 'student') {
      return (
        <>
          <Message icon={TriangleAlert} tone="caution" title="Only students can scan" text="Sign in with a student account." />
          <div className="mt-5 flex justify-center">
            <MainLink to="/app">Go to my dashboard</MainLink>
          </div>
        </>
      );
    }
    if (state.step === 'sending') {
      return <Message icon={LoaderCircle} tone="info" title="Marking your attendance" text="One moment." isSpinning />;
    }
    if (state.step === 'camera') return <ScannerView onToken={(token) => void send(token)} />;
    if (state.step === 'done') {
      return (
        <>
          <ResultMessage {...state.result} />
          <div className="mt-5 flex justify-center">
            <MainLink to="/app">Go to my dashboard</MainLink>
          </div>
        </>
      );
    }
    return (
      <>
        {state.step === 'failed' ? (
          <Message icon={TriangleAlert} tone="problem" title="Not marked" text={`${state.message}.`} />
        ) : (
          <Message
            icon={ScanLine}
            tone="info"
            title={search === '?again' ? 'You are signed in. Scan again' : 'Scan the class code'}
            text="Use the camera app of your phone, or open the camera here."
          />
        )}
        <MainButton type="button" onClick={() => setState({ step: 'camera' })} className="mt-5">
          Open the camera
        </MainButton>
      </>
    );
  }

  return (
    <>
      <PublicHeader />
      <main className="app-shell min-h-dvh">
        <div className="mx-auto max-w-[480px] px-4 py-8">
          <PageHeader title="Attendance" />
          <Card>{renderContent()}</Card>
          <ProjectNotice />
        </div>
      </main>
    </>
  );
}
