"use client";

import { useState } from "react";
import { uid } from "@/lib/store";
import type { Extra } from "@/lib/types";
import { WARMUPS } from "@/lib/workouts";
import { CheckIcon, DotsIcon, RepeatTimes } from "../Icons";
import { FoldChevron } from "../Fold";

/** "10x · Each way" → amount "10x", note "Each way"; "5 min · rope" → "5 min", "rope". */
function split(details: string): { amt: string; note: string } {
  const [first, ...rest] = details.split(" · ");
  return /^\d/.test(first ?? "") ? { amt: first, note: rest.join(" · ") } : { amt: "", note: details };
}

const QUICK: Record<Extra["where"], { name: string; details: string }[]> = {
  warmup: WARMUPS,
  after: [
    { name: "Stretching", details: "5–10 min · legs, hips, chest, shoulders" },
    { name: "Easy walk", details: "5 min" },
    { name: "Foam roll", details: "5 min" },
    { name: "Protein shake", details: "" },
  ],
};

/** Warm-up and After the workout cards (3.10): add anything, check off, edit, move, remove. */
export function ExtrasCard({
  where, extras, canCheck, canEdit, onChange, skipped, onSkip, n, open = true, onToggle, canSkip = false, onSwapAll, onRemoveAll,
}: {
  where: Extra["where"];
  extras: Extra[];
  canCheck: boolean;
  canEdit: boolean;
  onChange: (fn: (all: Extra[]) => Extra[]) => void;
  skipped?: boolean; // warm-up only: "No warm-up today"
  onSkip?: (skip: boolean) => void;
  /** Section look (owner, Dec 10): the same numbered card as a ready-made workout's plan, folding. */
  n?: number;
  canSkip?: boolean;
  open?: boolean;
  onToggle?: () => void;
  /** The whole section (owner, Dec 12): swap it for another, or take it out. */
  onSwapAll?: () => void;
  onRemoveAll?: () => void;
}) {
  const mine = extras.filter((x) => x.where === where);
  const [text, setText] = useState("");
  const [menu, setMenu] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const title = where === "warmup" ? "Warm-up" : "Cool-down";
  const [secMenu, setSecMenu] = useState(false);

  const add = (name: string, details = "") => {
    if (!name.trim()) return;
    onChange((all) => [...all, { uid: uid(), name: name.trim(), details, where, done: false }]);
  };
  const set = (u: string, patch: Partial<Extra>) => onChange((all) => all.map((x) => (x.uid === u ? { ...x, ...patch } : x)));

  if (!canEdit && mine.length === 0) return null;
  if (skipped && mine.length === 0) {
    return (
      <section className="card between" style={{ padding: "12px 16px" }}>
        <span className="small muted">No warm-up today</span>
        {canEdit && <button className="link small" onClick={() => { onSkip?.(false); setAdding(true); }}>+ Add one · recommended</button>}
      </section>
    );
  }

  if (n !== undefined && mine.length === 0 && !adding) {
    if (!canEdit) return null;
    return <button className="sec-add add-warm" onClick={() => setAdding(true)}>+ {where === "warmup" ? "Warm-up" : "Cool-down"} <span className="small muted">· {where === "warmup" ? "recommended" : "optional"}</span></button>;
  }
  if (n !== undefined) {
    const done = mine.filter((x) => x.done).length;
    const skippedN = mine.filter((x) => x.skipped && !x.done).length;
    const allSkipped = skippedN > 0 && done + skippedN === mine.length;
    const skipAll = (on: boolean) => onChange((all) => all.map((x) => (x.where !== where || x.done ? x : on ? { ...x, skipped: true } : (({ skipped: _s, ...rest }) => rest)(x))));
    return (
      <section className={`sec-card live ${open ? "" : "closed"}`} aria-label={title}>
        <div className="sec-head">
          <button className="row sec-toggle" style={{ gap: 12, alignItems: "center" }} onClick={onToggle} aria-expanded={open}>
            <span className="sec-n">{n}</span>
            <span className="sec-titles"><h3>{title}</h3><small className="num">{allSkipped && !done ? "Skipped" : `${done} of ${mine.length} done${skippedN ? ` · ${skippedN} skipped` : ""}`}{open ? "" : " · tap to open"}</small></span>
            <FoldChevron open={open} />
          </button>
          {canEdit && mine.length > 0 && (onSwapAll || onRemoveAll) ? (
            <span style={{ position: "relative" }}>
              <button className="icon-btn sm plain" aria-label={`${title} options`} aria-expanded={secMenu} onClick={() => setSecMenu(!secMenu)}><DotsIcon size={18} /></button>
              {secMenu && (
                <span className="pop-menu" role="menu">
                  {onSwapAll && <button role="menuitem" onClick={() => { onSwapAll(); setSecMenu(false); }}>Swap the {title.toLowerCase()}</button>}
                  {onRemoveAll && <button role="menuitem" className="danger" onClick={() => { onRemoveAll(); setSecMenu(false); }}>Remove the {title.toLowerCase()}</button>}
                </span>
              )}
            </span>
          ) : <span className="repeat-badge one"><RepeatTimes n={1} size={34} /><span className="repeat-word">once</span></span>}
        </div>
        {open && (
          <>
            {mine.map((x) => {
              const { amt, note } = split(x.details);
              return (
                <div key={x.uid} className={`sec-line live-line ${x.done ? "is-done" : ""} ${x.skipped && !x.done ? "is-skipped" : ""}`}>
                  <span className="live-amt num">{amt}</span>
                  <span className="grow" style={{ minWidth: 0 }}>
                    <span className="mv" style={{ display: "block" }}>{x.name}</span>
                    {(note || (x.skipped && !x.done)) && <span className="nt" style={{ display: "block" }}>{[x.skipped && !x.done ? "Skipped" : "", note].filter(Boolean).join(" · ")}</span>}
                    {menu === x.uid && editing !== x.uid && (
                      <span className="menu" style={{ marginTop: 8 }}>
                        {canSkip && !x.done && <button className="btn tiny" onClick={() => { set(x.uid, { skipped: !x.skipped }); setMenu(null); }}>{x.skipped ? "Undo skip" : "Skip"}</button>}
                        <button className="btn tiny" onClick={() => setEditing(x.uid)}>Edit</button>
                        <button className="btn tiny" onClick={() => { set(x.uid, { where: where === "warmup" ? "after" : "warmup" }); setMenu(null); }}>{where === "warmup" ? "Move to after" : "Move to warm-up"}</button>
                        <button className="btn tiny" onClick={() => onChange((all) => all.filter((y) => y.uid !== x.uid))}>Remove</button>
                      </span>
                    )}
                    {editing === x.uid && (
                      <span className="panel" style={{ marginTop: 8 }}>
                        <input className="input sm" value={x.name} onChange={(e) => set(x.uid, { name: e.target.value })} aria-label="Name" />
                        <input className="input sm" value={x.details} placeholder="Details, e.g. 10x · each side" onChange={(e) => set(x.uid, { details: e.target.value })} aria-label="Details" />
                        <button className="btn tiny" onClick={() => { setEditing(null); setMenu(null); }}>Done</button>
                      </span>
                    )}
                  </span>
                  {canEdit && <button className="icon-btn sm plain" aria-label={`More for ${x.name}`} aria-expanded={menu === x.uid} onClick={() => setMenu(menu === x.uid ? null : x.uid)}><DotsIcon size={18} /></button>}
                  <button className={`check ${x.done ? "on" : ""}`} disabled={!canCheck} aria-pressed={x.done} aria-label={`${x.name} done`} onClick={() => set(x.uid, { done: !x.done, skipped: undefined })}>
                    {x.done && <CheckIcon size={18} />}
                  </button>
                </div>
              );
            })}
            {canSkip && done < mine.length && (allSkipped
              ? <button className="sec-skip" onClick={() => skipAll(false)}>Skipped · Undo</button>
              : <button className="sec-skip" onClick={() => skipAll(true)}>Skip {where === "warmup" ? "the warm-up" : "these"} <span className="muted">· kept in your history</span></button>)}
            {canEdit && (adding ? (
              <div className="sec-foot stack-sm">
                <div className="chips">
                  {QUICK[where].map((q) => <button key={q.name} className="chip" style={{ height: 32 }} onClick={() => add(q.name, q.details)}>+ {q.name}</button>)}
                  {onSkip && mine.length === 0 && <button className="chip" style={{ height: 32 }} onClick={() => onSkip(true)}>No warm-up today</button>}
                </div>
                <form className="row" onSubmit={(e) => { e.preventDefault(); add(text); setText(""); }}>
                  <input className="input sm grow" placeholder={where === "warmup" ? "Rowing 5 min" : "Sauna 15 min"} value={text} onChange={(e) => setText(e.target.value)} aria-label={`Add to ${title}`} />
                  <button className="btn small" type="submit" disabled={!text.trim()}>Add</button>
                </form>
                <button className="link small" style={{ alignSelf: "flex-start" }} onClick={() => setAdding(false)}>Done adding</button>
              </div>
            ) : (
              <button className="sec-add" onClick={() => setAdding(true)}>+ Add to {title.toLowerCase()}</button>
            ))}
          </>
        )}
      </section>
    );
  }

  return (
    <section className="card">
      <div className="between">
        <span className="card-title">{title}</span>
        <span className="small muted">{mine.filter((x) => x.done).length} of {mine.length} done</span>
      </div>
      {mine.map((x) => (
        <div key={x.uid} className="stack-sm">
          <div className="row">
            <button className={`check sm ${x.done ? "on" : ""}`} disabled={!canCheck} aria-pressed={x.done} aria-label={`${x.name} done`} onClick={() => set(x.uid, { done: !x.done })}>
              {x.done && <CheckIcon size={14} />}
            </button>
            <div className="grow">
              <div className={x.done ? "strike" : ""} style={{ fontWeight: 500 }}>{x.name}</div>
              {x.details && <div className="small muted">{x.details}</div>}
            </div>
            {canEdit && (
              <button className="icon-btn sm plain" aria-label={`More for ${x.name}`} aria-expanded={menu === x.uid} onClick={() => setMenu(menu === x.uid ? null : x.uid)}><DotsIcon size={18} /></button>
            )}
          </div>
          {menu === x.uid && editing !== x.uid && (
            <div className="menu">
              <button className="btn tiny" onClick={() => setEditing(x.uid)}>Edit</button>
              <button className="btn tiny" onClick={() => { set(x.uid, { where: where === "warmup" ? "after" : "warmup" }); setMenu(null); }}>
                {where === "warmup" ? "Move to after" : "Move to warm-up"}
              </button>
              <button className="btn tiny" onClick={() => onChange((all) => all.filter((y) => y.uid !== x.uid))}>Remove</button>
            </div>
          )}
          {editing === x.uid && (
            <div className="panel">
              <input className="input sm" value={x.name} onChange={(e) => set(x.uid, { name: e.target.value })} aria-label="Name" />
              <input className="input sm" value={x.details} placeholder="Details, e.g. 10 min · band" onChange={(e) => set(x.uid, { details: e.target.value })} aria-label="Details" />
              <button className="btn tiny" onClick={() => { setEditing(null); setMenu(null); }}>Done</button>
            </div>
          )}
        </div>
      ))}
      {canEdit && (
        <>
          <div className="chips">
            {QUICK[where].map((q) => (
              <button key={q.name} className="chip" style={{ height: 32 }} onClick={() => add(q.name, q.details)}>+ {q.name}</button>
            ))}
            {onSkip && mine.length === 0 && <button className="chip" style={{ height: 32 }} onClick={() => onSkip(true)}>No warm-up today</button>}
          </div>
          <form className="row" onSubmit={(e) => { e.preventDefault(); add(text); setText(""); }}>
            <input className="input sm grow" placeholder={where === "warmup" ? "Rowing 5 min" : "Sauna 15 min"} value={text} onChange={(e) => setText(e.target.value)} aria-label={`Add to ${title}`} />
            <button className="btn small" type="submit" disabled={!text.trim()}>Add</button>
          </form>
        </>
      )}
    </section>
  );
}
