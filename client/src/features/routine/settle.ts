import { useLayoutEffect, type RefObject } from 'react';

/** The card that just moved, and where it was on the screen before that. */
export interface Settle {
  id: string;
  from: { left: number; top: number };
}

export const cardDomId = (id: string) => `class-${id}`;

export function currentPlace(id: string): Settle['from'] | null {
  return document.getElementById(cardDomId(id))?.getBoundingClientRect() ?? null;
}

/** Slides a card from its last position on the screen to its new place. */
export function useSettle(ref: RefObject<HTMLElement | null>, id: string, settle: Settle | null) {
  useLayoutEffect(() => {
    const element = ref.current;
    if (!element || settle?.id !== id) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const to = element.getBoundingClientRect();
    element.animate(
      [
        { transform: `translate(${settle.from.left - to.left}px, ${settle.from.top - to.top}px)`, zIndex: 40 },
        { transform: 'none', zIndex: 40 },
      ],
      { duration: 220, easing: 'ease-out' },
    );
  }, [ref, id, settle]);
}
