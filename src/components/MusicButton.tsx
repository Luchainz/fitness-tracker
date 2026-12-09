"use client";

// Music (owner, Dec 9): one button next to Start / Finish that opens Spotify or Apple Music. GIDDIT is a web app,
// so it can't play or control your music itself; it opens your music app, the music keeps playing when you come
// back, and the phone's Control Center / lock screen controls it. Remembers which app you use.
import { useState } from "react";
import { update } from "@/lib/store";
import type { Data } from "@/lib/types";
import { XIcon } from "./Icons";

type App = "spotify" | "apple";
const APPS: Record<App, { name: string; open: string; web: string; color: string }> = {
  spotify: { name: "Spotify", open: "spotify:", web: "https://open.spotify.com", color: "#1db954" },
  apple: { name: "Apple Music", open: "music://", web: "https://music.apple.com", color: "#fa2d48" },
};

function launch(app: App) {
  const a = APPS[app];
  let left = false;
  const away = () => { if (document.hidden) left = true; };
  document.addEventListener("visibilitychange", away);
  window.location.href = a.open;
  // App not installed (or a computer): the page is still showing, so open the web player instead.
  setTimeout(() => {
    document.removeEventListener("visibilitychange", away);
    if (!left && !document.hidden) window.open(a.web, "_blank", "noopener");
  }, 1400);
}

export const MusicIcon = ({ size = 22 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M9 18V5l11-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="17" cy="16" r="3" />
  </svg>
);

export function MusicButton({ d, className = "music-btn" }: { d: Data; className?: string }) {
  const [open, setOpen] = useState(false);
  const mine = d.music;
  const order: App[] = mine === "apple" ? ["apple", "spotify"] : ["spotify", "apple"];
  const pick = (app: App) => {
    update((x) => { x.music = app; });
    setOpen(false);
    launch(app);
  };
  return (
    <>
      <button className={className} aria-label={mine ? `Music: open ${APPS[mine].name}` : "Music"} onClick={() => setOpen(true)}>
        <MusicIcon />
      </button>
      {open && (
        <div className="sheet-back" onClick={() => setOpen(false)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label="Music" onClick={(e) => e.stopPropagation()}>
            <div className="between">
              <h2 className="h2" style={{ margin: 0 }}>Play your music</h2>
              <button className="icon-btn sm" aria-label="Close" onClick={() => setOpen(false)}><XIcon size={18} /></button>
            </div>
            {order.map((k) => (
              <button key={k} className={`pick-row ${mine === k ? "on" : ""}`} onClick={() => pick(k)}>
                <span className="row" style={{ gap: 12 }}>
                  <span className="music-dot" style={{ background: APPS[k].color }}><MusicIcon size={16} /></span>
                  <b>Open {APPS[k].name}</b>
                </span>
                <span className="muted small">{mine === k ? "Your app" : ""}</span>
              </button>
            ))}
            <span className="small muted">Start a playlist, then come back to GIDDIT. Your music keeps playing; pause or skip from your lock screen or Control Center.</span>
          </div>
        </div>
      )}
    </>
  );
}
