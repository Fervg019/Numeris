"use client";

import { useEffect } from "react";
import { setSmoothScroll } from "@/lib/smooth-scroll";

/**
 * Smooth scrolling for the home page, driven by Locomotive Scroll v5 (Lenis)
 * with lerp. It runs for every reader, so the page turns always feel the
 * same, even when the device asks for less motion.
 */
export function SmoothScroll() {
  useEffect(() => {
    let cancelled = false;
    let stop: (() => void) | null = null;

    (async () => {
      try {
        const [{ default: LocomotiveScroll }, { gsap }, { ScrollTrigger }] =
          await Promise.all([
            import("locomotive-scroll"),
            import("gsap"),
            import("gsap/ScrollTrigger"),
          ]);
        if (cancelled) return;
        gsap.registerPlugin(ScrollTrigger);

        const loco = new LocomotiveScroll({
          lenisOptions: {
            lerp: 0.085,
            wheelMultiplier: 0.95,
            touchMultiplier: 1.3,
            smoothWheel: true,
          },
        });

        /* Keep GSAP's scroll triggers in step with every Lenis frame. */
        const lenis = loco.lenisInstance;
        const onScroll = () => ScrollTrigger.update();
        lenis?.on("scroll", onScroll);

        document.documentElement.classList.add("lenis-on");
        try { loco.scrollTo(0, { immediate: true, force: true }); } catch {}
        setSmoothScroll(loco);

        const refresh = () => {
          loco.resize();
          ScrollTrigger.refresh();
        };
        window.addEventListener("load", refresh);
        document.fonts?.ready
          .then(() => {
            if (!cancelled) refresh();
          })
          .catch(() => {});
        requestAnimationFrame(refresh);

        stop = () => {
          window.removeEventListener("load", refresh);
          lenis?.off("scroll", onScroll);
          document.documentElement.classList.remove("lenis-on");
          setSmoothScroll(null);
          loco.destroy();
        };
        if (cancelled) stop();
      } catch {
        /* Smooth scroll is an extra: the page keeps native scrolling. */
      }
    })();

    return () => {
      cancelled = true;
      stop?.();
    };
  }, []);

  return null;
}
