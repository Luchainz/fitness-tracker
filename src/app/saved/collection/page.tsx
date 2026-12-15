"use client";

// One of your collections (owner, Dec 15): a Curated-style hero, its workouts with the same ⋯ as Saved, and
// Rename / Share / Remove in one small ⋯. "+ Add workouts" ticks in any of yours.
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ActionMenu, MI } from "@/components/ActionMenu";
import { CategoryIcon } from "@/components/CategoryIcons";
import { XIcon } from "@/components/Icons";
import { BackButton, Screen } from "@/components/Chrome";
import { NoteBar, passNote, SavedItem, type Note } from "@/components/SavedMenu";
import { collection, collectionRoutines, editCollection, setInCollection, snapshot, tintOf, TINTS } from "@/lib/collections";
import { myRoutines } from "@/lib/mine";
import { collectionPayload, shareLink, shareUrl } from "@/lib/share";
import { getData, update } from "@/lib/store";
import type { Data } from "@/lib/types";

export default function CollectionPage() {
  return <Suspense><Screen>{(d) => <Body d={d} />}</Screen></Suspense>;
}

function Body({ d }: { d: Data }) {
  const router = useRouter();
  const id = useSearchParams().get("id") ?? "";
  const c = collection(d, id);
  const [note, setNote] = useState<Note | null>(null);
  const [adding, setAdding] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(c?.name ?? "");
  useEffect(() => { if (!note) return; const t = setTimeout(() => setNote(null), 6000); return () => clearTimeout(t); }, [note]);

  if (!c) {
    return (
      <div className="stack" style={{ paddingTop: 40 }}>
        <h1 className="title">This collection is gone</h1>
        <Link className="btn primary" href="/saved?tab=mine">Back to Made by me</Link>
      </div>
    );
  }
  const list = collectionRoutines(d, c);
  const t = tintOf(c);
  const share = () => {
    editCollection(c.id, (x) => { if (x.visibility === "private") x.visibility = "link"; });
    return shareLink(c.name, shareUrl(collectionPayload(c, getData().routines, getData().profile?.firstName || undefined)));
  };
  const remove = () => {
    const back = snapshot();
    update((x) => { x.collections = (x.collections ?? []).filter((y) => y.id !== c.id); });
    passNote({ text: `${c.name} removed. Its workouts stay here.`, undo: back });
    router.push("/saved?tab=mine");
  };

  return (
    <>
      <div className="head">
        <BackButton href="/saved?tab=mine" />

      </div>
      <section className="cur-card col-hero" style={{ "--from": t.from, "--to": t.to } as React.CSSProperties}>
        <span className="col-menu">
        <ActionMenu label={c.name}
            top={[
              { icon: MI.add, label: "Add", close: true, onClick: () => setAdding(true) },
              { icon: MI.share, label: "Share", onClick: share },
              { icon: MI.edit, label: "Rename", close: true, onClick: () => { setName(c.name); setRenaming(true); } },
            ]}
            groups={[[
              { icon: MI.swap, label: "Change colour", onClick: () => { editCollection(c.id, (x) => { x.tint = (x.tint + 1) % TINTS.length; }); } },
              { icon: MI.remove, label: "Remove collection", sub: "Your workouts stay in Made by me", onClick: remove },
            ]]} />
        </span>
        <span className="cur-ic" aria-hidden><CategoryIcon k="build" size={34} /></span>
        <b>{c.name}</b>
        <span className="small">{list.length} workout{list.length === 1 ? "" : "s"} · made by {c.author || "you"}</span>
      </section>
      {renaming && (
        <div className="card" style={{ gap: 8 }}>
          <input className="input" autoFocus value={name} onChange={(e) => setName(e.target.value)} aria-label="Collection name"
            onKeyDown={(e) => { if (e.key === "Enter") { editCollection(c.id, (x) => { x.name = name.trim() || x.name; }); setRenaming(false); } }} />
          <div className="row" style={{ gap: 8 }}>
            <button className="btn small grow" onClick={() => setRenaming(false)}>Cancel</button>
            <button className="btn small primary grow" onClick={() => { editCollection(c.id, (x) => { x.name = name.trim() || x.name; }); setRenaming(false); }}>Save name</button>
          </div>
        </div>
      )}
      <section className="stack-sm">
        {list.map((r) => <SavedItem key={r.id} d={d} k={`r:${r.id}`} mine onNote={setNote} />)}
        {!list.length && <span className="small muted">No workouts in it yet.</span>}
        <button className="btn block" onClick={() => setAdding(true)}>+ Add workouts</button>
      </section>
      {adding && <AddSheet d={d} id={c.id} onClose={() => setAdding(false)} />}
      {note && <NoteBar note={note} onClose={() => setNote(null)} />}
    </>
  );
}

function AddSheet({ d, id, onClose }: { d: Data; id: string; onClose: () => void }) {
  const c = collection(d, id)!;
  const all = myRoutines(d).sort((a, b) => b.createdAt - a.createdAt);
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Add workouts" onClick={(e) => e.stopPropagation()}>
        <div className="between"><h2 className="h2" style={{ margin: 0 }}>Add workouts</h2><button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button></div>
        {all.length ? all.map((r) => {
          const on = c.routineIds.includes(r.id);
          return (
            <label key={r.id} className="row" style={{ gap: 10, padding: "8px 0" }}>
              <input type="checkbox" checked={on} onChange={() => setInCollection(id, r.id, !on)} style={{ width: 20, height: 20, accentColor: "var(--accent)" }} />
              <span className="grow">{r.name}</span>
            </label>
          );
        }) : <span className="small muted">Build a workout and save it first. It shows up here.</span>}
        <button className="btn primary block" onClick={onClose}>Done</button>
      </div>
    </div>
  );
}
