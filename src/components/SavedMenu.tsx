"use client";

import { shareWithMembers } from "@/lib/members";

// Saved and Made by me (owner, Dec 15): every saved thing gets the same small ⋯. Top: Start, Calendar, Extend.
// Rows: Edit, Share (a link to that exact workout), Remove with Undo. Tapping the card itself just opens it.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createPortal } from "react-dom";
import { ActionMenu, MI, type MenuItem, type MenuTop } from "./ActionMenu";
import { CategoryIcon } from "./CategoryIcons";
import { LibRow } from "./LibraryCards";
import { curatedSub } from "./SavedRows";
import { scheduleLib } from "./RowMenus";
import { ScheduleSheet } from "./ScheduleSheet";
import { XIcon } from "./Icons";
import { collectionsOf, newCollection, setInCollection, snapshot, tintOf } from "@/lib/collections";
import { shortDate, todayKey } from "@/lib/dates";
import { defaultFit, libWorkout, toWorkout } from "@/lib/library";
import { deleteWorkout, keepReadyMade, keepWorkout } from "@/lib/mine";
import { partColor } from "@/lib/parts";
import { routineParts, startRoutine, toggleSaved, workoutFrom } from "@/lib/routines";
import { shareLink, shareUrl, workoutPayload } from "@/lib/share";
import { getData, uid, update } from "@/lib/store";
import type { Data, Routine, Workout } from "@/lib/types";
import { copyBlocks } from "@/lib/workouts";

/** What a menu tap tells the page: a one-line note, with Undo or a link when it has one. */
export type Note = { text: string; undo?: () => void; href?: string };

/** A note to show on the next page (Remove collection goes back to Made by me, with Undo there). */
let pending: Note | null = null;
export const passNote = (n: Note) => { pending = n; };
export const takeNote = () => { const n = pending; pending = null; return n; };

const moves = (r: { blocks: Routine["blocks"] }) => r.blocks.reduce((n, b) => n + b.exercises.length, 0);
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

/** A saved workout as a planned day: fresh sets, nothing checked. */
function planCopy(w: Workout, day: string): Workout {
  return { ...w, id: uid(), date: day, status: "planned", createdAt: Date.now(), elapsedMs: 0, startedAt: undefined, runningSince: undefined, finishedAt: undefined, note: "",
    blocks: copyBlocks(w.blocks).map((b) => ({ ...b, from: undefined, exercises: b.exercises.map((e) => ({ ...e, sets: e.sets.map((s) => ({ ...s, done: false })) })) })),
    extras: (w.extras ?? []).map((x) => ({ ...x, uid: uid(), done: false, skipped: undefined })) };
}

/** One saved thing. k is its saved key (l: ready-made, r: your workout, w: a day, p: a program). mine = it lives in
 *  Made by me, so Remove deletes it (with Undo); otherwise Remove only takes the bookmark off. */
export function SavedItem({ d, k, mine = false, onNote }: { d: Data; k: string; mine?: boolean; onNote: (n: Note) => void }) {
  const id = k.slice(2);
  const menu = <SavedMenu d={d} k={k} mine={mine} onNote={onNote} />;
  if (k.startsWith("l:")) {
    const w = libWorkout(id);
    return w ? <LibRow d={d} w={w} fit={defaultFit(d)} menu={menu} tag="Curated" /> : null;
  }
  if (k.startsWith("c:")) {
    // A whole Curated group, saved as a plan (owner, Dec 15): its workouts, from Giddit.
    const cs = curatedSub(k);
    if (!cs) return null;
    const href = `/workout/curated/${cs.c.key}?s=${cs.s.key}`;
    return (
      <div className="list-item">
        <Link href={href} className="li-art lg cat-look" aria-hidden tabIndex={-1} style={{ "--from": cs.c.from, "--to": cs.c.to, "--c": cs.c.color } as React.CSSProperties}>
          <span className="min-art"><CategoryIcon k={cs.c.icon} size={30} /></span>
        </Link>
        <Link href={href} className="li-txt"><b>{cs.s.name}</b><span className="num"><span className="mini-tag">Curated</span><span className="mini-tag plan">Plan</span>{cs.s.workouts.length} workouts</span></Link>
        {menu}
      </div>
    );
  }
  let name = "", sub = "", href = "", color = "#56657A";
  if (k.startsWith("r:")) {
    const r = d.routines[id];
    if (!r) return null;
    name = r.name; href = `/workout/new?routine=${r.id}`;
    sub = [routineParts(r), plural(moves(r), "exercise"), r.timesUsed ? `done ${r.timesUsed}×` : null].filter(Boolean).join(" · ");
    color = r.blocks[0] ? partColor(r.blocks[0].part) : color;
  } else if (k.startsWith("w:")) {
    const w = d.workouts[id];
    if (!w) return null;
    const done = w.status === "completed" || w.status === "incomplete";
    name = w.name; href = done ? `/day/${w.id}` : `/workout/${w.id}`;
    sub = `${shortDate(w.date)} · ${plural(moves(w), "exercise")}`;
    color = w.blocks[0] ? partColor(w.blocks[0].part) : color;
  } else {
    const p = d.programs.find((x) => x.id === id);
    if (!p) return null;
    name = p.name; href = "/programs"; sub = "Plan";
  }
  return (
    <div className="list-item">
      <Link href={href} className="li-art lg" aria-hidden tabIndex={-1} style={{ "--from": color, "--to": "#111418" } as React.CSSProperties}>
        <span className="min-art"><CategoryIcon k="build" size={28} /></span>
      </Link>
      <Link href={href} className="li-txt"><b>{name}</b><span className="num">{sub}</span></Link>
      {menu}
    </div>
  );
}

