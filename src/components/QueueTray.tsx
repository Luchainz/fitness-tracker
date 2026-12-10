"use client";

// The floating "N moves queued" tray and its Review & Go sheet (owner, Dec 10). Shows on any screen where you add
// exercises with +. The sheet: the list (× to take one out), Reusable routines (one tap fills the queue), Save
// current mix as routine, Schedule (pick a day) and Start Session. "Fine-tune in builder" opens the full builder.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { addDays, shortDate, todayKey } from "@/lib/dates";
import { clearQueue, planQueue, planText, queueName, queueRoutine, queueSummary, queuedExercises, removeFromQueue, saveQueueRoutine, startQueue } from "@/lib/queue";
import { partColor } from "@/lib/parts";
import { routineParts } from "@/lib/routines";
import type { Data } from "@/lib/types";
import { PlusIcon, RepeatIcon, XIcon } from "./Icons";

export function QueueTray({ d, aboveTabs = true }: { d: Data; aboveTabs?: boolean }) {
  const [open, setOpen] = useState(false);
  const s = queueSummary(d);
  if (!s.n && !open) return null;
  return (
    <>
      {s.n > 0 && (
        <div className={`queue-tray ${aboveTabs ? "above-tabs" : ""}`} role="region" aria-label="Workout queue">
          <button className="queue-tray-txt" onClick={() => setOpen(true)} aria-label={`Review ${s.n} queued moves`}>
            <b className="num">{s.n} move{s.n === 1 ? "" : "s"} queued</b>
            <span className="small muted num">~{s.minutes} min · {s.balance}</span>
          </button>
          <button className="queue-go" onClick={() => setOpen(true)}>Review &amp; Go →</button>
        </div>
      )}
      {open && <QueueSheet d={d} onClose={() => setOpen(false)} />}
    </>
  );
}

function QueueSheet({ d, onClose }: { d: Data; onClose: () => void }) {
  const router = useRouter();
  const s = queueSummary(d);
  const exs = queuedExercises(d);
  const routines = Object.values(d.routines).sort((a, b) => (b.lastUsed ?? "").localeCompare(a.lastUsed ?? "") || b.createdAt - a.createdAt).slice(0, 6);
  const [mode, setMode] = useState<null | "save" | "plan">(null);
  const [name, setName] = useState("");
  const [day, setDay] = useState(addDays(todayKey(), 1));
  const [note, setNote] = useState<string | null>(null);

  const start = () => { const id = startQueue(); onClose(); router.push(`/workout/${id}`); };
  const plan = () => { planQueue(day); setNote(`On your calendar for ${shortDate(day)} ✓`); setMode(null); };
  const save = () => { const n = name.trim() || queueName(s.parts); saveQueueRoutine(n); setNote(`Saved “${n}” to Made by me ✓`); setMode(null); setName(""); };

  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Your workout queue" onClick={(e) => e.stopPropagation()}>
        <div className="between" style={{ alignItems: "flex-start" }}>
          <div className="grow">
            <h2 className="h2">Your Workout Queue</h2>
            <span className="small muted num">{s.n ? `${s.n} move${s.n === 1 ? "" : "s"} queued · ~${s.minutes} min${s.balance ? ` · ${s.balance}` : ""}` : "Empty. Tap + on any exercise to add it."}</span>
          </div>
          <button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button>
        </div>

        {note && <div className="card featured" style={{ padding: 12 }}><span className="small accent">{note}</span>{note.startsWith("On your") && <Link className="link small" href="/workout?tab=scheduled" onClick={onClose}>See Scheduled ›</Link>}</div>}

        {routines.length > 0 && (
          <div className="stack-sm">
            <span className="label">Reusable routines</span>
            <div className="chips nowrap">
              {routines.map((r) => (
                <button key={r.id} className="chip" onClick={() => queueRoutine(r.id)} aria-label={`Add ${r.name} to the queue`}>
                  <RepeatIcon size={14} /> {r.name} <span className="faint">· {routineParts(r)}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        <ol className="queue-list">
          {exs.map((e, i) => (
            <li key={e.id} className="queue-item" style={{ "--c": partColor(e.body_part) } as React.CSSProperties}>
              <span className="grow">
                <b>{i + 1}. {e.name}</b>
                <span className="small muted" style={{ display: "block" }}>{e.body_part} · {planText(e)} · {e.equipment}</span>
              </span>
              <button className="icon-btn sm" aria-label={`Remove ${e.name}`} onClick={() => removeFromQueue(e.id)}><XIcon size={16} /></button>
            </li>
          ))}
        </ol>

        <Link className="btn dashed" href="/workout?by=part" onClick={onClose}><PlusIcon size={16} /> Add more</Link>

        {s.n > 0 && (
          <>
            {mode === "save" ? (
              <div className="card" style={{ background: "var(--surface-2)" }}>
                <input className="input" value={name} placeholder={queueName(s.parts)} onChange={(e) => setName(e.target.value)} aria-label="Routine name" autoFocus />
                <div className="row"><button className="btn small grow" onClick={() => setMode(null)}>Cancel</button><button className="btn small primary grow" onClick={save}>Save routine</button></div>
              </div>
            ) : mode === "plan" ? (
              <div className="card" style={{ background: "var(--surface-2)" }}>
                <input className="input" type="date" value={day} min={todayKey()} onChange={(e) => e.target.value && setDay(e.target.value)} aria-label="Day" />
                <div className="row"><button className="btn small grow" onClick={() => setMode(null)}>Cancel</button><button className="btn small primary grow" onClick={plan}>Put it on {shortDate(day)}</button></div>
              </div>
            ) : (
              <button className="btn ghost" onClick={() => setMode("save")}>💾 Save current mix as routine</button>
            )}
            <div className="row">
              <button className="btn grow" onClick={() => setMode("plan")}>📅 Schedule</button>
              <button className="btn primary grow" onClick={start}>▶ Start Session</button>
            </div>
            <div className="between">
              <Link className="link small" href="/workout/new" onClick={onClose}>Fine-tune sets &amp; weights in builder ›</Link>
              <button className="link small" style={{ color: "var(--text-muted)" }} onClick={clearQueue}>Clear</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
