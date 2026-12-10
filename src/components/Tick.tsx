"use client";

// Numbers that roll up to their new value like a scoreboard (owner, Dec 10). Off for reduced motion.
import { useEffect, useRef, useState } from "react";

export function Tick({ value, ms = 650, format = (n: number) => n.toLocaleString(), from }: { value: number; ms?: number; format?: (n: number) => string; from?: number }) {
  const [shown, setShown] = useState(from ?? value);
  const last = useRef(from ?? value);
  useEffect(() => {
    const start = last.current, end = value;
    last.current = value;
    if (start === end || (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)) { setShown(end); return; }
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / ms);
      const e = 1 - (1 - k) ** 3;
      setShown(start + (end - start) * e);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return <span className="num">{format(Number.isInteger(value) ? Math.round(shown) : Math.round(shown * 10) / 10)}</span>;
}