export function SavedMenu({ d, k, mine, onNote }: { d: Data; k: string; mine: boolean; onNote: (n: Note) => void }) {
  const router = useRouter();
  const [sched, setSched] = useState(false);
  const id = k.slice(2);
  const go = (href: string) => router.push(href);
  const unsave = (name: string): Note => { const back = snapshot(); toggleSaved(k); return { text: `${name} removed from Saved`, undo: back }; };
  const booked = (day: string): Note => ({ text: `On your calendar for ${day === todayKey() ? "today" : shortDate(day)} ✓`, href: "/" });

  let label = "", top: MenuTop[] = [], rows: MenuItem[] = [], book: (day: string) => void = () => {};
  if (k.startsWith("l:")) {
    const w = libWorkout(id);
    if (!w) return null;
    label = w.name;
    book = (day) => scheduleLib(w, day);
    top = [
      { icon: MI.play, label: "Start", close: true, onClick: () => { const nw = toWorkout(w, defaultFit(getData()), todayKey(), "in_progress"); update((x) => { x.workouts[nw.id] = nw; }); go(`/workout/${nw.id}`); } },
      { icon: MI.calendar, label: "Calendar", close: true, onClick: () => setSched(true) },
    ];
    rows = [
      { icon: MI.edit, label: "Edit", onClick: () => { const r = keepReadyMade(w.key); if (r) go(`/workout/new?routine=${r}&edit=1`); } },
      { icon: MI.share, label: "Share", onClick: () => shareLink(w.name, `${window.location.origin}/workout/browse/${w.key}`) },
      { icon: MI.remove, label: "Remove", onClick: () => onNote(unsave(w.name)) },
    ];
  } else if (k.startsWith("r:")) {
    const r = d.routines[id];
    if (!r) return null;
    label = r.name;
    book = (day) => update((x) => { const nw = workoutFrom(x.routines[id], day, "planned"); x.workouts[nw.id] = nw; });
    top = [
      { icon: MI.play, label: "Start", close: true, onClick: () => go(`/workout/${startRoutine(id)}`) },
      { icon: MI.calendar, label: "Calendar", close: true, onClick: () => setSched(true) },
      // Made by members (owner, Dec 15): only when you choose, with your first name, after an admin approves it.
      ...(mine ? [{ icon: MI.similar, label: "Members", onClick: async () => { const fn = getData().profile?.firstName ?? ""; const err = await shareWithMembers(workoutPayload(r, fn || undefined), r.name, fn); return err || "Sent for a quick check ✓ It shows on Workouts once approved."; } }] : []),
    ];
    rows = [
      { icon: MI.edit, label: "Edit", href: `/workout/new?routine=${id}&edit=1` },
      { icon: MI.share, label: "Share", onClick: () => shareLink(r.name, shareUrl(workoutPayload(r, getData().profile?.firstName || undefined))) },
      { icon: MI.remove, label: "Remove", onClick: () => {
        if (!mine) return onNote(unsave(r.name));
        const back = snapshot(); deleteWorkout(id); onNote({ text: `${r.name} removed`, undo: back });
      } },
    ];
  } else if (k.startsWith("w:")) {
    const w = d.workouts[id];
    if (!w) return null;
    const done = w.status === "completed" || w.status === "incomplete";
    label = w.name;
    book = (day) => update((x) => { const nw = planCopy(x.workouts[id], day); x.workouts[nw.id] = nw; });
    top = [
      { icon: MI.play, label: "Start", close: true, onClick: () => go(done ? `/workout/new?from=${id}` : `/workout/${id}`) },
      { icon: MI.calendar, label: "Calendar", close: true, onClick: () => setSched(true) },
    ];
    rows = [
      { icon: MI.edit, label: "Edit", onClick: () => {
        if (!done) return go(`/workout/${id}`);
        const r = keepWorkout({ name: w.name, kind: w.kind, blocks: w.blocks, extras: w.extras }); go(`/workout/new?routine=${r}&edit=1`);
      } },
      { icon: MI.share, label: "Share", onClick: () => shareLink(w.name, shareUrl(workoutPayload(w, getData().profile?.firstName || undefined))) },
      { icon: MI.remove, label: "Remove", onClick: () => onNote(unsave(w.name)) },
    ];
  } else if (k.startsWith("c:")) {
    const cs = curatedSub(k);
    if (!cs) return null;
    label = cs.s.name;
    const href = `/workout/curated/${cs.c.key}?s=${cs.s.key}`;
    top = [{ icon: MI.list, label: "Open", close: true, onClick: () => go(href) }];
    rows = [
      { icon: MI.share, label: "Share", onClick: () => shareLink(cs.s.name, `${window.location.origin}${href}`) },
      { icon: MI.remove, label: "Remove", onClick: () => onNote(unsave(cs.s.name)) },
    ];
  } else {
    const p = d.programs.find((x) => x.id === id);
    if (!p) return null;
    label = p.name;
    top = [{ icon: MI.play, label: "Open", close: true, onClick: () => go("/programs") }];
    rows = [{ icon: MI.remove, label: "Remove", onClick: () => onNote(unsave(p.name)) }];
  }
  return (
    <>
      <ActionMenu label={label} top={top} groups={[rows]} />
      {sched && <ScheduleSheet name={label} onClose={() => setSched(false)} onPick={(day, more) => { [day, ...more].forEach((x) => book(x)); setSched(false); onNote(more.length ? { text: `On your calendar: ${more.length + 1} days ✓`, href: "/" } : booked(day)); }} />}
    </>
  );
}

