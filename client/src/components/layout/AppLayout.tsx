import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, KeyRound, LogOut, Menu, X } from 'lucide-react';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import type { SemesterDto } from '@ums/shared';
import { useToast } from '@/components/ui/Toast';
import { university } from '@/config/university.js';
import { useAuth, useCurrentUser } from '@/features/auth/AuthProvider';
import { api, messageOf } from '@/lib/api';
import { cx } from '@/lib/cx';
import { MiniBands } from './Bands';
import { navigation, roleLabels } from './navigation';

const useActiveSemester = () =>
  useQuery({
    queryKey: ['semester', 'active'],
    queryFn: () => api<SemesterDto | null>('/academics/semesters/active'),
  });

function Sidebar({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const { role } = useCurrentUser();
  return (
    <>
      {isOpen && <div aria-hidden onClick={onClose} className="fixed inset-0 z-30 bg-navy/55 lg:hidden" />}
      <aside
        className={cx(
          'on-navy fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-navy text-white transition-[translate,visibility] lg:visible lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0',
          isOpen ? 'visible translate-x-0' : 'invisible -translate-x-full',
        )}
      >
        <div className="flex items-start justify-between px-5 pt-6">
          <Link to="/app" aria-label="Dashboard">
            <img src={university.images.logoWhite} alt={university.name} width={1632} height={392} className="h-11 w-auto" />
          </Link>
          <button type="button" onClick={onClose} aria-label="Close menu" className="-mr-2 p-2 lg:hidden">
            <X size={20} aria-hidden />
          </button>
        </div>
        <div className="mt-6 px-5">
          <MiniBands />
        </div>
        <nav aria-label="Main" className="mt-6 flex-1 overflow-y-auto px-3">
          <ul className="space-y-1">
            {navigation
              .filter((item) => item.roles.includes(role))
              .map(({ to, label, icon: Icon, isExact }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    end={isExact}
                    className={({ isActive }) =>
                      cx(
                        'flex h-11 items-center gap-3 rounded-control px-3.5 font-semibold transition',
                        isActive ? 'bg-crimson text-white' : 'text-white/85 hover:bg-white/10 hover:text-white',
                      )
                    }
                  >
                    <Icon size={19} aria-hidden /> {label}
                  </NavLink>
                </li>
              ))}
          </ul>
        </nav>
        <p className="px-5 py-5 text-xs text-white/70">{university.systemName}</p>
      </aside>
    </>
  );
}

function TopBar({ onOpenMenu }: { onOpenMenu: () => void }) {
  const user = useCurrentUser();
  const { logout } = useAuth();
  const showToast = useToast();
  const semester = useActiveSemester();
  const semesterText = semester.isPending ? 'Loading' : (semester.data?.name ?? 'No active semester');

  return (
    <div className="sticky top-0 z-20 border-b border-line bg-white">
      <div className="flex h-16 items-center gap-3 px-4 md:px-8">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open menu"
          className="grid size-11 place-items-center rounded-control text-navy hover:bg-canvas lg:hidden"
        >
          <Menu size={22} aria-hidden />
        </button>
        <p className="flex items-center gap-2 font-bold text-navy">
          <CalendarDays size={18} className="hidden text-royal sm:block" aria-hidden />
          <span className="sr-only">Semester: </span>
          {semesterText}
        </p>
        <div className="ml-auto flex items-center gap-1">
          <div className="mr-2 hidden text-right leading-tight sm:block">
            <p className="max-w-56 truncate font-bold text-navy">{user.name}</p>
            <p className="text-xs font-semibold">{roleLabels[user.role]}</p>
          </div>
          <Link
            to="/change-password"
            aria-label="Change password"
            title="Change password"
            className="grid size-11 place-items-center rounded-control text-slate transition hover:bg-canvas hover:text-navy"
          >
            <KeyRound size={19} aria-hidden />
          </Link>
          <button
            type="button"
            onClick={() => logout().catch((error: unknown) => showToast(messageOf(error), 'error'))}
            aria-label="Sign out"
            title="Sign out"
            className="grid size-11 place-items-center rounded-control text-slate transition hover:bg-canvas hover:text-navy"
          >
            <LogOut size={19} aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}

export function AppLayout() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setIsMenuOpen(false), [pathname]);

  return (
    <div className="lg:grid lg:grid-cols-[256px_minmax(0,1fr)]">
      <Sidebar isOpen={isMenuOpen} onClose={() => setIsMenuOpen(false)} />
      <div className="min-w-0">
        <TopBar onOpenMenu={() => setIsMenuOpen(true)} />
        <main className="mx-auto max-w-[1264px] px-4 py-7 md:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
