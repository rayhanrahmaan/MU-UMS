import { useEffect, useState, type ReactNode } from 'react';
import { Maximize, Minimize, Moon, Sun, UserPen, Wifi, WifiOff, type LucideIcon } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { LATE_AFTER_MINUTES, QR_WINDOW_SECONDS, type AttendanceSessionDetailDto } from '@ums/shared';
import { ProjectNotice } from '@/components/layout/ProjectNotice';
import { Button } from '@/components/ui/Button';
import { MainLink } from '@/components/ui/ButtonLink';
import { QrCode } from '@/components/ui/QrCode';
import { EmptyState, ErrorState, FullPageLoading } from '@/components/ui/States';
import { useToast } from '@/components/ui/Toast';
import { cx } from '@/lib/cx';
import { formatTime } from '@/lib/format';
import { sessionPath, whenText } from './attendanceView';
import { CloseDialog } from './CloseDialog';
import { useLiveSession, type LiveCode } from './useLiveSession';

/** A code that is this old no longer works well, so the screen hides it. */
const STALE_MS = 2500;

function useClock(intervalMs: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(timer);
  }, [intervalMs]);
  return now;
}

function useFullscreen() {
  const [isFull, setIsFull] = useState(() => document.fullscreenElement !== null);
  useEffect(() => {
    const update = () => setIsFull(document.fullscreenElement !== null);
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);
  const toggle = () => {
    const change = isFull ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
    // Some phones do not allow it. The page fills the window anyway.
    change?.catch(() => undefined);
  };
  return { isFull, toggle };
}

const isLocalAddress = (url: string) => ['localhost', '127.0.0.1'].includes(new URL(url).hostname);

function CodePanel({ code, isDark }: { code: LiveCode | null; isDark: boolean }) {
  const left = (code?.deadline ?? 0) - useClock(200);
  const isFresh = code !== null && left > -STALE_MS;
  const seconds = Math.max(0, Math.ceil(left / 1000));
  return (
    <div className="mx-auto w-[min(88vw,60dvh)] lg:w-[min(50vw,calc(100dvh-15.5rem))]">
      <div className="grid aspect-square place-items-center overflow-hidden rounded-[24px] bg-white p-[3%]">
        {isFresh ? (
          <QrCode value={code.url} label="Attendance code. Scan it with the camera of your phone" />
        ) : (
          <p role="status" className="px-6 text-center text-xl font-bold text-navy">
            Waiting for the next code
          </p>
        )}
      </div>
      <div aria-hidden className={cx('mt-4 h-2.5 overflow-hidden rounded-full', isDark ? 'bg-white/15' : 'bg-navy/10')}>
        <span
          className="block h-full rounded-full bg-royal transition-[width] duration-200 ease-linear"
          style={{ width: `${isFresh ? Math.min(100, Math.max(0, left / (QR_WINDOW_SECONDS * 10))) : 0}%` }}
        />
      </div>
      <p className="mt-2 text-center text-lg font-bold tabular-nums">
        {isFresh ? `Next code in ${seconds} s` : 'Reconnecting'}
      </p>
      {code && isLocalAddress(code.url) && (
        <p className={cx('mt-1 text-center text-sm font-semibold', isDark ? 'text-[#ffc96b]' : 'text-caution')}>
          A phone cannot open this address. Set PUBLIC_APP_URL in server/.env.
        </p>
      )}
    </div>
  );
}

function ToolButton({ label, icon: Icon, onClick, isDark }: { label: string; icon: LucideIcon; onClick: () => void; isDark: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cx(
        'grid size-11 place-items-center rounded-control transition motion-safe:active:scale-97',
        isDark ? 'bg-white/10 hover:bg-white/20' : 'bg-white shadow-soft hover:bg-sky',
      )}
    >
      <Icon size={20} aria-hidden />
    </button>
  );
}

