"use client";

import { useSyncExternalStore } from "react";

export type ChapterProgress = { done: string[]; revealed: string[] };
export type Store = Record<string, ChapterProgress>;

const KEY = "numeris.olevel.v1";
export const UNLOCK_AT = 5;

/** Chapters with fewer questions than the gate open at their own total. */
export function unlockAt(total: number) {
  return Math.max(1, Math.min(UNLOCK_AT, total));
}

function parseStore(raw: string): Store {
  try {
    const value = JSON.parse(raw) as Store;
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}

const EMPTY: Store = {};
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedStore: Store = EMPTY;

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

function getSnapshot(): Store {
  let raw = "{}";
  try {
    raw = localStorage.getItem(KEY) ?? "{}";
  } catch {
    /* private mode: no persisted progress */
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cachedStore = parseStore(raw);
  }
  return cachedStore;
}

/** Live chapter progress, shared with every mounted component. */
export function useProgress(): Store {
  return useSyncExternalStore(subscribe, getSnapshot, () => EMPTY);
}

export function readStore(): Store {
  if (typeof window === "undefined") return EMPTY;
  return getSnapshot();
}

function write(store: Store) {
  try {
    localStorage.setItem(KEY, JSON.stringify(store));
  } catch {
    /* private mode: progress stays in memory for the session */
  }
  emit();
}

export function progressFor(store: Store, slug: string): ChapterProgress {
  const p = store[slug];
  return { done: p?.done ?? [], revealed: p?.revealed ?? [] };
}

export function toggleDone(slug: string, n: string, done: boolean): Store {
  const store = readStore();
  const current = progressFor(store, slug);
  const set = new Set(current.done);
  if (done) set.add(n);
  else set.delete(n);
  store[slug] = { ...current, done: [...set] };
  write(store);
  return store;
}

export function setRevealed(slug: string, n: string, on: boolean): Store {
  const store = readStore();
  const current = progressFor(store, slug);
  const set = new Set(current.revealed);
  if (on) set.add(n);
  else set.delete(n);
  store[slug] = { ...current, revealed: [...set] };
  write(store);
  return store;
}

/** Clear every marked-done question and revealed answer on this device. */
export function resetProgress() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing stored to clear */
  }
  cachedRaw = null;
  cachedStore = EMPTY;
  emit();
}
