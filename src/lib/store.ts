"use client";

import { useSyncExternalStore } from "react";
import type { Data } from "./types";

// Everything is kept in the browser's local storage for now (handoff, Dec 9). One key, one JSON object.
const KEY = "giddit:v1";

const EMPTY: Data = { version: 1, profile: null, workouts: {}, customExercises: [], favourites: [], picks: [], routines: {}, schedules: [], saved: [], journal: {}, goals: [], programs: [], learn: { read: [], saved: [], requests: [] }, ownGoals: [] };

let data: Data = EMPTY;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) data = { ...EMPTY, ...(JSON.parse(raw) as Data) };
  } catch {
    // Private window or blocked storage: start empty, the app still works for this visit.
  }
}

function save() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Storage full or blocked: keep working in memory.
  }
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key !== KEY) return;
    loaded = false;
    data = EMPTY;
    load();
    listeners.forEach((l) => l());
  });
}

export function getData(): Data {
  load();
  return data;
}

/** Change the saved data. The updater gets a deep copy it may change in place, or it returns a new object. */
export function update(fn: (d: Data) => Data | void) {
  load();
  const draft = structuredClone(data);
  data = fn(draft) ?? draft;
  save();
  listeners.forEach((l) => l());
}

/** Put in data that came from the account (sync). Listeners hear about it, but `fromCloud` tells the syncer not to send it back. */
export let fromCloud = false;
export function replaceFromCloud(d: Data) {
  data = { ...EMPTY, ...d };
  save();
  fromCloud = true;
  try {
    listeners.forEach((l) => l());
  } finally {
    fromCloud = false;
  }
}

/** Hear about every change (used by the account syncer). */
export function onChange(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/** Put back a backup file the person saved (Settings → Restore). Replaces what's on this phone, and the account copy
 * follows through the normal sync. */
export function restoreAll(d: Data) {
  data = { ...EMPTY, ...d };
  save();
  listeners.forEach((l) => l());
}

export function resetAll() {
  data = EMPTY;
  save();
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** The saved data, or null while the page is still being served (before the browser's copy is read). */
export function useData(): Data | null {
  return useSyncExternalStore(
    subscribe,
    () => getData(),
    () => null,
  );
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
}
