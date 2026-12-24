"use client";

import { useEffect } from "react";
import { playSfx, type Sfx } from "@/lib/sound";

const TAP_SELECTOR = [
  "a.btn",
  "button.btn",
  ".head-cta",
  ".nav a",
  ".foot-links a",
  ".wordmark",
  ".back",
  ".kicker-link",
  ".paper-link",
  ".level-link",
  ".pm-link",
  ".pm-tile",
  ".qitem",
  ".row",
  ".papers a",
  ".mistakes-item",
  ".key-head a",
  ".pm-textbtn",
].join(", ");

/** Soft sounds for deliberate actions. The mark buttons play their own cue. */
export function Sound() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const el = target?.closest<HTMLElement>("a, button, summary");
      if (!el) return;
      if (el instanceof HTMLButtonElement && el.disabled) return;
      if (el.classList.contains("pm-choice") || el.classList.contains("sound-toggle")) return;

      const explicit = el.getAttribute("data-sfx");
      if (explicit) {
        playSfx(explicit as Sfx);
        return;
      }
      if (el.tagName === "SUMMARY") {
        playSfx("paper");
        return;
      }
      if (el.matches(TAP_SELECTOR)) playSfx("tap");
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
