import type LocomotiveScroll from "locomotive-scroll";

/**
 * The home page's smooth-scroll controller (Locomotive Scroll v5, built on
 * Lenis). Pages that do not mount it get plain native scrolling.
 */
let current: LocomotiveScroll | null = null;

export function setSmoothScroll(instance: LocomotiveScroll | null) {
  current = instance;
}

export function getSmoothScroll(): LocomotiveScroll | null {
  return current;
}

/* Expo-out: fast start, gentle landing. Used by every programmatic scroll. */
const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

/**
 * Scroll the window to a pixel position. Uses the smooth-scroll controller
 * when it is running, and falls back to native scrolling.
 */
export function scrollPageTo(
  top: number,
  options: { smooth?: boolean; duration?: number } = {}
) {
  const loco = current;

  if (options.smooth === false) {
    window.scrollTo({ top, behavior: "auto" });
    return;
  }
  if (loco) {
    loco.scrollTo(top, {
      duration: options.duration ?? 1.05,
      easing: easeOutExpo,
      force: true,
    });
    return;
  }
  window.scrollTo({ top, behavior: "smooth" });
}

/** Jump straight to a position without animation, keeping Lenis in step. */
export function jumpPageTo(top: number) {
  const loco = current;
  if (loco) {
    loco.scrollTo(top, { immediate: true, force: true });
    return;
  }
  window.scrollTo({ top, behavior: "auto" });
}