function LiveCount({ session, isDark }: { session: AttendanceSessionDetailDto; isDark: boolean }) {
  const { counts, roster, lateFrom } = session;
  const arrived = roster
    .filter((entry) => entry.status === 'present' || entry.status === 'late')
    .sort((a, b) => b.markedAt!.localeCompare(a.markedAt!));
  const isLateNow = useClock(5000) >= Date.parse(lateFrom);
  const soft = isDark ? 'text-white/75' : 'text-slate';
  return (
    <section aria-label="Students in class" className="flex min-h-0 flex-col">
      <p className="flex flex-wrap items-baseline gap-x-4" role="status">
        <span className="text-[clamp(5rem,15vw,12rem)] leading-[0.9] font-extrabold tabular-nums">{arrived.length}</span>
        <span className={cx('text-2xl font-bold tabular-nums xl:text-3xl', soft)}>of {roster.length} present</span>
      </p>
      <p className={cx('mt-4 text-lg font-semibold tabular-nums', soft)}>
        {isLateNow
          ? `A scan counts as late now. ${counts.late} late so far.`
          : `On time until ${formatTime(lateFrom)}, ${LATE_AFTER_MINUTES} minutes after the start.`}
      </p>
      <h2 className="mt-7 flex items-center gap-3 text-lg font-extrabold">
        <span aria-hidden className="h-5 w-2 -skew-x-[18deg] bg-crimson" />
        Newest first
      </h2>
      {arrived.length === 0 ? (
        <p className={cx('mt-3 text-lg', soft)}>Names appear here after the first scan.</p>
      ) : (
        <ul className="mt-2 max-h-[46dvh] overflow-y-auto lg:max-h-none lg:min-h-0 lg:flex-1 lg:basis-0">
          {arrived.map((entry) => (
            <li
              key={entry.student}
              className={cx(
                'flex animate-pop items-center gap-4 border-b py-2.5 text-xl font-bold',
                isDark ? 'border-white/12' : 'border-line',
              )}
            >
              <span className="min-w-0 flex-1 truncate">{entry.name}</span>
              {entry.status === 'late' && (
                <span className="rounded-lg bg-[#fff1d6] px-2.5 py-1 text-sm text-[#8a5300]">Late</span>
              )}
              <span className={cx('shrink-0 text-base font-semibold tabular-nums', soft)}>{formatTime(entry.markedAt!)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function ClosedSummary({ session, isDark }: { session: AttendanceSessionDetailDto; isDark: boolean }) {
  const { counts } = session;
  const facts: [string, number][] = [
    ['Present', counts.present],
    ['Late', counts.late],
    ['Absent', counts.absent],
    ['Excused', counts.excused],
  ];
  return (
    <div className="grid flex-1 place-items-center px-4 py-10 text-center">
      <div>
        <h2 className="text-4xl font-extrabold">Attendance is closed</h2>
        <dl className="mt-10 flex flex-wrap justify-center gap-x-14 gap-y-6">
          {facts.map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="text-lg font-semibold">{label}</dt>
              <dd className="text-7xl font-extrabold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-12 flex justify-center">
          <MainLink to={sessionPath(session.id)} isOnNavy={isDark}>
            Check the list
          </MainLink>
        </div>
      </div>
    </div>
  );
}

/** The screen for the classroom projector. It works the same after a reload, because the class lives on the server. */
export function ProjectorPage() {
  const { id = '' } = useParams();
  const { query, session, code, isConnected, liveError, close } = useLiveSession(id);
  const { isFull, toggle } = useFullscreen();
  const showToast = useToast();
  const [isDark, setIsDark] = useState(true);
  const [isClosing, setIsClosing] = useState(false);
  const isOpen = session?.status === 'open';

  // Keeps the laptop awake while the code is on the screen. The browser drops the lock when the tab is hidden.
  useEffect(() => {
    if (!isOpen || !('wakeLock' in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    let isDone = false;
    const request = () => {
      if (document.visibilityState !== 'visible') return;
      navigator.wakeLock.request('screen').then(
        (next) => {
          if (isDone) void next.release();
          else lock = next;
        },
        () => undefined,
      );
    };
    request();
    document.addEventListener('visibilitychange', request);
    return () => {
      isDone = true;
      document.removeEventListener('visibilitychange', request);
      void lock?.release();
    };
  }, [isOpen]);

  const shell = (children: ReactNode) => (
    <main
      className={cx(
        'app-shell flex min-h-dvh flex-col px-4 py-5 md:px-8 lg:h-dvh',
        isDark ? 'on-navy bg-navy-deep! text-white' : 'text-navy',
      )}
    >
      {children}
      <ProjectNotice className={cx('mt-2 text-xs', isDark ? 'text-white/75' : 'text-slate')} />
    </main>
  );

  if (query.isPending) return <FullPageLoading />;
  if (!session) {
    return (
      <main className="app-shell min-h-dvh pt-16">
        <ErrorState error={query.error} onRetry={() => void query.refetch()} />
        <div className="flex justify-center">
          <MainLink to="/app/attendance">Back to live attendance</MainLink>
        </div>
        <ProjectNotice />
      </main>
    );
  }

  return shell(
    <>
      <header className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="min-w-0 flex-1 basis-72">
          <h1 className="text-2xl leading-tight font-extrabold xl:text-3xl">{session.section.courseTitle}</h1>
          <p className={cx('mt-1 font-semibold tabular-nums', isDark ? 'text-white/75' : 'text-slate')}>
            {[session.section.name, session.section.cohort, whenText(session)].filter(Boolean).join(', ')}
            {session.isExtra && ', extra class'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {isOpen && (
            <p role="status" className="mr-2 flex items-center gap-2 text-sm font-bold">
              {isConnected ? <Wifi size={18} aria-hidden /> : <WifiOff size={18} aria-hidden />}
              {isConnected ? 'Live' : 'Connecting'}
            </p>
          )}
          <Link
            to={sessionPath(id)}
            className={cx(
              'flex h-11 items-center gap-2 rounded-control px-4 text-sm font-bold transition',
              isDark ? 'bg-white/10 hover:bg-white/20' : 'bg-white shadow-soft hover:bg-sky',
            )}
          >
            <UserPen size={18} aria-hidden /> Correct by hand
          </Link>
          <ToolButton
            label={isDark ? 'Use the light screen' : 'Use the dark screen'}
            icon={isDark ? Sun : Moon}
            onClick={() => setIsDark(!isDark)}
            isDark={isDark}
          />
          <ToolButton
            label={isFull ? 'Leave full screen' : 'Full screen'}
            icon={isFull ? Minimize : Maximize}
            onClick={toggle}
            isDark={isDark}
          />
          {isOpen && (
            <Button variant="danger" onClick={() => setIsClosing(true)}>
              Close attendance
            </Button>
          )}
        </div>
      </header>

      {!isOpen ? (
        <ClosedSummary session={session} isDark={isDark} />
      ) : liveError ? (
        <EmptyState title={liveError}>Reload the page to try again.</EmptyState>
      ) : (
        <div className="mt-6 grid min-h-0 flex-1 gap-8 lg:grid-cols-[auto_minmax(0,1fr)] lg:gap-14">
          <CodePanel code={code} isDark={isDark} />
          <LiveCount session={session} isDark={isDark} />
        </div>
      )}

      {isClosing && (
        <CloseDialog
          session={session}
          onConfirm={async () => {
            await close();
            showToast('Attendance is closed');
          }}
          onClose={() => setIsClosing(false)}
        />
      )}
    </>,
  );
}
