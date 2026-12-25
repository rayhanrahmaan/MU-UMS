import { NavLink } from 'react-router';
import { cx } from '@/lib/cx';

export function TabLinks({ label, items }: { label: string; items: { to: string; label: string }[] }) {
  return (
    <nav aria-label={label} className="mb-6 overflow-x-auto pb-1">
      <ul className="flex w-max gap-1 rounded-[14px] border border-line bg-white p-1">
        {items.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              className={({ isActive }) =>
                cx(
                  'flex h-10 items-center rounded-[10px] px-4 text-sm font-bold whitespace-nowrap transition',
                  isActive ? 'bg-crimson text-white' : 'text-navy hover:bg-canvas',
                )
              }
            >
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
