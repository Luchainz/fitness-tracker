"use client";

import { useEffect, useState } from "react";

/** One timer at a time (3.10 Time): rest countdowns, and ⏱ count down / count up for anything. */
export type Timer = {
  mode: "down" | "up";
  label: string;
  next?: string; // shown when time's up: "Time's up · <next>"
  running: boolean;
  ref: number; // running: count down → end time, count up → start time (ms)
  stored: number; // paused: count down → ms left, count up → ms counted
  fired?: boolean;
};

export function countDown(seconds: number, label: string, next?: string): Timer {
  return { mode: "down", label, next, running: true, ref: Date.now() + seconds * 1000, stored: 0 };
}

export function countUp(label: string): Timer {
  return { mode: "up", label, running: true, ref: Date.now(), stored: 0 };
}

export function timerMs(t: Timer, now: number): number {
  if (t.mode === "down") return t.running ? Math.max(0, t.ref - now) : t.stored;
  return t.running ? t.stored + (now - t.ref) : t.stored;
}

export function toggleTimer(t: Timer, now: number): Timer {
  if (t.running) return { ...t, running: false, stored: timerMs(t, now) };
  return { ...t, running: true, ref: t.mode === "down" ? now + t.stored : now - 0, stored: t.mode === "down" ? 0 : t.stored };
}

export function nudge(t: Timer, seconds: number, now: number): Timer {
  const ms = seconds * 1000;
  if (t.running) return { ...t, ref: Math.max(now, t.ref + ms), fired: false };
  return { ...t, stored: Math.max(0, t.stored + ms), fired: false };
}

/** Re-renders every quarter second while `active`, and returns the current time. */
export function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, [active]);
  return now;
}

/** A short beep and a buzz when a timer ends. */
export function buzz() {
  try {
    navigator.vibrate?.([200, 100, 200]);
  } catch {}
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.25, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.6);
    o.onended = () => ctx.close();
  } catch {}
}
