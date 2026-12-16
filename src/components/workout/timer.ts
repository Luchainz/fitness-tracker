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

/** When a timer ends (Dec 16, rest alerts): a gentle two-note chime, a buzz, and, if GIDDIT is in the background
 *  and notifications are allowed, a notification. All free web features: no app store build needed. */
export function buzz(title = "Rest's over", body = "Time for your next set") {
  try {
    navigator.vibrate?.([180, 90, 180]);
  } catch {}
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AC();
    // Two soft notes (E6 then A6), each fading out, instead of one sharp beep.
    [[1318.5, 0], [1760, 0.16]].forEach(([f, at]) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sine";
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + at);
      g.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + 0.7);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + at);
      o.stop(ctx.currentTime + at + 0.72);
    });
    setTimeout(() => ctx.close().catch(() => {}), 1200);
  } catch {}
  try {
    if (document.visibilityState === "hidden" && "Notification" in window && Notification.permission === "granted") {
      const opts = { body, icon: "/icon-192.png", badge: "/icon-192.png", tag: "giddit-rest", renotify: true } as NotificationOptions;
      if ("serviceWorker" in navigator) navigator.serviceWorker.ready.then((r) => r.showNotification(title, opts)).catch(() => {});
      else new Notification(title, opts);
    }
  } catch {}
}

/** Asked once, the first time you start a rest (a tap, so the browser allows it): may GIDDIT tell you when rest is
 *  over while you're in another app? Saying no is fine: the chime and buzz still work. */
export function askRestAlerts() {
  try {
    if (!("Notification" in window) || Notification.permission !== "default" || localStorage.getItem("giddit:rest-ask")) return;
    localStorage.setItem("giddit:rest-ask", "1");
    Notification.requestPermission().catch(() => {});
  } catch {}
}

/** The countdown in the browser tab while a rest runs ("01:15 · Rest"), so it shows when you switch tabs. */
export function useTabCountdown(t: Timer | null, now: number) {
  const ms = t && t.mode === "down" && t.running && !t.fired ? Math.max(0, t.ref - now) : null;
  const secs = ms === null ? null : Math.ceil(ms / 1000);
  useEffect(() => {
    if (secs === null) return;
    const before = document.title.includes(" · ") && /^\d\d:\d\d · /.test(document.title) ? document.title.replace(/^\d\d:\d\d · [^|]*\| /, "") : document.title;
    document.title = `${String(Math.floor(secs / 60)).padStart(2, "0")}:${String(secs % 60).padStart(2, "0")} · ${t!.label} | ${before}`;
    return () => { document.title = before; };
  }, [secs, t]);
}

// ---------- One timer that follows you (owner, Dec 12) ----------
// The rest timer is saved per workout, so it keeps counting when you switch exercises, minimize the workout or go to
// another tab, and the mini player shows the same countdown.
const tKey = (wid: string) => `giddit:timer:${wid}`;
export function loadTimer(wid: string): Timer | null {
  try { const s = localStorage.getItem(tKey(wid)); return s ? (JSON.parse(s) as Timer) : null; } catch { return null; }
}
export function saveTimer(wid: string, t: Timer | null) {
  try { if (t) localStorage.setItem(tKey(wid), JSON.stringify(t)); else localStorage.removeItem(tKey(wid)); } catch { /* private mode */ }
  window.dispatchEvent(new CustomEvent("giddit:timer", { detail: wid }));
}
export function useSharedTimer(wid: string): [Timer | null, (t: Timer | null) => void] {
  const [t, setT] = useState<Timer | null>(null);
  useEffect(() => {
    setT(loadTimer(wid));
    const on = (e: Event) => { if ((e as CustomEvent<string>).detail === wid) setT(loadTimer(wid)); };
    window.addEventListener("giddit:timer", on);
    return () => window.removeEventListener("giddit:timer", on);
  }, [wid]);
  return [t, (n: Timer | null) => { setT(n); saveTimer(wid, n); }];
}
