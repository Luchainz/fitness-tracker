"use client";

import { useEffect } from "react";

/** Turns on offline use (owner, Dec 12, round 24): registers the service worker in real builds only, so pages you've
 * opened load at the gym with no signal. Workouts are saved on the phone either way. */
export function OfflineReady() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
  }, []);
  return null;
}