export function NoteBar({ note, onClose }: { note: Note; onClose: () => void }) {
  return (
    <div className="undo-bar" role="status">
      <span className="grow">{note.text}</span>
      {note.undo ? <button className="link" onClick={() => { note.undo!(); onClose(); }}>Undo</button>
        : note.href ? <Link className="link" href={note.href}>See it</Link> : null}
    </div>
  );
}

/** Saving a workout you built asks for its name (owner, Dec 15), and where it goes: on its own or in a collection. */
export function NameSheet({ d, suggest, onSave, onClose }: { d: Data; suggest: string; onSave: (name: string, collectionId?: string) => void; onClose: () => void }) {
  const [name, setName] = useState(suggest);
  const cols = collectionsOf(d);
  const [col, setCol] = useState<string>("");
  const [fresh, setFresh] = useState("");
  const save = () => {
    const cid = col === "new" ? (fresh.trim() ? newCollection(fresh) : undefined) : col || undefined;
    onSave(name.trim() || suggest || "My workout", cid);
  };
  return createPortal(
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Name your workout" onClick={(e) => e.stopPropagation()}>
        <div className="between">
          <h2 className="h2" style={{ margin: 0 }}>Name your workout</h2>
          <button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button>
        </div>
        <input className="input" autoFocus value={name} placeholder="e.g. Push day" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && save()} aria-label="Workout name" />
        <span className="label">Put it in</span>
        <div className="chips wrap">
          <button className={`chip ${col === "" ? "on" : ""}`} aria-pressed={col === ""} onClick={() => setCol("")}>On its own</button>
          {cols.map((c) => (
            <button key={c.id} className={`chip ${col === c.id ? "on" : ""}`} aria-pressed={col === c.id} onClick={() => setCol(c.id)}>
              <span className="col-dot" style={{ background: tintOf(c).from }} aria-hidden /> {c.name}
            </button>
          ))}
          <button className={`chip ${col === "new" ? "on" : ""}`} aria-pressed={col === "new"} onClick={() => setCol("new")}>+ New collection</button>
        </div>
        {col === "new" && <input className="input" value={fresh} placeholder="Collection name, e.g. Summer cut" onChange={(e) => setFresh(e.target.value)} aria-label="Collection name" />}
        <button className="btn primary block" onClick={save}>Save</button>
      </div>
    </div>,
    document.body,
  );
}

/** Keep a built workout under a name, in a collection if picked. Returns its id. */
export function keepNamed(src: Parameters<typeof keepWorkout>[0], name: string, collectionId?: string): string {
  const id = keepWorkout({ ...src, name });
  if (collectionId) setInCollection(collectionId, id, true);
  return id;
}
