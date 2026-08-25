import { useEffect, useRef, useState } from 'react';

export function useCountUp(
  target: number,
  options: { from?: number; duration?: number; enabled?: boolean } = {},
): number {
  const { from, duration = 900, enabled = true } = options;
  const [value, setValue] = useState(target);
  const prevTarget = useRef(target);

  useEffect(() => {
    if (!enabled || from === undefined) {
      setValue(target);
      prevTarget.current = target;
      return;
    }

    if (prevTarget.current === target && value === target) return;

    const startVal = from;
    const endVal = target;
    prevTarget.current = target;

    if (startVal === endVal) {
      setValue(endVal);
      return;
    }

    const startTime = Date.now();
    let frame = 0;

    const tick = () => {
      const progress = Math.min(1, (Date.now() - startTime) / duration);
      const eased = 1 - (1 - progress) ** 3;
      setValue(Math.round(startVal + (endVal - startVal) * eased));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    setValue(startVal);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, from, duration, enabled]);

  return value;
}
