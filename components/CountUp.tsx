"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Counts from 0 to the value when it scrolls into view.
 * Animates once per visit for a given id, then shows the final value at once.
 */
export function CountUp({
  value,
  id,
  duration = 800,
}: {
  value: number;
  id?: string;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (id) {
      try {
        if (window.sessionStorage.getItem(`numeris.count.${id}`) !== null) {
          return; /* the final value is already shown */
        }
      } catch {
        /* private mode: count again */
      }
    }

    let frame = 0;
    let started = false;
    const run = () => {
      if (started) return;
      started = true;
      if (id) {
        try {
          window.sessionStorage.setItem(`numeris.count.${id}`, "1");
        } catch {
          /* private mode: count again next time */
        }
      }
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        setShown(Math.round(value * eased));
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        run();
        observer.disconnect();
      },
      { threshold: 0.4 }
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value, duration, id]);

  return <span ref={ref}>{shown.toLocaleString("en-GB")}</span>;
}
