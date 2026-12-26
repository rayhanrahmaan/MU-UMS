import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, LogOut, X } from 'lucide-react';
import { Link, NavLink, useLocation } from 'react-router';
import type { SetupSummaryDto, UserDto } from '@ums/shared';
import { useSlidingBlock } from '@/components/ui/SlidingBlock';
import { useToast } from '@/components/ui/Toast';
import { university } from '@/config/university.js';
import { useAuth, useCurrentUser } from '@/features/auth/AuthProvider';
import { useSectionResults } from '@/features/results/queries';
import { api, messageOf } from '@/lib/api';
import { cx } from '@/lib/cx';
import { navigation, type NavItem } from './navigation';

interface Tip {
  label: string;
  top: number;
}

/** Work that waits on a page, counted from real records. The text explains the number. */
function useMenuCounts(user: UserDto): Record<string, { count: number; text: string }> {
  const { data } = useQuery({
    queryKey: ['academics', 'summary'],
    queryFn: () => api<SetupSummaryDto>('/academics/summary'),
    enabled: user.role === 'admin',
  });
  const results = useSectionResults(user.role === 'admin');
  const counts: Record<string, { count: number; text: string }> = {};
  const departments = data?.departmentsWithoutIdCode ?? 0;
  if (departments > 0) {
    counts['/app/academics'] = { count: departments, text: `${departments} departments without a student ID code` };
  }
  const submitted = results.data?.filter((item) => item.status === 'submitted').length ?? 0;
  if (submitted > 0) {
    counts['/app/results'] = { count: submitted, text: `${submitted} results wait for approval` };
  }
  return counts;
}

