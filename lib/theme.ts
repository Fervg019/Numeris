"use client";

import { useSyncExternalStore } from "react";

export const LEVELS = [
  { id: "o", label: "O", full: "O Level Mathematics", code: "4024" },
  { id: "add", label: "ADD", full: "Additional Mathematics", code: "4037" },
  { id: "a", label: "A", full: "A Level Mathematics", code: "9709" },
  { id: "f", label: "F", full: "Further Mathematics", code: "9231" },
] as const;

export type Level = (typeof LEVELS)[number]["id"];

const KEY = "axiom.level";
const VALID = new Set<string>(LEVELS.map((l) => l.id));
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY) callback();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}

function getSnapshot(): Level {
  try {
    const saved = localStorage.getItem(KEY);
    return saved && VALID.has(saved) ? (saved as Level) : "o";
  } catch {
    return "o";
  }
}

/** The level switch in the header: persisted, applied to <html data-theme>. */
export function useLevel(): { level: Level; setLevel: (level: Level) => void } {
  const level = useSyncExternalStore(subscribe, getSnapshot, () => "o" as Level);
  const setLevel = (next: Level) => {
    try {
      localStorage.setItem(KEY, next);
    } catch {
      /* private mode: the theme lasts for this page view */
    }
    document.documentElement.dataset.theme = next;
    emit();
  };
  return { level, setLevel };
}
