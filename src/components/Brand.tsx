"use client";

// GIDDIT Master UI (Dec 12, owner): the barbell app badge, the inline wordmark, the Light / Gym Dark toggle and the
// header that pairs them with the activity ring and the avatar (which opens the Profile & Account sheet).
import { giddOn } from "@/lib/helpWith";
import Link from "next/link";
import { update } from "@/lib/store";
import type { Data } from "@/lib/types";
import { Sparkle, openAssistant } from "./Assistant";
import { usePathname } from "next/navigation";

/**
 * The GIDDIT badge: the owner's own artwork (public/giddit-logo.png, Dec 12), the G and barbell over the GIDDIT
 * wordmark on an obsidian squircle with a lime glow. At header size the in-badge wordmark is too small to read, so
 * the header still pairs it with the inline wordmark.
 */
export function BarbellBadge({ size = 36 }: { size?: number; big?: boolean }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/giddit-logo.png" width={size} height={size} alt="" aria-hidden className="bb-badge" draggable={false} />;
}

/** Badge + inline wordmark (font-weight 900, letter-spacing −0.04em), top-left of Home. */
export function Logo() {
  return (
    <span role="img" aria-label="GIDDIT" className="brand">
      <BarbellBadge />
      <span className="brand-word" aria-hidden>GIDDI<span>T</span></span>
    </span>
  );
}

const Sun = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
    <circle cx="12" cy="12" r="4.2" /><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4" />
  </svg>
);
const Moon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" />
  </svg>
);

export const setMode = (mode: "light" | "dark") => update((x) => { x.mode = mode; });

/** Light / Gym Dark in one tap. */
export function ModeToggle({ d, wide = false }: { d: Data; wide?: boolean }) {
  const dark = (d.mode ?? "light") === "dark";
  if (wide) {
    return (
      <div className="seg mode-seg" role="radiogroup" aria-label="Appearance">
        <button role="radio" aria-checked={!dark} className={!dark ? "on" : ""} onClick={() => setMode("light")}><Sun /> Light</button>
        <button role="radio" aria-checked={dark} className={dark ? "on" : ""} onClick={() => setMode("dark")}><Moon /> Gym Dark</button>
      </div>
    );
  }
  return (
    <button className="hdr-btn" onClick={() => setMode(dark ? "light" : "dark")} aria-label={dark ? "Switch to light mode" : "Switch to gym dark mode"}>
      {dark ? <Sun /> : <Moon />}
    </button>
  );
}


/** Home header: badge + wordmark on the left; mode toggle, activity ring and avatar (→ Profile & Account sheet). */
/** One header on every main screen (owner, Dec 12): your avatar (opens You: progress, settings, more) on the left, the GIDDIT
 *  badge in the middle, then Saved and Git, Giddit, on the right. Light/Gym Dark lives in the profile
 *  menu; the week's ring is on Home and Progress. */
export function AppHeader({ d }: { d: Data }) {
  const path = usePathname();
  const initial = (d.profile?.firstName[0] ?? "?").toUpperCase();
  const saved = d.saved.length + d.favourites.length;
  return (
    <div className="app-hdr">
      <Link href="/you" className="avatar-wrap" aria-label="You: settings and more">
        <span className="avatar">{initial}</span>
      </Link>
      {/* No logo in the middle (owner, Dec 12): the logo is the app icon and splash. Left: you. Right: search, saved, Giddit. */}
      <span className="row" style={{ gap: 8 }}>
        <Link href="/search" className={`hdr-btn lg ${path === "/search" ? "on" : ""}`} aria-label="Search" aria-current={path === "/search" ? "page" : undefined}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
        </Link>
        <Link href="/saved" className={`hdr-btn lg ${path === "/saved" ? "on" : ""}`} aria-label={`Saved${saved ? `, ${saved} items` : ""}`} aria-current={path === "/saved" ? "page" : undefined}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill={path === "/saved" ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden><path d="M6 3h12v18l-6-4.5L6 21z" /></svg>
        </Link>
        {giddOn(d) && <button className="hdr-git" aria-label="Ask Giddit, your trainer" aria-haspopup="dialog" onClick={() => openAssistant()}><Sparkle size={17} /><b>Giddit</b></button>}
      </span>
    </div>
  );
}
