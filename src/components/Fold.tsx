"use client";

// Fold any block (owner, Dec 10): tap a block's header to close it to one line, tap again to open it; "Collapse all"
// / "Expand all" does every block on the screen. Done with the warm-up? Close it so it's out of the way, open it
// again to change something. Blocks start closed (Dec 11). What's opened is remembered for this visit (per screen / workout).
import { useEffect, useState } from "react";
import { ChevronDown } from "./Icons";

export type Folds = {
  isOpen: (k: string) => boolean;
  toggle: (k: string) => void;
  setAll: (keys: string[], open: boolean) => void;
};

export function useFolds(storeKey?: string, startClosed: string[] = [], opts: { startAllClosed?: boolean } = {}): Folds {
  // Start folded (owner, Dec 11): every block on every screen starts closed to one line, and we remember what's been
  // opened instead. "Expand all" at the top opens them. Pass startAllClosed: false for the old open-by-default.
  const flip = opts.startAllClosed ?? true;
  const slot = storeKey ? `giddit:${flip ? "unfold" : "fold"}:${storeKey}` : "";
  const [list, setList] = useState<string[]>(() => {
    if (slot) {
      try { const raw = sessionStorage.getItem(slot); if (raw) return JSON.parse(raw) as string[]; } catch { /* storage blocked */ }
    }
    return flip ? [] : startClosed;
  });
  useEffect(() => {
    if (!slot) return;
    try { sessionStorage.setItem(slot, JSON.stringify(list)); } catch { /* storage blocked */ }
  }, [list, slot]);
  // `list` holds the closed keys normally, the open keys when flipped.
  const inList = (k: string) => list.includes(k);
  return {
    isOpen: (k) => (flip ? inList(k) : !inList(k)),
    toggle: (k) => setList((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k])),
    setAll: (keys, open) => setList((c) => (open !== flip ? c.filter((x) => !keys.includes(x)) : [...new Set([...c, ...keys])])),
  };
}

/** "Collapse all" when anything is open, else "Expand all". */
export function FoldAll({ folds, keys }: { folds: Folds; keys: string[] }) {
  if (keys.length < 2) return null;
  const anyOpen = keys.some((k) => folds.isOpen(k));
  return (
    <button className="fold-all" onClick={() => folds.setAll(keys, !anyOpen)} aria-label={anyOpen ? "Collapse every block" : "Expand every block"}>
      <span className="fold-chev" style={{ transform: anyOpen ? "rotate(180deg)" : undefined }}><ChevronDown size={16} /></span>
      {anyOpen ? "Collapse all" : "Expand all"}
    </button>
  );
}

/** The chevron that turns when a block opens. */
export function FoldChevron({ open }: { open: boolean }) {
  return <span className="fold-chev" aria-hidden style={{ transform: open ? "rotate(180deg)" : undefined }}><ChevronDown size={20} /></span>;
}
