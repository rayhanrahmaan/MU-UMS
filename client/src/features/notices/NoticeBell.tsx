import { useEffect, useId, useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import { Link, useLocation } from 'react-router';
import type { NoticeDto } from '@ums/shared';
import { EmptyState, ErrorState, LoadingRows } from '@/components/ui/States';
import { NoticeDialog } from './NoticeDialog';
import { NoticeItem } from './NoticeItem';
import { useInbox, useMarkRead, useNoticeFeed } from './queries';

/** The bell in the top bar, with the number of unread notices and the newest ones. */
export function NoticeBell() {
  useNoticeFeed();
  const inbox = useInbox();
  const markRead = useMarkRead();
  const [isOpen, setIsOpen] = useState(false);
  const [notice, setNotice] = useState<NoticeDto | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const { pathname } = useLocation();
  useEffect(() => setIsOpen(false), [pathname]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setIsOpen(false);
      buttonRef.current?.focus();
    };
    const handlePointer = (event: PointerEvent) => {
      if (!boxRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    document.addEventListener('keydown', handleKey);
    document.addEventListener('pointerdown', handlePointer);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.removeEventListener('pointerdown', handlePointer);
    };
  }, [isOpen]);

  const unread = inbox.data?.unread ?? 0;

  function renderList() {
    if (inbox.isPending) return <LoadingRows rows={3} />;
    if (inbox.isError) return <ErrorState error={inbox.error} onRetry={() => void inbox.refetch()} />;
    if (inbox.data.items.length === 0) return <EmptyState title="No notices yet" />;
    return (
      <ul>
        {inbox.data.items.map((item) => (
          <NoticeItem
            key={item.id}
            notice={item}
            onOpen={() => {
              setNotice(item);
              setIsOpen(false);
            }}
          />
        ))}
      </ul>
    );
  }

  return (
    <div ref={boxRef} className="sm:relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen((value) => !value)}
        aria-expanded={isOpen}
        aria-controls={panelId}
        aria-label={unread > 0 ? `Notices, ${unread} unread` : 'Notices'}
        title="Notices"
        className="relative grid size-11 place-items-center rounded-control text-slate transition hover:bg-sky hover:text-royal-dark"
      >
        <Bell size={20} aria-hidden />
        {unread > 0 && (
          <span
            aria-hidden
            className="absolute top-1 right-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-crimson px-1 text-[11px] font-bold text-white tabular-nums ring-2 ring-white"
          >
            {unread > 99 ? '99+' : unread}
          </span>
        )}
      </button>
      {isOpen && (
        <section
          id={panelId}
          aria-label="Newest notices"
          className="absolute inset-x-4 top-[68px] z-30 rounded-card bg-white p-3 shadow-raised ring-1 ring-line sm:inset-x-auto sm:top-[52px] sm:right-0 sm:w-[380px]"
        >
          <div className="flex min-h-9 items-center justify-between gap-3 px-3">
            <h2 className="font-extrabold text-navy">Notices</h2>
            {unread > 0 && (
              <button
                type="button"
                disabled={markRead.isPending}
                onClick={() => markRead.mutate(null)}
                className="link-line text-[13px] font-bold text-royal disabled:opacity-60"
              >
                Mark all as read
              </button>
            )}
          </div>
          <div className="mt-1 max-h-[min(60dvh,420px)] overflow-y-auto">{renderList()}</div>
          <p className="mt-1 border-t border-line px-3 pt-3 pb-1">
            <Link to="/app/notices" onClick={() => setIsOpen(false)} className="link-line text-[13px] font-bold text-royal">
              See all notices
            </Link>
          </p>
        </section>
      )}
      {notice && <NoticeDialog notice={notice} onClose={() => setNotice(null)} />}
    </div>
  );
}
