"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { playSfx } from "@/lib/sound";

type Mode = "light" | "dark";

type ViewTransitionDocument = Document & {
  startViewTransition?: (callback: () => void) => {
    ready: Promise<void>;
    finished: Promise<void>;
  };
};

const FALLBACK: Record<Mode, string> = { light: "#f4efe4", dark: "#0f1411" };

/* Each level has its own dark palette, so read the page colour from the theme. */
function setThemeColor(mode: Mode) {
  const bg = getComputedStyle(document.documentElement).getPropertyValue("--bg").trim();
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", bg || FALLBACK[mode]);
}

function subscribeMode(callback: () => void) {
  window.addEventListener("numeris-mode", callback);
  return () => window.removeEventListener("numeris-mode", callback);
}

function modeFromDocument(): Mode {
  return document.documentElement.dataset.mode === "dark" ? "dark" : "light";
}

function applyMode(mode: Mode) {
  const root = document.documentElement;
  if (mode === "dark") root.dataset.mode = "dark";
  else delete root.dataset.mode;
  try {
    window.localStorage.setItem("numeris.mode", mode);
  } catch {
    /* private mode: the choice lasts for this page only */
  }
  setThemeColor(mode);
  window.dispatchEvent(new Event("numeris-mode"));
}

export function ModeToggle() {
  const mode = useSyncExternalStore(subscribeMode, modeFromDocument, () => "light" as const);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setThemeColor(mode);
  }, [mode]);

  const toggle = () => {
    const next: Mode = mode === "dark" ? "light" : "dark";
    playSfx("tick");

    const apply = () => {
      applyMode(next);
    };

    const doc = document as ViewTransitionDocument;
    const start = doc.startViewTransition?.bind(doc);
    if (!start) {
      apply();
      return;
    }

    const rect = btnRef.current?.getBoundingClientRect();
    const x = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const y = rect ? rect.top + rect.height / 2 : 0;
    const radius = Math.ceil(Math.hypot(window.innerWidth, window.innerHeight));

    const transition = start(apply);
    transition.ready
      .then(() => {
        document.documentElement.animate(
          {
            clipPath: [
              `circle(0px at ${x}px ${y}px)`,
              `circle(${radius}px at ${x}px ${y}px)`,
            ],
          },
          {
            duration: 620,
            easing: "cubic-bezier(0.16, 1, 0.3, 1)",
            fill: "both",
            pseudoElement: "::view-transition-new(root)",
          } as KeyframeAnimationOptions
        );
      })
      .catch(() => {
        /* the theme still changed if the reveal was skipped */
      });
  };

  return (
    <button
      ref={btnRef}
      type="button"
      className="mode-toggle"
      onClick={toggle}
      aria-label="Dark mode"
      aria-pressed={mode === "dark"}
      title={mode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
    >
      <span className="mode-icon mode-icon-sun" aria-hidden="true">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
        >
          <circle cx="12" cy="12" r="4.2" />
          <path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2M5.4 5.4l1.5 1.5M17.1 17.1l1.5 1.5M18.6 5.4l-1.5 1.5M6.9 17.1l-1.5 1.5" />
        </svg>
      </span>
      <span className="mode-icon mode-icon-moon" aria-hidden="true">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M20.2 14.6A8.4 8.4 0 0 1 9.4 3.8a8.5 8.5 0 1 0 10.8 10.8Z" />
        </svg>
      </span>
    </button>
  );
}
