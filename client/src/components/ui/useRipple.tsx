import { useState, type PointerEvent } from 'react';

interface Ripple {
  key: number;
  size: number;
  left: number;
  top: number;
}

/** A quick circle that grows from the point of a press. The button needs `relative overflow-hidden`. */
export function useRipple() {
  const [ripple, setRipple] = useState<Ripple | null>(null);

  function startRipple(event: PointerEvent<HTMLElement>) {
    const box = event.currentTarget.getBoundingClientRect();
    const radius = Math.hypot(box.width, box.height);
    setRipple({
      key: event.timeStamp,
      size: radius * 2,
      left: event.clientX - box.left - radius,
      top: event.clientY - box.top - radius,
    });
  }

  const element = ripple && (
    <span
      key={ripple.key}
      aria-hidden
      onAnimationEnd={() => setRipple(null)}
      className="pointer-events-none absolute animate-ripple rounded-full bg-current motion-reduce:hidden"
      style={{ width: ripple.size, height: ripple.size, left: ripple.left, top: ripple.top }}
    />
  );
  return { ripple: element, startRipple };
}
