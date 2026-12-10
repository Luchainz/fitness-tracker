"use client";

// The floating "N moves queued" tray and its Review & Go sheet (owner, Dec 10). Shows on any screen where you add
// exercises with +. The sheet: the list (× to take one out), Reusable routines (one tap fills the queue), Save
// current mix as routine, Schedule (pick a day) and Start Session. "Fine-tune in builder" opens the full builder.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { addDays, shortDate, todayKey } from "@/lib/dates";
import { clearQueue, cycleRounds, lastLifted, planQueue, queueBlocks, queueName, queueRoutine, queueSummary, removeFromQueue, roundsFor, saveQueueRoutine, startQueue } from "@/lib/queue";
import { settingsOf } from "@/lib/theme";
import { MusicButton } from "./MusicButton";
import { FoldAll, FoldChevron, useFolds } from "./Fold";
import { BookmarkIcon } from "./LibraryCards";
import { partColor } from "@/lib/parts";
import type { Data } from "@/lib/types";
import { CalendarIcon, ChevronLeft, PlusIcon, RepeatIcon, XIcon } from "./Icons";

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
  const blocks = queueBlocks(d);
  const restSecs = settingsOf(d).rest;
  const routines = Object.values(d.routines).sort((a, b) => (b.lastUsed ?? "").localeCompare(a.lastUsed ?? "") || b.createdAt - a.createdAt).slice(0, 6);
  const [mode, setMode] = useState<null | "save" | "plan">(null);
  const [name, setName] = useState("");
  const [day, setDay] = useState(addDays(todayKey(), 1));
  const [note, setNote] = useState<string | null>(null);

  const start = () => { const id = startQueue(); onClose(); router.push(`/workout/${id}`); };
  const plan = () => { planQueue(day); setNote(`On your calendar for ${shortDate(day)} ✓`); setMode(null); };
  const save = () => { const n = name.trim() || queueName(s.parts); saveQueueRoutine(n); setNote(`Saved “${n}” to Made by me ✓`); setMode(null); setName(""); };
  const folds = useFolds("queue");
  const keys = blocks.map((b) => b.part);
  const restText = restSecs >= 60 && restSecs % 60 === 0 ? `${restSecs / 60} min` : `${restSecs} seconds`;

  // Looks like a circuit card on a ready-made workout's page (owner, Dec 10): light sheet, one white card per body
  // part with its "⟳ 3x", amount on the left and the move on the right, a grey note under it, a black Start pill.
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet qsheet" role="dialog" aria-modal="true" aria-label="Your workout queue" onClick={(e) => e.stopPropagation()}>
        <div className="qtop">
          <button className="qicon" aria-label="Close" onClick={onClose}><ChevronLeft size={24} /></button>
          <span className="qtop-title">Your Workout Queue</span>
          {s.n > 0 ? <button className="qtext" onClick={clearQueue}>Clear</button> : <span style={{ width: 44 }} />}
        </div>

        <div className="qbody">
          <div className="between"><p className="qsum num">{s.n ? `${s.n} move${s.n === 1 ? "" : "s"} · ~${s.minutes} min${s.balance ? ` · ${s.balance}` : ""}` : "Empty. Tap + on any exercise to add it."}</p><FoldAll folds={folds} keys={keys} /></div>

          {note && <div className="qnote">{note}{note.startsWith("On your") && <> · <Link href="/workout?tab=scheduled" onClick={onClose}>See Scheduled ›</Link></>}</div>}

          {routines.length > 0 && (
            <div className="qroutines">
              <span className="qlabel">Reusable routines</span>
              <div className="chips nowrap">
                {routines.map((r) => (
                  <button key={r.id} className="qchip" onClick={() => queueRoutine(r.id)} aria-label={`Add ${r.name} to the queue`}>
                    <RepeatIcon size={14} /> {r.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {blocks.map((b) => {
            const n = roundsFor(d, b.part);
            const open = folds.isOpen(b.part);
            return (
              <section key={b.uid} className={`qcard ${open ? "" : "closed"}`} style={{ "--c": partColor(b.part) } as React.CSSProperties}>
                <div className="qcard-head">
                  <button className="qhead-txt qhead-btn" onClick={() => folds.toggle(b.part)} aria-expanded={open}>
                    <h3>{b.part}</h3>{!open && <small>{b.exercises.length} move{b.exercises.length === 1 ? "" : "s"} · tap to open</small>}
                  </button>
                  <button className="qrounds num" onClick={() => cycleRounds(b.part)} aria-label={`${n} sets each. Tap to change`}>
                    <RepeatIcon size={26} /> {n}x
                  </button>
                  <button className="qfold" onClick={() => folds.toggle(b.part)} aria-label={open ? `Close ${b.part}` : `Open ${b.part}`}><FoldChevron open={open} /></button>
                </div>
                {open && <>
                {b.exercises.map((e) => {
                  const last = lastLifted(d, e.exerciseId, e.equipment);
                  const amt = e.kind === "timed" ? `${e.sets[0].target} seconds` : `${e.sets[0].target} reps`;
                  const w8 = e.sets[0].weight ? `${e.sets[0].weight} lb` : e.equipment === "Bodyweight" ? "Bodyweight" : e.equipment;
                  return (
                    <div key={e.uid} className="qline">
                      <span className="qamt num">{amt}</span>
                      <span className="qmove">
                        <b>{e.name}</b>
                        <span className="num">{w8}{last ? ` · Last: ${last}` : ""}</span>
                      </span>
                      <button className="qx" aria-label={`Remove ${e.name}`} onClick={() => removeFromQueue(e.exerciseId)}><XIcon size={16} /></button>
                    </div>
                  );
                })}
                {restSecs > 0 && (
                  <div className="qline">
                    <span className="qamt num">{restText}</span>
                    <span className="qmove"><b>Rest</b><span>between sets</span></span>
                  </div>
                )}
                </>}
              </section>
            );
          })}

          <Link className="qadd" href="/workout?by=part" onClick={onClose}><PlusIcon size={18} /> Add more</Link>

          {s.n > 0 && (
            mode === "save" ? (
              <div className="qcard qform">
                <input className="qinput" value={name} placeholder={queueName(s.parts)} onChange={(e) => setName(e.target.value)} aria-label="Routine name" autoFocus />
                <div className="row"><button className="qbtn grow" onClick={() => setMode(null)}>Cancel</button><button className="qbtn dark grow" onClick={save}>Save routine</button></div>
              </div>
            ) : mode === "plan" ? (
              <div className="qcard qform">
                <input className="qinput" type="date" value={day} min={todayKey()} onChange={(e) => e.target.value && setDay(e.target.value)} aria-label="Day" />
                <div className="row"><button className="qbtn grow" onClick={() => setMode(null)}>Cancel</button><button className="qbtn dark grow" onClick={plan}>Put it on {shortDate(day)}</button></div>
              </div>
            ) : (
              <div className="row">
                <button className="qbtn grow" onClick={() => setMode("plan")}><CalendarIcon size={18} /> Schedule</button>
                <button className="qbtn grow" onClick={() => setMode("save")}><BookmarkIcon on={false} size={18} /> Save as routine</button>
              </div>
            )
          )}
          {s.n > 0 && <Link className="qfine" href="/workout/new" onClick={onClose}>Fine-tune sets &amp; weights in builder ›</Link>}
        </div>

        {s.n > 0 && (
          <div className="qcta">
            <button className="qstart" onClick={start}>Start Workout</button>
            <MusicButton d={d} className="qmusic" />
          </div>
        )}
      </div>
    </div>
  );
}
