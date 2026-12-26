import { Suspense, useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { CalendarDays, KeyRound, Menu } from 'lucide-react';
import { Link, Outlet, useLocation } from 'react-router';
import { Badge } from '@/components/ui/Badge';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { LoadingRows } from '@/components/ui/States';
import { useCurrentUser } from '@/features/auth/AuthProvider';
import { NoticeBell } from '@/features/notices/NoticeBell';
import { useActiveSemester } from '@/lib/semester';
import { BottomBar } from './BottomBar';
import { roleLabels } from './navigation';
import { ProjectNotice } from './ProjectNotice';
import { Sidebar } from './Sidebar';

const COLLAPSED_KEY = 'ums-menu-collapsed';

/** Remembers the choice on this device. It still works for one visit when storage is blocked. */
function useCollapsed() {
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSED_KEY) === 'yes';
    } catch {
      return false;
    }
  });
  const toggle = () => {
    const next = !isCollapsed;
    setIsCollapsed(next);
    try {
      localStorage.setItem(COLLAPSED_KEY, next ? 'yes' : 'no');
    } catch {
      // The browser blocks storage.
    }
  };
  return { isCollapsed, toggle };
}

function TopBar({ menuButton, onOpenMenu }: { menuButton: RefObject<HTMLButtonElement | null>; onOpenMenu: () => void }) {
  const user = useCurrentUser();
  const semester = useActiveSemester();
  const semesterText = semester.isPending ? 'Loading' : (semester.data?.name ?? 'No active semester');

  return (
    <div className="sticky top-0 z-20 bg-white shadow-[0_6px_20px_-14px_rgb(20_27_77/0.35)]">
      <div className="flex h-16 items-center gap-3 px-4 md:px-8">
        <button
          ref={menuButton}
          type="button"
          onClick={onOpenMenu}
          aria-label="Open menu"
          className="-ml-2 grid size-11 place-items-center rounded-control text-navy transition hover:bg-sky lg:hidden"
        >
          <Menu size={22} aria-hidden />
        </button>
        <p className="flex items-center gap-2.5 font-bold whitespace-nowrap text-navy">
          <CalendarDays size={18} className="hidden text-royal sm:block" aria-hidden />
          <span className="sr-only">Semester: </span>
          {semesterText}
        </p>
        <div className="ml-auto flex items-center gap-2">
          <span className="hidden sm:block">
            <Badge tone="info">{roleLabels[user.role]}</Badge>
          </span>
          <NoticeBell />
          <Link
            to="/change-password"
            aria-label="Change password"
            title="Change password"
            className="grid size-11 place-items-center rounded-control text-slate transition hover:bg-sky hover:text-royal-dark"
          >
            <KeyRound size={19} aria-hidden />
          </Link>
        </div>
      </div>
    </div>
  );
}

export function AppLayout() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { isCollapsed, toggle } = useCollapsed();
  const menuButton = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();
  useEffect(() => setIsMenuOpen(false), [pathname]);

  // The slide-in menu does not exist on wide screens.
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 64rem)');
    const close = () => setIsMenuOpen(false);
    wide.addEventListener('change', close);
    return () => wide.removeEventListener('change', close);
  }, []);

  const closeMenu = useCallback(() => {
    setIsMenuOpen(false);
    // The page is inert until the menu has closed.
    requestAnimationFrame(() => menuButton.current?.focus());
  }, []);

  return (
    <div className="app-shell min-h-dvh lg:flex">
      <Sidebar isOpen={isMenuOpen} onClose={closeMenu} isCollapsed={isCollapsed} onToggleCollapsed={toggle} />
      <div className="min-w-0 flex-1" inert={isMenuOpen}>
        <TopBar menuButton={menuButton} onOpenMenu={() => setIsMenuOpen(true)} />
        <main className="mx-auto max-w-[1320px] px-4 pt-6 pb-28 has-data-wide:max-w-[1640px] md:px-8 lg:pt-8 lg:pb-12">
          {/* A new page shows its loading state at once, so the menu answers without a delay. */}
          <ErrorBoundary key={pathname.split('/')[2] ?? ''}>
            <Suspense fallback={<LoadingRows />}>
              <Outlet />
            </Suspense>
          </ErrorBoundary>
          <ProjectNotice />
        </main>
        <BottomBar />
      </div>
    </div>
  );
}
