"use client";

// The gym bag (owner, Dec 11): "a small icon … a gym bag … that shows my queue on my screen. So I can click on that,
// expand my queue, and then delete it altogether." A round button with the count sits above the tab bar on every
// screen while anything is queued (Dec 12: merged with the Review & Go tray into one bar); it opens a sheet to take moves out one by one, or clear the lot.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { bagItems, clearBag, queueSummary, removeFromBag } from "@/lib/queue";
import type { Data } from "@/lib/types";
import { BagIcon, XIcon } from "./Icons";
import { ExerciseThumb } from "./ExerciseFigure";

export function GymBag({ d }: { d: Data }) {
  const [open, setOpen] = useState(false);
  const [sure, setSure] = useState(false);
  const path = usePathname();
  const items = bagItems(d);
  const s = queueSummary(d);
  // Close when you move to another screen, or once it's empty.
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => { if (!items.length) { setOpen(false); setSure(false); } }, [items.length]);
  useEffect(() => { if (!sure) return; const t = setTimeout(() => setSure(false), 3500); return () => clearTimeout(t); }, [sure]);
  const onBuilder = path.startsWith("/workout/new");
  // Mid-workout the bag would sit on your sets (clash sweep, Dec 12): it waits until you finish.
  const onLive = Object.values(d.workouts).some((w) => (w.status === "in_progress" || w.status === "paused") && path === `/workout/${w.id}`);
  // On the builder the bag is the list you're looking at, so the floating button would only cover it (Dec 12).
  if (!items.length || onBuilder || onLive) return null;

  return (
    <>
      {/* One bar (Dec 12): the bag and Review & Go together, sitting clear of the tab bar's Train button, so
          nothing stacks on top of anything else. Tap the bag side to see or clear moves. */}
      <div className="bag-bar" role="region" aria-label="Your workout so far">
        <button className="bag-bar-txt" onClick={() => { setSure(false); setOpen(true); }} aria-label={`Your workout bag: ${items.length} move${items.length === 1 ? "" : "s"}. Tap to see or clear`}>
          <span className="bag-bar-ic" aria-hidden><BagIcon size={20} /><span className="bag-count num">{items.length > 99 ? "99+" : items.length}</span></span>
          <span className="grow" style={{ minWidth: 0 }}>
            <b className="num">{items.length} move{items.length === 1 ? "" : "s"} ready</b>
            <span className="small muted num">~{s.minutes} min{s.balance ? ` · ${s.balance}` : ""}</span>
          </span>
        </button>
        <Link className="queue-go" href="/workout/new">Review &amp; Go →</Link>
      </div>
      {open && (
        <div className="sheet-back" onClick={() => setOpen(false)}>
          <div className="sheet bag-sheet" role="dialog" aria-modal="true" aria-label="Your workout bag" onClick={(e) => e.stopPropagation()}>
            <div className="row" style={{ alignItems: "center", gap: 10 }}>
              <span className="bag-ic" aria-hidden><BagIcon size={22} /></span>
              <div className="grow" style={{ minWidth: 0 }}>
                <b style={{ fontSize: 18 }}>Your workout bag</b>
                <div className="small muted num">{items.length} move{items.length === 1 ? "" : "s"} · ~{s.minutes} min{s.balance ? ` · ${s.balance}` : ""}</div>
              </div>
              <button className="icon-btn sm plain" aria-label="Close" onClick={() => setOpen(false)}><XIcon size={20} /></button>
            </div>
            <ul className="bag-list">
              {items.map((it) => (
                <li key={it.key} className="bag-row">
                  {!it.exerciseId.startsWith("move:") ? <ExerciseThumb id={it.exerciseId} size={40} equipment={it.equipment} /> : <span style={{ width: 40 }} />}
                  <div className="grow" style={{ minWidth: 0 }}>
                    <div className="bag-name">{it.name}</div>
                    <div className="small muted">{it.part}{it.equipment ? ` · ${it.equipment}` : ""}</div>
                  </div>
                  <button className="bag-x" aria-label={`Take ${it.name} out`} onClick={() => removeFromBag(it.key)}><XIcon size={18} /></button>
                </li>
              ))}
            </ul>
            <Link className="link small" href="/exercises" style={{ alignSelf: "flex-start" }}>+ Add another move</Link>
            <div className="row" style={{ gap: 10 }}>
              <button className={`btn bag-clear ${sure ? "sure" : ""}`} onClick={() => (sure ? clearBag() : setSure(true))}>
                {sure ? "Tap again to empty" : "Clear all"}
              </button>
              {onBuilder
                ? <button className="btn primary grow" onClick={() => setOpen(false)}>Done</button>
                : <Link className="btn primary grow" href="/workout/new">Review &amp; Go →</Link>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
