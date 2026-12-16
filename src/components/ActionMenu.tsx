"use client";

// The ⋯ menu (owner, Dec 10, from the music app): tap ⋯ on a row and a card opens beside it. Three big icon
// actions across the top (Add, Favourite / Save, Share), then groups of rows with an icon, a label and an optional
// grey line. Tap outside or press Escape to close. Opens above the button when there's no room below.
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { DotsIcon } from "./Icons";

export type MenuTop = { icon: ReactNode; label: string; onClick: () => unknown; on?: boolean; /** opens something else (a sheet, a page): close the menu */ close?: boolean };
export type MenuItem = { icon: ReactNode; label: string; sub?: string; href?: string; onClick?: () => unknown };

export function ActionMenu({ label, top, groups, lift = 6 }: { label: string; top: MenuTop[]; groups: MenuItem[][]; /** gap above the button when it opens upward */ lift?: number }) {
  const btn = useRef<HTMLButtonElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; right: number; up: boolean } | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  useLayoutEffect(() => {
    if (!open || !btn.current) return;
    const r = btn.current.getBoundingClientRect();
    const h = card.current?.offsetHeight ?? 420;
    // Mid-workout the live dock owns the bottom (owner, Dec 15: nothing overlaps), so menus stop above it.
    const vh = window.innerHeight;
    const up = r.bottom + h + 12 > vh && r.top - h - 12 > 0;
    const right = Math.max(10, window.innerWidth - r.right - 4);
    setPos({ top: up ? Math.max(10, r.top - h - lift) : Math.min(r.bottom + 6, vh - h - 10), right, up });
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);

  const run = async (f?: () => unknown, keep = false) => {
    if (!f) return;
    const out = await f();
    if (typeof out === "string") { setFlash(out); setTimeout(() => { setFlash(null); setOpen(false); }, 1300); return; }
    if (!keep) setOpen(false);
  };

  return (
    <>
      <button ref={btn} className="dots-btn" aria-label={`More for ${label}`} aria-haspopup="menu" aria-expanded={open}
        onClick={(e) => { e.preventDefault(); e.stopPropagation(); setFlash(null); setPos(null); setOpen(true); }}>
        <DotsIcon size={22} />
      </button>
      {/* In a portal: a card with an animation or transform can't trap it under the bottom bars. */}
      {open && createPortal(
        <div className="amenu-back" onClick={() => setOpen(false)}>
          <div ref={card} className="amenu" role="menu" aria-label={label} onClick={(e) => e.stopPropagation()}
            style={pos ? { top: pos.top, right: pos.right, transformOrigin: pos.up ? "bottom right" : "top right" } : { visibility: "hidden", top: 0, right: 10 }}>
            {flash ? <div className="amenu-flash">{flash}</div> : (
              <>
                {top.length > 0 && <div className="amenu-top">
                  {top.map((t) => (
                    <button key={t.label} role="menuitem" className={t.on ? "on" : ""} onClick={() => run(t.onClick, !t.close)}>
                      <span className="ic">{t.icon}</span>{t.label}
                    </button>
                  ))}
                </div>}
                {groups.filter((g) => g.length).map((g, i) => (
                  <div key={i} className="amenu-group">
                    {g.map((it) => {
                      const inner = <><span className="ic">{it.icon}</span><span className="tx">{it.label}{it.sub && <small>{it.sub}</small>}</span></>;
                      return it.href
                        ? <Link key={it.label} role="menuitem" href={it.href} className="amenu-row" onClick={() => setOpen(false)}>{inner}</Link>
                        : <button key={it.label} role="menuitem" className="amenu-row" onClick={() => run(it.onClick)}>{inner}</button>;
                    })}
                  </div>
                ))}
              </>
            )}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

// Line icons for menus, same stroke as the rest of the app.
const s = { width: 26, height: 26, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
export const MI = {
  addEx: <svg {...s}><path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12" /></svg>,
  add: <svg {...s}><circle cx="12" cy="12" r="9" fill="currentColor" stroke="none" /><path d="M12 8v8M8 12h8" stroke="var(--amenu-bg, #1a1d1a)" strokeWidth="2.2" /></svg>,
  minus: <svg {...s}><circle cx="12" cy="12" r="9" /><path d="M8 12h8" /></svg>,
  added: <svg {...s}><circle cx="12" cy="12" r="9" fill="currentColor" stroke="none" /><path d="M8 12.5l2.7 2.7L16 9.5" stroke="var(--amenu-bg, #1a1d1a)" strokeWidth="2.2" /></svg>,
  star: (on: boolean) => <svg {...s}><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8-4.3-4.1 5.9-.8z" fill={on ? "currentColor" : "none"} /></svg>,
  bookmark: (on: boolean) => <svg {...s}><path d="M6 3.5h12v17l-6-4.2-6 4.2z" fill={on ? "currentColor" : "none"} /></svg>,
  share: <svg {...s}><path d="M12 3.5v11M8 7.5l4-4 4 4" /><path d="M7 11H5.5v9.5h13V11H17" fill="currentColor" stroke="none" opacity=".95" /></svg>,
  play: <svg {...s}><path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none" /></svg>,
  queue: <svg {...s}><path d="M4 7h11M4 12h11M4 17h7M18 14v6M15 17h6" /></svg>,
  next: <svg {...s}><path d="M8 7h12M8 12h12M8 17h12M3 5l3 2-3 2z" /></svg>,
  build: <svg {...s}><circle cx="9" cy="8" r="3" /><path d="M12 12v8M8 16h8" /><path d="M15 4h5M17.5 1.5v5" /></svg>,
  calendar: <svg {...s}><rect x="3.5" y="5" width="17" height="15" rx="2.5" /><path d="M3.5 10h17M8 3v4M16 3v4" /></svg>,
  info: <svg {...s}><circle cx="12" cy="12" r="9" /><path d="M12 11v6M12 7.5v.5" /></svg>,
  history: <svg {...s}><path d="M4 19h16M6 15l4-5 3 3 5-6" /></svg>,
  similar: <svg {...s}><path d="M7 7h10v10H7z" /><path d="M4 4h10M4 4v10" /></svg>,
  list: <svg {...s}><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M8 9h8M8 13h8M8 17h5" /></svg>,
  superset: <svg {...s}><path d="M9.5 14.5l5-5" /><path d="M10.5 7.5l1.6-1.6a3.5 3.5 0 015 5l-1.6 1.6M13.5 16.5l-1.6 1.6a3.5 3.5 0 01-5-5l1.6-1.6" /></svg>,
  edit: <svg {...s}><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></svg>,
  extend: <svg {...s}><path d="M17 3l3 3-3 3" /><path d="M4 11V9a3 3 0 013-3h13" /><path d="M7 21l-3-3 3-3" /><path d="M20 13v2a3 3 0 01-3 3H4" /></svg>,
  swap: <svg {...s}><path d="M4 9h14l-3-3M20 15H6l3 3" /></svg>,
  rounds: <svg {...s}><path d="M19 12a7 7 0 11-2.05-4.95M19 4v4h-4" /></svg>,
  up: <svg {...s}><path d="M12 19V5M6 11l6-6 6 6" /></svg>,
  down: <svg {...s}><path d="M12 5v14M6 13l6 6 6-6" /></svg>,
  camera: <svg {...s}><path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>,
  remove: <svg {...s}><path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13" /></svg>,
  skip: <svg {...s}><path d="M5 6l7 6-7 6zM12 6l7 6-7 6z" /></svg>,
  less: <svg {...s}><path d="M7 14V4M7 14l3.5 6.5c1.2 0 2-1 1.7-2.2L11.5 15H17a2 2 0 002-2.3l-1-6A2 2 0 0016 5H7M4 4h3v10H4z" /></svg>,
};
