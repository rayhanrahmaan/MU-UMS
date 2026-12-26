import { NavLink } from 'react-router';
import { useCurrentUser } from '@/features/auth/AuthProvider';
import { cx } from '@/lib/cx';
import { mainPages } from './navigation';

/** The main pages of the role, in reach of the thumb. Only on phones and tablets. */
export function BottomBar() {
  const pages = mainPages(useCurrentUser().role);
  // One page needs no bar.
  if (pages.length < 2) return null;
  return (
    <nav
      aria-label="Main pages"
      className="fixed inset-x-0 bottom-0 z-20 bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-14px_rgb(20_27_77/0.35)] lg:hidden"
    >
      <ul className="mx-auto flex h-16 max-w-xl">
        {pages.map(({ to, shortLabel, icon: Icon, isExact }) => (
          <li key={to} className="flex-1">
            <NavLink
              to={to}
              end={isExact}
              className={({ isActive }) =>
                cx(
                  'relative flex h-full flex-col items-center justify-center gap-1 text-xs transition focus-visible:-outline-offset-3',
                  isActive ? 'font-bold text-navy' : 'font-semibold text-slate',
                )
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && <span aria-hidden className="absolute top-0 h-1 w-9 -skew-x-[18deg] bg-crimson" />}
                  <Icon size={21} className={cx(isActive && 'text-crimson')} aria-hidden />
                  {shortLabel}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