const initialsOf = (name: string) =>
  name
    .split(/[\s-]+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

interface SidebarProps {
  /** The slide-in menu on phones and tablets. */
  isOpen: boolean;
  onClose: () => void;
  /** The icon menu on wide screens. */
  isCollapsed: boolean;
  onToggleCollapsed: () => void;
}

export function Sidebar({ isOpen, onClose, isCollapsed, onToggleCollapsed }: SidebarProps) {
  const user = useCurrentUser();
  const { logout } = useAuth();
  const showToast = useToast();
  const { pathname } = useLocation();
  const counts = useMenuCounts(user);
  const { listRef, block } = useSlidingBlock<HTMLDivElement>(pathname);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [tip, setTip] = useState<Tip | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    closeRef.current?.focus();
    const handleKey = (event: KeyboardEvent) => event.key === 'Escape' && onClose();
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  /** Shows the name of an icon. The link itself always has this name for screen readers. */
  const tipFor = (label: string) => {
    const show = (event: { currentTarget: HTMLElement }) => {
      const box = event.currentTarget.getBoundingClientRect();
      setTip({ label, top: box.top + box.height / 2 });
    };
    const hide = () => setTip(null);
    return isCollapsed ? { onMouseEnter: show, onMouseLeave: hide, onFocus: show, onBlur: hide, onClick: hide } : {};
  };
  const hiddenWhenCollapsed = isCollapsed && 'lg:sr-only';

  function renderItem({ to, label, icon: Icon, isExact }: NavItem) {
    const waiting = counts[to];
    return (
      <li key={to}>
        <NavLink
          to={to}
          end={isExact}
          {...tipFor(label)}
          className={({ isActive }) =>
            cx(
              'group/link relative flex h-12 items-center rounded-l-2xl pr-4 pl-4 transition focus-visible:-outline-offset-3',
              isCollapsed && 'lg:justify-center lg:px-0',
              isActive
                ? 'font-bold text-navy focus-visible:outline-royal!'
                : 'font-semibold text-white/75 hover:text-white',
            )
          }
        >
          {({ isActive }) => (
            <span
              className={cx(
                'flex min-w-0 flex-1 items-center gap-3.5 transition',
                isCollapsed && 'lg:flex-none lg:gap-0',
                !isActive && !isCollapsed && 'motion-safe:group-hover/link:translate-x-1',
              )}
            >
              <Icon size={20} className={cx('shrink-0 transition', isActive && 'text-crimson')} aria-hidden />
              <span className={cx('truncate', hiddenWhenCollapsed)}>{label}</span>
              {waiting && (
                <span
                  className={cx(
                    'ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-crimson px-1.5 text-[11px] font-bold text-white tabular-nums',
                    isCollapsed && 'lg:absolute lg:top-1.5 lg:right-3 lg:h-4.5 lg:min-w-4.5 lg:px-1 lg:text-[10px]',
                  )}
                >
                  <span aria-hidden>{waiting.count}</span>
                  <span className="sr-only">, {waiting.text}</span>
                </span>
              )}
            </span>
          )}
        </NavLink>
      </li>
    );
  }

  const code = user.student?.studentId ?? user.teacher?.employeeId ?? user.loginId;
  return (
    <>
      {isOpen && <div aria-hidden onClick={onClose} className="fixed inset-0 z-30 bg-navy/55 lg:hidden" />}
      <aside
        className={cx(
          'on-navy fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col bg-navy text-white transition-[translate,visibility,width]',
          'lg:visible lg:sticky lg:top-7 lg:h-[calc(100dvh-1.75rem)] lg:translate-x-0',
          isCollapsed && 'lg:w-[78px]',
          isOpen ? 'visible translate-x-0' : 'invisible -translate-x-full',
        )}
      >
        <div className={cx('flex items-center justify-between px-5 pt-6 pb-2', isCollapsed && 'lg:justify-center lg:px-0')}>
          <Link to="/app" className={cx('block overflow-hidden', isCollapsed && 'lg:w-[44px]')}>
            <img
              src={university.images.logoWhite}
              alt={university.name}
              width={1632}
              height={392}
              className="h-10 w-auto max-w-none"
            />
          </Link>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="-mr-2 grid size-11 place-items-center rounded-control hover:bg-white/10 lg:hidden"
          >
            <X size={20} aria-hidden />
          </button>
        </div>
        <button
          type="button"
          onClick={() => {
            setTip(null);
            onToggleCollapsed();
          }}
          aria-expanded={!isCollapsed}
          aria-label={isCollapsed ? 'Show the full menu' : 'Show only icons'}
          title={isCollapsed ? 'Show the full menu' : 'Show only icons'}
          className="absolute top-[72px] -right-3.5 z-10 hidden size-7 place-items-center rounded-full bg-white text-navy shadow-raised transition hover:bg-crimson hover:text-white focus-visible:outline-royal! lg:grid"
        >
          <ChevronLeft size={16} strokeWidth={2.5} className={cx('transition', isCollapsed && 'rotate-180')} aria-hidden />
        </button>

        <nav
          aria-label="Main"
          onScroll={() => setTip(null)}
          className={cx('mt-2 flex-1 overflow-y-auto [scrollbar-width:none]', isCollapsed ? 'pl-4 lg:pl-3' : 'pl-4')}
        >
          <div ref={listRef} className="relative pb-5">
            {block && (
              <span
                aria-hidden
                className="menu-tab"
                style={{ height: block.height, transform: `translateY(${block.top}px)` }}
              />
            )}
            {navigation[user.role].map((group) => (
              <div key={group.title}>
                <p
                  aria-hidden
                  className="flex h-11 items-end pb-2 pl-4 text-xs font-semibold text-white/60"
                >
                  <span className={cx(isCollapsed && 'lg:hidden')}>{group.title}</span>
                  {isCollapsed && <span className="mb-1.5 hidden h-px w-6 bg-white/25 lg:block" />}
                </p>
                <ul aria-label={group.title}>{group.items.map(renderItem)}</ul>
              </div>
            ))}
          </div>
        </nav>

        <div
          className={cx(
            'm-4 flex items-center gap-3 rounded-2xl bg-white/8 p-3',
            isCollapsed && 'lg:mx-3 lg:flex-col lg:gap-2 lg:px-0',
          )}
        >
          <span
            aria-hidden
            className="grid size-10 shrink-0 place-items-center rounded-control bg-white text-sm font-extrabold text-navy"
          >
            {initialsOf(user.name)}
          </span>
          <div className={cx('min-w-0 flex-1 leading-tight', hiddenWhenCollapsed)}>
            <p className="truncate text-sm font-bold">{user.name}</p>
            <p className="mt-1 truncate text-xs font-semibold text-white/75 tabular-nums">{code}</p>
          </div>
          <button
            type="button"
            onClick={() => logout().catch((error: unknown) => showToast(messageOf(error), 'error'))}
            aria-label="Sign out"
            title={isCollapsed ? undefined : 'Sign out'}
            onMouseEnter={tipFor('Sign out').onMouseEnter}
            onMouseLeave={() => setTip(null)}
            onFocus={tipFor('Sign out').onFocus}
            onBlur={() => setTip(null)}
            className="grid size-10 shrink-0 place-items-center rounded-control text-white/80 transition hover:bg-crimson hover:text-white"
          >
            <LogOut size={18} aria-hidden />
          </button>
        </div>
      </aside>
      {isCollapsed && tip && (
        <span
          aria-hidden
          style={{ top: tip.top }}
          className="pointer-events-none fixed left-[88px] z-50 hidden -translate-y-1/2 rounded-lg bg-navy-deep px-3 py-1.5 text-[13px] font-semibold text-white shadow-raised lg:block"
        >
          {tip.label}
        </span>
      )}
    </>
  );
}
