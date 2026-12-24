"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Reveals [data-reveal] blocks as they scroll into view.
 * Siblings share a small stagger. Nothing is hidden when scripts are off.
 */
export function Motion() {
  const pathname = usePathname();

  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (nodes.length === 0) return;

    const seen = new Map<Element | null, number>();
    const pending: HTMLElement[] = [];
    for (const el of nodes) {
      if (el.classList.contains("is-in")) continue;
      const index = seen.get(el.parentElement) ?? 0;
      seen.set(el.parentElement, index + 1);
      el.style.setProperty("--rd", `${Math.min(index, 3) * 40}ms`);
      /* Arm the hide only from here, so a script failure leaves the blocks visible. */
      el.setAttribute("data-reveal-armed", "");
      pending.push(el);
    }
    if (pending.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
    );

    for (const el of pending) observer.observe(el);
    return () => observer.disconnect();
  }, [pathname]);

  return null;
}
