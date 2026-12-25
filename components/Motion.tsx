"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Reveals [data-reveal] blocks as they scroll into view, in both directions.
 * Blocks slide up when you reach them scrolling down, and slide down when you
 * scroll back up. Leaving the viewport re-arms a block so the reverse scroll
 * plays it again. Nothing stays hidden when scripts are off.
 */
export function Motion() {
  const pathname = usePathname();

  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (nodes.length === 0) return;

    const seen = new Map<Element | null, number>();
    for (const el of nodes) {
      const index = seen.get(el.parentElement) ?? 0;
      seen.set(el.parentElement, index + 1);
      el.style.setProperty("--rd", `${Math.min(index, 3) * 40}ms`);
      /* Arm the hide only from here, so a script failure leaves the blocks visible. */
      el.setAttribute("data-reveal-armed", "");
      if (el.classList.contains("is-in")) {
        el.setAttribute("data-reveal-dir", "down");
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const el = entry.target as HTMLElement;
          const rect = entry.boundingClientRect;
          if (entry.isIntersecting) {
            if (!el.classList.contains("is-in")) {
              /* Above the viewport means we arrived from below, scrolling up. */
              el.setAttribute("data-reveal-dir", rect.top < 0 ? "up" : "down");
              el.classList.add("is-in");
            }
          } else if (entry.intersectionRatio === 0 && el.classList.contains("is-in")) {
            /* Fully off screen: hide it again so the reverse scroll replays it. */
            el.classList.remove("is-in");
            el.setAttribute("data-reveal-dir", rect.top >= 0 ? "down" : "up");
          }
        }
      },
      { threshold: 0, rootMargin: "-4% 0px -7% 0px" }
    );

    for (const el of nodes) observer.observe(el);
    return () => observer.disconnect();
  }, [pathname]);

  return null;
}
