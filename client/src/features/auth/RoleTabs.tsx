import type { KeyboardEvent } from 'react';
import { GraduationCap, Presentation, ShieldCheck, type LucideIcon } from 'lucide-react';
import { PORTALS, type Portal } from '@ums/shared';
import { cx } from '@/lib/cx';

const tabs: Record<Portal, { label: string; icon: LucideIcon }> = {
  student: { label: 'Student', icon: GraduationCap },
  teacher: { label: 'Teacher', icon: Presentation },
  admin: { label: 'Admin', icon: ShieldCheck },
};

export const LOGIN_PANEL_ID = 'login-panel';
export const tabId = (portal: Portal) => `login-tab-${portal}`;

/** Only the selected tab is in the tab order. Arrow keys, Home and End move between tabs. */
export function RoleTabs({ value, onChange }: { value: Portal; onChange: (portal: Portal) => void }) {
  const selected = PORTALS.indexOf(value);

  function handleKeyDown(event: KeyboardEvent) {
    const last = PORTALS.length - 1;
    const targets: Record<string, number> = {
      ArrowRight: selected === last ? 0 : selected + 1,
      ArrowLeft: selected === 0 ? last : selected - 1,
      Home: 0,
      End: last,
    };
    const target = PORTALS[targets[event.key] ?? -1];
    if (!target) return;
    event.preventDefault();
    onChange(target);
    document.getElementById(tabId(target))?.focus();
  }

  return (
    <div
      role="tablist"
      aria-label="Your role"
      onKeyDown={handleKeyDown}
      className="relative grid grid-cols-3 border-b border-soft"
    >
      {PORTALS.map((portal) => {
        const { label, icon: Icon } = tabs[portal];
        const isSelected = portal === value;
        return (
          <button
            key={portal}
            id={tabId(portal)}
            type="button"
            role="tab"
            aria-selected={isSelected}
            aria-controls={LOGIN_PANEL_ID}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onChange(portal)}
            className={cx(
              'flex flex-col items-center gap-1.5 pt-4 pb-4 text-sm transition focus-visible:-outline-offset-4 motion-safe:active:scale-97',
              isSelected ? 'font-bold text-navy' : 'font-semibold text-slate hover:bg-fill hover:text-navy',
            )}
          >
            <Icon size={24} aria-hidden className={cx('transition', isSelected && 'text-crimson')} />
            {label}
          </button>
        );
      })}
      <span
        aria-hidden
        className="absolute -bottom-px left-0 h-1 w-1/3 bg-crimson transition-transform duration-250"
        style={{ transform: `translateX(${selected * 100}%)` }}
      />
    </div>
  );
}
