import { useLayoutEffect, useRef, useState } from 'react';

interface Block {
  left: number;
  width: number;
  top: number;
  height: number;
}

/** Finds the selected tab inside a list, so that one block can slide behind it. */
export function useSlidingBlock<T extends HTMLElement>(activeKey: string) {
  const listRef = useRef<T>(null);
  const [block, setBlock] = useState<Block | null>(null);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const measure = () => {
      const tab = list.querySelector<HTMLElement>('[aria-current="page"], [aria-pressed="true"]');
      setBlock(
        tab ? { left: tab.offsetLeft, width: tab.offsetWidth, top: tab.offsetTop, height: tab.offsetHeight } : null,
      );
    };
    measure();
    // Covers window resizing and the moment the web font replaces the fallback font.
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, [activeKey]);

  return { listRef, block };
}

/** The list needs `relative`, and each tab too, so that its text stays above the block. */
export function SlidingBlock({ block }: { block: Block | null }) {
  if (!block) return null;
  return (
    <span
      aria-hidden
      className="absolute inset-y-1 left-0 rounded-[10px] bg-crimson transition-[transform,width] duration-250"
      style={{ width: block.width, transform: `translateX(${block.left}px)` }}
    />
  );
}
