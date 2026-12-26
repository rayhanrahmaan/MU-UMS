import { NavLink, useLocation } from 'react-router';
import { cx } from '@/lib/cx';
import { SlidingBlock, useSlidingBlock } from './SlidingBlock';

export function TabLinks({ label, items }: { label: string; items: { to: string; label: string }[] }) {
  const { listRef, block } = useSlidingBlock<HTMLUListElement>(useLocation().pathname);
  return (
    <nav aria-label={label} className="-mx-2 mb-4 overflow-x-auto px-2 pb-4">
      <ul ref={listRef} className="relative flex w-max gap-1 rounded-[14px] bg-white p-1 shadow-soft">
        <SlidingBlock block={block} />
        {items.map((item) => (
          <li key={item.to}>
            <NavLink
              to={item.to}
              className={({ isActive }) =>
                cx(
                  'relative flex h-10 items-center rounded-[10px] px-4 text-sm font-bold whitespace-nowrap transition',
                  isActive ? 'text-white' : 'text-navy hover:bg-sky',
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
