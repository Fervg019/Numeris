"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Reveals [data-reveal] blocks once, as they scroll into view. A block stays
 * visible after its first reveal, so scrolling back does not replay it.
 * Nothing stays hidden when scripts are off.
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
      el.setAttribute("data-reveal-dir", "down");
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          el.classList.add("is-in");
          observer.unobserve(el);
        }
      },
      { threshold: 0, rootMargin: "-4% 0px -7% 0px" }
    );

    for (const el of nodes) observer.observe(el);
    return () => observer.disconnect();
  }, [pathname]);

  return null;
}
