"use client";

// Fold any block (owner, Dec 10): tap a block's header to close it to one line, tap again to open it; "Collapse all"
// / "Expand all" does every block on the screen. Done with the warm-up? Close it so it's out of the way, open it
// again to change something. What's closed is remembered for this visit (per screen / workout).
import { useEffect, useState } from "react";
import { ChevronDown } from "./Icons";

export type Folds = {
  isOpen: (k: string) => boolean;
  toggle: (k: string) => void;
  setAll: (keys: string[], open: boolean) => void;
};

export function useFolds(storeKey?: string, startClosed: string[] = []): Folds {
  const [closed, setClosed] = useState<string[]>(() => {
    if (storeKey) {
      try { const raw = sessionStorage.getItem(`giddit:fold:${storeKey}`); if (raw) return JSON.parse(raw) as string[]; } catch { /* storage blocked */ }
    }
    return startClosed;
  });
  useEffect(() => {
    if (!storeKey) return;
    try { sessionStorage.setItem(`giddit:fold:${storeKey}`, JSON.stringify(closed)); } catch { /* storage blocked */ }
  }, [closed, storeKey]);
  return {
    isOpen: (k) => !closed.includes(k),
    toggle: (k) => setClosed((c) => (c.includes(k) ? c.filter((x) => x !== k) : [...c, k])),
    setAll: (keys, open) => setClosed((c) => (open ? c.filter((x) => !keys.includes(x)) : [...new Set([...c, ...keys])])),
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
