"use client";

// The gym bag (owner, Dec 11): "a small icon … a gym bag … that shows my queue on my screen. So I can click on that,
// expand my queue, and then delete it altogether." A round button with the count sits above the tab bar on every
// screen while anything is queued (Dec 12: merged with the Review & Go tray into one bar); it opens a sheet to take moves out one by one, or clear the lot.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { bagBlocks, bagItems, clearBag, queueSummary, removeFromBag } from "@/lib/queue";
import { autoCooldown, autoWarmup } from "@/lib/sections";
import { keepNamed, NameSheet } from "./SavedMenu";
import { WhenRow } from "./WhenRow";
import { copyToDays } from "@/lib/repeat";
import { uid, update } from "@/lib/store";
import { todayKey } from "@/lib/dates";
import { BookmarkIcon } from "./LibraryCards";
import type { Data, Extra } from "@/lib/types";
import { AddEx, BagIcon, PlayIcon, XIcon } from "./Icons";
import { howtoFor, videoUrl } from "@/lib/content/howto";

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
  const router = useRouter();
  const [kept, setKept] = useState<string | null>(null);
  useEffect(() => { setKept(null); }, [items.length]);
  const parts = () => [...new Set(bagBlocks(d).map((b) => b.part as string))];
  const nameOf = () => { const ps = parts(); return ps.length > 2 ? "My workout" : ps.join(" & ") || "My workout"; };
  const extrasOf = (): Extra[] => {
    const ps = parts();
    const own = d.draft?.extras ?? [];
    const w = own.find((x) => x.where === "warmup") ?? (d.draft?.noWarmup ? null : { uid: uid(), ...autoWarmup(ps), where: "warmup" as const, done: false });
    const c = own.find((x) => x.where === "after") ?? (d.draft?.noCooldown ? null : { uid: uid(), ...autoCooldown(ps), where: "after" as const, done: false });
    return [w, c].filter((x): x is Extra => !!x);
  };
  const [naming, setNaming] = useState(false);
  // The bag is only for what you're building now (owner, Dec 15): Save as workout names it, puts it in Saved ›
  // Made by me, and empties the bag.
  const keep = (name: string, col?: string) => { keepNamed({ name, kind: "", blocks: bagBlocks(d), extras: extrasOf() }, name, col); setNaming(false); clearBag(); router.push("/saved?tab=mine"); };
  const schedule = (day: string, more: string[] = []) => {
    const id = uid();
    update((dd) => {
      dd.workouts[id] = { id, name: d.draft?.name?.trim() || nameOf(), kind: d.draft?.kind ?? "", date: day, status: "planned", createdAt: Date.now(), elapsedMs: 0, blocks: bagBlocks(d), extras: extrasOf(), note: "" };
      copyToDays(dd, id, more);
      delete dd.draft; dd.picks = []; delete dd.pickPairs; delete dd.queueRounds;
    });
    router.push(more.length ? "/" : `/workout/${id}?repeat=1`); // the day it's on, with "Repeat it?" as the follow-up
  };
  const startNow = () => {
    const id = uid();
    const blocks = bagBlocks(d);
    update((dd) => {
      dd.workouts[id] = { id, name: d.draft?.name?.trim() || nameOf(), kind: d.draft?.kind ?? "", date: todayKey(), status: "in_progress", createdAt: Date.now(), elapsedMs: 0, startedAt: Date.now(), runningSince: Date.now(), blocks, extras: extrasOf(), note: "" };
      delete dd.draft; dd.picks = []; delete dd.pickPairs; delete dd.queueRounds;
    });
    router.push(`/workout/${id}`);
  };
  // Mid-workout the bag would sit on your sets (clash sweep, Dec 12): it waits until you finish.
  const onLive = Object.values(d.workouts).some((w) => (w.status === "in_progress" || w.status === "paused") && path === `/workout/${w.id}`);
  // On the builder the bag is the list you're looking at, so the floating button would only cover it (Dec 12).
  if (!items.length || onBuilder || onLive) return null;

  return (
    <>
      {/* One bar (Dec 12): the bag and Review & Go together, sitting clear of the tab bar's Train button, so
          nothing stacks on top of anything else. Tap the bag side to see or clear moves. */}
      <div className="bag-bar" role="region" aria-label="Your workout so far">
        <button className="bag-bar-txt" onClick={() => { setSure(false); setOpen(true); }} aria-label={`Your workout bag: ${items.length} exercise${items.length === 1 ? "" : "s"}. Tap to see or clear`}>
          <span className="bag-bar-ic" aria-hidden><BagIcon size={20} /><span className="bag-count num">{items.length > 99 ? "99+" : items.length}</span></span>
          <span className="grow" style={{ minWidth: 0 }}>
            <b className="num">{items.length} exercise{items.length === 1 ? "" : "s"} ready</b>
            <span className="small muted num">~{s.minutes} min{s.balance ? ` · ${s.balance}` : ""}</span>
          </span>
        </button>
        {/* One way to start (owner, Dec 15): the bar opens the bag, and Start lives in the bag. */}
        <button className="queue-go" onClick={() => { setSure(false); setOpen(true); }} aria-hidden tabIndex={-1}>Open ›</button>
      </div>
      {open && (
        <div className="sheet-back" onClick={() => setOpen(false)}>
          <div className="sheet bag-sheet" role="dialog" aria-modal="true" aria-label="Your workout bag" onClick={(e) => e.stopPropagation()}>
            <div className="row" style={{ alignItems: "center", gap: 10 }}>
              <span className="bag-ic" aria-hidden><BagIcon size={22} /></span>
              <div className="grow" style={{ minWidth: 0 }}>
                <b style={{ fontSize: 18 }}>Your workout bag</b>
                <div className="small muted num">{items.length} exercise{items.length === 1 ? "" : "s"} · ~{s.minutes} min{s.balance ? ` · ${s.balance}` : ""}</div>
              </div>
              {/* Start at the top (owner, Dec 15): the first thing you'd tap once the moves look right. */}
              <button className="icon-btn sm plain" aria-label="Close" onClick={() => setOpen(false)}><XIcon size={20} /></button>
            </div>
            {/* The same cards as the workout's "Watch the moves" list (owner, Dec 15): see the moves you've picked the
                way the workout will show them, each with How-to steps and YouTube, and × to take one out. */}
            <div className="watch-list bag-watch">
              {items.map((it, i) => {
                const library = !it.exerciseId.startsWith("move:");
                return (
                  <article key={it.key} className="watch-card">
                    <div className="watch-body">
                      <div className="between" style={{ alignItems: "flex-start", gap: 10 }}>
                        <span className="row" style={{ gap: 10, alignItems: "flex-start", minWidth: 0 }}>
                          <span className="watch-n">{i + 1}</span>
                          <span className="stack-sm" style={{ gap: 2, minWidth: 0 }}>
                            <b style={{ fontSize: 18, paddingTop: 2 }}>{it.name}</b>
                            <span className="small muted">{it.part}{it.equipment ? ` · ${it.equipment}` : ""}{(() => { const id = it.key.startsWith("p:") ? it.key.slice(2) : ""; const to = id && d.pickPairs?.[id]; const mate = to && items.find((x) => x.key === `p:${to}`); return mate ? ` · ⛓ superset with ${mate.name}` : ""; })()}</span>
                          </span>
                        </span>
                        <button className="bag-x" aria-label={`Take ${it.name} out`} onClick={() => removeFromBag(it.key)}><XIcon size={18} /></button>
                      </div>
                      <div className="watch-actions">
                        <Link className="btn" href={library ? `/exercises/${encodeURIComponent(it.exerciseId)}` : `/moves?name=${encodeURIComponent(it.name)}`}>How-to steps</Link>
                        <a className="btn primary" href={videoUrl(it.name, howtoFor(it.name))} target="_blank" rel="noopener noreferrer"><PlayIcon size={14} /> Watch on YouTube</a>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="between">
              <Link className="link small" href="/workout/categories" aria-label="Add another exercise"><AddEx /></Link>
              <button className={`link small bag-clear-link ${sure ? "sure" : ""}`} onClick={() => (sure ? clearBag() : setSure(true))}>{sure ? "Tap again to empty" : "Clear all"}</button>
            </div>
            {/* When? (owner, Dec 15): Now, Pick a day, or Later. "Repeat it?" comes after a day is picked. */}
            {!onBuilder && <WhenRow name={nameOf()} kept={!!kept} onNow={startNow} onDay={schedule} onLater={() => setNaming(true)} />}
            {naming && <NameSheet d={d} suggest={d.draft?.name?.trim() || nameOf()} onClose={() => setNaming(false)} onSave={keep} />}
            {kept && <Link className="small accent" href="/saved?tab=mine">Saved to Made by me. Open it to change it, start it or plan it ›</Link>}
          </div>
        </div>
      )}
    </>
  );
}
