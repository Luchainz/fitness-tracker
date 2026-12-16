"use client";

// A section that folds to one line with a summary (owner, Dec 12: "closable menus"; first on Nutrition, now also
// on You). Which ones are open is remembered on the phone, per page.
import { Em } from "@/components/LineIcons";
import { useEffect, useState, type ReactNode } from "react";
import { OpenClose } from "./Icons";

export function useSections(key: string, initial: Record<string, boolean> = {}) {
  const [open, setOpen] = useState<Record<string, boolean>>(initial);
  useEffect(() => { try { const s = localStorage.getItem(key); if (s) setOpen(JSON.parse(s)); } catch { /* private mode */ } }, [key]);
  const toggle = (k: string) => setOpen((o) => { const n = { ...o, [k]: !o[k] }; try { localStorage.setItem(key, JSON.stringify(n)); } catch { /* full */ } return n; });
  return { open, toggle };
}

export function Fold({ id, icon, title, summary, open, onToggle, right, children }: { id: string; icon: string; title: string; summary: ReactNode; open: boolean; onToggle: () => void; right?: ReactNode; children: ReactNode }) {
  return (
    <section className={`fold ${open ? "open" : ""}`} aria-labelledby={`fold-${id}`}>
      <div className="fold-head">
        <button className="fold-btn" onClick={onToggle} aria-expanded={open} id={`fold-${id}`}>
          <span className="fold-ic" aria-hidden><Em e={icon} /></span>
          <span className="grow"><b>{title}</b><span className="small muted">{summary}</span></span>
          <OpenClose open={open} />
        </button>
        {right}
      </div>
      {open && <div className="fold-body">{children}</div>}
    </section>
  );
}
