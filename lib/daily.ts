"use client";

import { useSyncExternalStore } from "react";

/** Three different questions marked in a day is the small return-tomorrow goal. */
export const DAILY_GOAL = 3;
const KEY = "numeris.daily";

/* The count is the number of different question ids marked today. */
type DailyState = { date: string; ids: string[] };

const EMPTY: DailyState = { date: "", ids: [] };
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cached: DailyState = EMPTY;
/* True when the browser refuses storage (for example private mode). */
let memoryOnly = false;

function todayKey() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function parse(raw: string): DailyState {
  try {
    const value = JSON.parse(raw) as {
      date?: unknown;
      ids?: unknown;
      count?: unknown;
    };
    if (typeof value.date !== "string") return EMPTY;
    if (Array.isArray(value.ids)) {
      return {
        date: value.date,
        ids: value.ids.filter((id): id is string => typeof id === "string"),
      };
    }
    /* Older saves held a plain count. Keep today's number, without ids. */
    if (typeof value.count === "number") {
      const count = Math.min(50, Math.max(0, Math.floor(value.count)));
      return {
        date: value.date,
        ids: Array.from({ length: count }, (_, i) => `old-${i}`),
      };
    }
  } catch {
    /* a damaged value starts the day again */
  }
  return EMPTY;
}

function getSnapshot(): DailyState {
  if (memoryOnly) return cached;
  let raw = "";
  try {
    raw = window.localStorage.getItem(KEY) ?? "";
  } catch {
    memoryOnly = true;
    return cached;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = raw ? parse(raw) : EMPTY;
  }
  /* A new day starts from zero. The clock is only read on the client. */
  return cached.date === todayKey() ? cached : EMPTY;
}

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

function write(state: DailyState) {
  const raw = JSON.stringify(state);
  cachedRaw = raw;
  cached = state;
  try {
    window.localStorage.setItem(KEY, raw);
  } catch {
    /* private mode: the count lasts for this page view */
    memoryOnly = true;
  }
  emit();
}

/** Today's marked-question count. A new day starts from zero. */
export function useDaily(): { count: number; goal: number; met: boolean } {
  const state = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
  const count = state.ids.length;
  return { count, goal: DAILY_GOAL, met: count >= DAILY_GOAL };
}

/** Count a question once per day. Marking the same question again adds nothing. */
export function recordDailyMark(questionId: string) {
  const today = todayKey();
  const state = getSnapshot();
  const ids = state.date === today ? state.ids : [];
  if (ids.includes(questionId)) return;
  write({ date: today, ids: [...ids, questionId] });
}

/** Clear today's count (used by Reset progress). */
export function resetDaily() {
  memoryOnly = false;
  cachedRaw = null;
  cached = EMPTY;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* nothing stored to clear */
  }
  emit();
}
