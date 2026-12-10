"use client";

// Get ready (owner, Dec 10): before you train, three round buttons: 🎧 Headphones, ⌚ Watch, 🎵 Music. Apple doesn't
// let a website (or any app) switch Bluetooth on or open the Bluetooth settings, and Safari has no Bluetooth, so
// Headphones shows the two-step way to pick headphones or a speaker; Watch says watch sync comes with the iPhone app.
import { useState } from "react";
import { MusicButton } from "./MusicButton";
import type { Data } from "@/lib/types";

export function AudioSheet({ onClose }: { onClose: () => void }) {
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Connect headphones or a speaker" onClick={(e) => e.stopPropagation()}>
        <div className="between"><h2 className="h2">🎧 Headphones or speaker</h2><button className="icon-btn sm" aria-label="Close" onClick={onClose}>✕</button></div>
        <ol className="ready-steps">
          <li><b>Swipe down from the top-right corner</b> of your iPhone to open Control Center. Bluetooth is the blue icon top-left; tap it if it&apos;s off.</li>
          <li><b>Tap the AirPlay icon</b> (the triangle with rings) on the music tile, then pick your headphones or speaker.</li>
        </ol>
        <span className="small muted">On Android: swipe down twice and tap Bluetooth. Phones don&apos;t let apps switch Bluetooth for you, so it&apos;s two taps from here.</span>
        <button className="btn primary" onClick={onClose}>Done</button>
      </div>
    </div>
  );
}

export function WatchSheet({ onClose }: { onClose: () => void }) {
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Connect your watch" onClick={(e) => e.stopPropagation()}>
        <div className="between"><h2 className="h2">⌚ Apple Watch &amp; Apple Health</h2><button className="icon-btn sm" aria-label="Close" onClick={onClose}>✕</button></div>
        <p className="small" style={{ margin: 0, lineHeight: 1.5 }}>Steps, rings, heart rate and workouts you time on your watch will sync here automatically with the <b>GIDDIT iPhone app</b>. Apple only lets an iPhone app read Apple Health, not a website, so it can&apos;t connect from here yet.</p>
        <p className="small muted" style={{ margin: 0, lineHeight: 1.5 }}>For now: log today&apos;s steps from Home → Quick log → Steps, and GIDDIT counts your workout minutes for you. Timing on your watch? Start the same workout here and check off your sets as you go.</p>
        <button className="btn primary" onClick={onClose}>Got it</button>
      </div>
    </div>
  );
}

export function GetReady({ d, start }: { d: Data; start?: "watch" | "audio" | null }) {
  const [open, setOpen] = useState<null | "watch" | "audio">(start ?? null);
  return (
    <section className="ready" aria-label="Get ready">
      <span className="label">Get ready</span>
      <div className="ready-row">
        <button className="ready-item" onClick={() => setOpen("audio")}><span className="ready-ic" aria-hidden>🎧</span><span>Headphones</span></button>
        <button className="ready-item" onClick={() => setOpen("watch")}><span className="ready-ic" aria-hidden>⌚</span><span>Watch</span></button>
        <span className="ready-item"><MusicButton d={d} className="ready-ic music" /><span>Music</span></span>
      </div>
      {open === "audio" && <AudioSheet onClose={() => setOpen(null)} />}
      {open === "watch" && <WatchSheet onClose={() => setOpen(null)} />}
    </section>
  );
}

/** 🎧 next to 🎵 in a workout's bottom bar, for when headphones drop mid-workout. */
export function HeadphonesButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="music-btn" aria-label="Connect headphones or a speaker" onClick={() => setOpen(true)}><span aria-hidden style={{ fontSize: 22 }}>🎧</span></button>
      {open && <AudioSheet onClose={() => setOpen(false)} />}
    </>
  );
}
