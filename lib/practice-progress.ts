"use client";

import { useSyncExternalStore } from "react";

export type Outcome = "got" | "partly" | "missed";
export type Result = { outcome: Outcome; at: number };
type LastQuestion = { id: string; chapter: string };
export type PracticeStore = {
  results: Record<string, Result>;
  last: LastQuestion | null;
};

export const OUTCOME_LABEL: Record<Outcome, string> = {
  got: "Got it",
  partly: "Partly",
  missed: "Missed",
};

export const isMistake = (outcome: Outcome) => outcome === "partly" || outcome === "missed";

const KEY = "numeris.olevel.v2";
const LEGACY_KEY = "numeris.olevel.v1";

const EMPTY: PracticeStore = { results: {}, last: null };
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedStore: PracticeStore = EMPTY;

function parseStore(raw: string): PracticeStore {
  try {
    const value = JSON.parse(raw) as Partial<PracticeStore>;
    if (!value || typeof value !== "object") return EMPTY;
    const results: Record<string, Result> = {};
    if (value.results && typeof value.results === "object") {
      for (const [id, item] of Object.entries(value.results)) {
        const outcome = item?.outcome;
        if (outcome === "got" || outcome === "partly" || outcome === "missed") {
          results[id] = { outcome, at: Number(item?.at) || 0 };
        }
      }
    }
    let last: LastQuestion | null = null;
    if (
      value.last &&
      typeof value.last.id === "string" &&
      typeof value.last.chapter === "string"
    ) {
      last = { id: value.last.id, chapter: value.last.chapter };
    }
    return { results, last };
  } catch {
    return EMPTY;
  }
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

function getSnapshot(): PracticeStore {
  let raw: string | null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return cachedStore;
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedStore = raw ? parseStore(raw) : EMPTY;
  }
  return cachedStore;
}

function emit() {
  for (const listener of listeners) listener();
}

function write(store: PracticeStore) {
  const raw = JSON.stringify(store);
  try {
    localStorage.setItem(KEY, raw);
  } catch {
    /* private mode: progress stays in memory for this page view */
  }
  cachedRaw = raw;
  cachedStore = store;
  emit();
}

/** Live progress store for the practice page (v2, keyed by permanent id). */
export function usePracticeProgress(): PracticeStore {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
}

export function recordOutcome(id: string, outcome: Outcome) {
  const store = getSnapshot();
  write({
    ...store,
    results: { ...store.results, [id]: { outcome, at: Date.now() } },
  });
}

export function setLastQuestion(id: string, chapter: string) {
  const store = getSnapshot();
  if (store.last?.id === id && store.last?.chapter === chapter) return;
  write({ ...store, last: { id, chapter } });
}

/**
 * Copy old v1 "done" marks for one chapter into the v2 store as "got".
 * The v1 store stays untouched for the old pages until they are replaced.
 */
export function migrateLegacyChapter(
  chapterSlug: string,
  pairs: { n: string; id: string }[]
) {
  let legacyRaw: string | null = null;
  try {
    legacyRaw = localStorage.getItem(LEGACY_KEY);
  } catch {
    return;
  }
  if (!legacyRaw) return;
  let legacy: Record<string, { done?: unknown }>;
  try {
    legacy = JSON.parse(legacyRaw) as Record<string, { done?: unknown }>;
  } catch {
    return;
  }
  const done = legacy?.[chapterSlug]?.done;
  if (!Array.isArray(done) || done.length === 0) return;
  const store = getSnapshot();
  const results = { ...store.results };
  let changed = false;
  for (const pair of pairs) {
    if (done.includes(pair.n) && !results[pair.id]) {
      results[pair.id] = { outcome: "got", at: Date.now() };
      changed = true;
    }
  }
  if (changed) write({ ...store, results });
}

/** Clear every saved practice result and the saved place. */
export function resetPracticeProgress() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing stored to clear */
  }
  cachedRaw = null;
  cachedStore = EMPTY;
  emit();
}
