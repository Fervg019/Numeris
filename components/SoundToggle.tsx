"use client";

import { useEffect, useState } from "react";
import { isSoundOn, playSfx, setSoundOn } from "@/lib/sound";

export function SoundToggle() {
  const [on, setOn] = useState(true);

  useEffect(() => {
    setOn(isSoundOn());
    const sync = () => setOn(isSoundOn());
    window.addEventListener("numeris-sound", sync);
    return () => window.removeEventListener("numeris-sound", sync);
  }, []);

  const toggle = () => {
    const next = !on;
    if (!next) playSfx("soft");
    setSoundOn(next);
    setOn(next);
    if (next) playSfx("tick");
  };

  return (
    <button
      type="button"
      className={`sound-toggle${on ? " is-on" : ""}`}
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? "Turn sounds off" : "Turn sounds on"}
      title={on ? "Sounds on" : "Sounds off"}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M4 9.5h3.2L12 5.6v12.8l-4.8-3.9H4z" />
        {on ? (
          <>
            <path d="M15.5 9a4.2 4.2 0 0 1 0 6" />
            <path d="M18 6.5a7.7 7.7 0 0 1 0 11" />
          </>
        ) : (
          <path d="M16 9.5l4.5 5M20.5 9.5l-4.5 5" />
        )}
      </svg>
    </button>
  );
}
