import { cx } from '@/lib/cx';
import { SlidingBlock, useSlidingBlock } from './SlidingBlock';

interface SegmentedControlProps<T extends string> {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}

/** The app tab style for a choice inside a page. `TabLinks` is the version for page links. */
export function SegmentedControl<T extends string>({ label, value, options, onChange }: SegmentedControlProps<T>) {
  const { listRef, block } = useSlidingBlock<HTMLDivElement>(value);
  return (
    <div className="max-w-full overflow-x-auto">
      <div
        ref={listRef}
        role="group"
        aria-label={label}
        className="relative flex w-max gap-1 rounded-[14px] border border-line bg-white p-1"
      >
        <SlidingBlock block={block} />
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={option.value === value}
            onClick={() => onChange(option.value)}
            className={cx(
              'relative h-9 rounded-[10px] px-4 text-sm font-bold whitespace-nowrap transition focus-visible:-outline-offset-2 motion-safe:active:scale-97',
              option.value === value ? 'text-white' : 'text-navy hover:bg-crimson/8',
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}
