import { NavLink, useLocation } from 'react-router';
import { cx } from '@/lib/cx';
import { SlidingBlock, useSlidingBlock } from './SlidingBlock';

export function TabLinks({ label, items }: { label: string; items: { to: string; label: string }[] }) {
  const { listRef, block } = useSlidingBlock<HTMLUListElement>(useLocation().pathname);
  return (
    <nav aria-label={label} className="mb-6 overflow-x-auto pb-1">
      <ul ref={listRef} className="relative flex w-max gap-1 rounded-[14px] border border-line bg-white p-1">
        <SlidingBlock block={block} />
        {items.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              className={({ isActive }) =>
                cx(
                  'relative flex h-10 items-center rounded-[10px] px-4 text-sm font-bold whitespace-nowrap transition',
                  isActive ? 'text-white' : 'text-navy hover:bg-crimson/8',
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
