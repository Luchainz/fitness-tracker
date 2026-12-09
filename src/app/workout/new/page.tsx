"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { newPartner } from "@/lib/together";
import { Suspense, useEffect, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { ExerciseControls } from "@/components/ExerciseControls";
import { ExercisePicker } from "@/components/ExercisePicker";
import { PlugIn } from "@/components/PlugIn";
import { SaveRoutine } from "@/components/SaveRoutine";
import { duration, shortDate, todayKey } from "@/lib/dates";
import { getData, uid, update } from "@/lib/store";
import { BODY_PARTS, KINDS_OF_DAY, type Block, type BlockPart, type Data, type WorkoutExercise } from "@/lib/types";
import {
  blockColor, copyBlocks, countExercises, countSets, estimateSeconds, findExercise, newWorkoutExercise,
  plugInLabel,
} from "@/lib/workouts";

// Build a workout from scratch (3.9), with copy exercises from before and Repeat (?from=<workout id>).
export default function NewWorkoutPage() {
  return (
    <Suspense>
      <Screen tabs={false}>{(d) => <Builder d={d} />}</Screen>
    </Suspense>
  );
}

function Builder({ d }: { d: Data }) {
  const router = useRouter();
  const params = useSearchParams();
  // Repeat a past day (?from=<workout id>) or use a routine as the base (?routine=<routine id>).
  const fromWorkout = params.get("from") ? d.workouts[params.get("from")!] : undefined;
  const baseRoutine = params.get("routine") ? d.routines[params.get("routine")!] : undefined;
  const repeatOf = fromWorkout ?? baseRoutine;
  // Train together (from Friends): ?with=<id>&wname=<first name>&wcolor=<hex>. Every block starts with them in it.
  const buddy = params.get("with") ? { id: params.get("with")!, name: params.get("wname") || "Friend", color: params.get("wcolor") || "#5BA8FF" } : undefined;

  const [date, setDate] = useState(params.get("date") || todayKey());
  const [name, setName] = useState(repeatOf?.name ?? "");
  const [kind, setKind] = useState(repeatOf?.kind ?? "");
  const [customKind, setCustomKind] = useState(() => (repeatOf && !KINDS_OF_DAY.includes(repeatOf.kind) ? repeatOf.kind : ""));
  const [customOpen, setCustomOpen] = useState(() => !!repeatOf && !!repeatOf.kind && !KINDS_OF_DAY.includes(repeatOf.kind));
  const [blocks, setBlocks] = useState<Block[]>(() => {
    if (fromWorkout) return copyBlocks(fromWorkout.blocks, plugInLabel(fromWorkout));
    if (baseRoutine) return copyBlocks(baseRoutine.blocks, baseRoutine.name);
    // Exercises picked in the library (3.24): one block per body part, in the order picked.
    const out: Block[] = [];
    for (const id of getData().picks) {
      const ex = findExercise(d, id);
      if (!ex) continue;
      let b = out.find((x) => x.part === ex.body_part);
      if (!b) { b = { uid: uid(), part: ex.body_part, exercises: [] }; out.push(b); }
      b.exercises.push(newWorkoutExercise(ex));
    }
    return out;
  });
  const [addPart, setAddPart] = useState<BlockPart>("Chest");
  const [savingRoutine, setSavingRoutine] = useState(false);
  const [pickerFor, setPickerFor] = useState<string | null>(null);
  const [editBlock, setEditBlock] = useState<string | null>(null);
  const [confirmBlock, setConfirmBlock] = useState<string | null>(null);
  const [confirmEx, setConfirmEx] = useState<string | null>(null);

  useEffect(() => {
    if (getData().picks.length) update((dd) => { dd.picks = []; });
  }, []);

  const today = todayKey();
  const finalKind = kind === "__custom" ? customKind.trim() : kind;

  const setBlock = (buid: string, fn: (b: Block) => Block | null) =>
    setBlocks((bs) => bs.map((b) => (b.uid === buid ? fn(b) : b)).filter((b): b is Block => b !== null));
  const setEx = (buid: string, euid: string, fn: (e: WorkoutExercise) => WorkoutExercise | null) =>
    setBlock(buid, (b) => {
      const exercises = b.exercises.map((e) => (e.uid === euid ? fn(e) : e)).filter((e): e is WorkoutExercise => e !== null);
      return { ...b, exercises };
    });

  const addBlock = () => {
    const b: Block = { uid: uid(), part: addPart, exercises: [] };
    setBlocks((bs) => [...bs, b]);
    setPickerFor(b.uid);
  };
  const moveBlock = (i: number, dir: -1 | 1) =>
    setBlocks((bs) => {
      const j = i + dir;
      if (j < 0 || j >= bs.length) return bs;
      const next = [...bs];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  const draft = { blocks };
  const nEx = countExercises(draft);
  const nSets = countSets(draft);
  const est = estimateSeconds(blocks);

  const save = (start: boolean) => {
    const id = uid();
    update((dd) => {
      dd.workouts[id] = {
        id, name: name.trim() || (finalKind ? finalKind : "Workout"), kind: finalKind, date, status: start ? "in_progress" : "planned", routineId: baseRoutine?.id,
        createdAt: Date.now(), elapsedMs: 0, startedAt: start ? Date.now() : undefined, runningSince: start ? Date.now() : undefined,
        blocks: blocks.filter((b) => b.exercises.length).map((b) => (buddy ? { ...b, partner: newPartner(b, buddy) } : b)), extras: [], note: "",
        withFriend: buddy,
      };
    });
    router.replace(start ? `/workout/${id}` : "/workout");
  };

  return (
    <>
      <div className="head">
        <BackButton />
        <div className="grow stack-sm">
          <span className="label">{fromWorkout ? "REPEAT A DAY" : baseRoutine ? `FROM MY ROUTINE · ${baseRoutine.name.toUpperCase()}` : "NEW WORKOUT · FROM SCRATCH"}</span>
          <input className="input" style={{ fontFamily: "var(--font-head)", fontSize: 20, fontWeight: 600, height: 48 }} placeholder="Name this workout" value={name} onChange={(e) => setName(e.target.value)} aria-label="Workout name" />
        </div>
      </div>

      {buddy && (
        <div className="card friend" style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <span className="tag blue">{buddy.name.toUpperCase()}</span>
          <span className="small grow">Training together: each section saves {buddy.name}&apos;s weight and reps next to yours, and puts it on their calendar when you finish.</span>
        </div>
      )}

      <label className="field">
        <span className="label">Day</span>
        <input className="input" type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
      </label>

      <section className="stack-sm">
        <span className="label">What kind of day?</span>
        <div className="chips">
          {KINDS_OF_DAY.map((k) => (
            <button key={k} className={`chip ${kind === k ? "on" : ""}`} aria-pressed={kind === k} onClick={() => { setKind(kind === k ? "" : k); setCustomOpen(false); }}>{k}</button>
          ))}
          <button className={`chip ${kind === "__custom" ? "on" : ""}`} aria-pressed={kind === "__custom"} onClick={() => { setKind("__custom"); setCustomOpen(true); }}>
            {kind === "__custom" && customKind.trim() ? customKind.trim() : "+ Custom"}
          </button>
        </div>
        {customOpen && kind === "__custom" && (
          <input className="input sm" placeholder="e.g. Glute day, Deload, Mobility" value={customKind} onChange={(e) => setCustomKind(e.target.value)} aria-label="Custom kind of day" autoFocus />
        )}
      </section>

      {blocks.length === 0 && !repeatOf && (
        <Link href="/plan" className="card" style={{ flexDirection: "row", alignItems: "center", border: "1px solid var(--accent-border)" }}>
          <span className="grow"><b>Not sure what to do?</b><span className="small muted" style={{ display: "block" }}>Answer 5 questions and we&apos;ll lay out your week.</span></span>
          <span className="link">Build my week ›</span>
        </Link>
      )}

      <section className="card">
        <span className="card-title">1 · Add a section</span>
        <div className="row">
          <select className="select grow" value={addPart} onChange={(e) => setAddPart(e.target.value as BlockPart)} aria-label="Body part">
            {[...BODY_PARTS, "HIIT" as const].map((p) => <option key={p}>{p}</option>)}
          </select>
          <button className="btn primary small" onClick={addBlock}>+ Add section</button>
        </div>
        <PlugIn d={d} onPlug={(bs) => setBlocks((cur) => [...cur, ...bs])} />
      </section>

      <section className="stack-sm">
        <span className="label">2 · Your sections</span>
        {blocks.length === 0 && (
          <div className="dashed-box">Pick a body part and press Add section, or copy exercises you&apos;ve done before. Sections run in order, top to bottom.</div>
        )}
        {blocks.map((b, bi) => {
          const hiit = b.part === "HIIT";
          const hiitMin = Math.round(estimateSeconds([b]) / 60);
          return (
            <div key={b.uid} className="piece" style={{ ["--c" as string]: blockColor(bi) }}>
              <span className="piece-top" />
              <div className="between">
                <div className="row" style={{ gap: 8 }}>
                  <span className="card-title">{b.part}</span>
                  <span className={b.from ? "tag green" : "tag"}>{b.from ?? "New"}</span>
                </div>
                <button className="btn tiny ghost" onClick={() => { setEditBlock(editBlock === b.uid ? null : b.uid); setConfirmBlock(null); }} aria-expanded={editBlock === b.uid}>Edit</button>
              </div>
              {hiit && <span className="small" style={{ color: "var(--warn)" }}>Each move: work, then rest · about {hiitMin} min</span>}
              {editBlock === b.uid && (
                <div className="panel">
                  <div className="row">
                    <span className="small grow">Move this section</span>
                    <button className="btn tiny" onClick={() => moveBlock(bi, -1)} disabled={bi === 0} aria-label="Move up">↑</button>
                    <button className="btn tiny" onClick={() => moveBlock(bi, 1)} disabled={bi === blocks.length - 1} aria-label="Move down">↓</button>
                  </div>
                  {confirmBlock === b.uid ? (
                    <div className="confirm">
                      <span className="small">Delete the {b.part} section and its {b.exercises.length} exercises? You can&apos;t undo this.</span>
                      <div className="row">
                        <button className="btn small grow" onClick={() => setConfirmBlock(null)}>Keep it</button>
                        <button className="btn small danger grow" onClick={() => setBlocks((bs) => bs.filter((x) => x.uid !== b.uid))}>Yes, delete</button>
                      </div>
                    </div>
                  ) : (
                    <button className="link" style={{ color: "var(--danger-text)", alignSelf: "flex-start" }} onClick={() => setConfirmBlock(b.uid)}>Delete this section…</button>
                  )}
                </div>
              )}

              {b.exercises.map((e) => (
                <div key={e.uid} className="ex-row">
                  <div className="between">
                    <div className="grow">
                      <div style={{ fontWeight: 600 }}>{e.name}</div>
                      <div className="small muted">{e.equipment}</div>
                    </div>
                    {!hiit && (
                      <div className="seg" role="group" aria-label="Reps or timed">
                        <button className={e.kind === "reps" ? "on" : ""} style={{ height: 28, padding: "0 10px", fontSize: 12 }} onClick={() => setEx(b.uid, e.uid, (x) => ({ ...x, kind: "reps", sets: x.sets.map((s) => ({ ...s, target: 10 })) }))}>Reps</button>
                        <button className={e.kind === "timed" ? "on" : ""} style={{ height: 28, padding: "0 10px", fontSize: 12 }} onClick={() => setEx(b.uid, e.uid, (x) => ({ ...x, kind: "timed", sets: x.sets.map((s) => ({ ...s, target: 45 })) }))}>Timed</button>
                      </div>
                    )}
                  </div>
                  <ExerciseControls e={e} hiit={hiit} onChange={(fn) => setEx(b.uid, e.uid, fn)} />
                  {confirmEx === e.uid ? (
                    <div className="row">
                      <span className="small grow">Take {e.name} out?</span>
                      <button className="btn tiny" onClick={() => setConfirmEx(null)}>Keep</button>
                      <button className="btn tiny danger" onClick={() => { setEx(b.uid, e.uid, () => null); setConfirmEx(null); }}>Remove</button>
                    </div>
                  ) : (
                    <button className="link" style={{ color: "var(--text-muted)", alignSelf: "flex-start", fontWeight: 500 }} onClick={() => setConfirmEx(e.uid)}>Remove…</button>
                  )}
                </div>
              ))}

              {pickerFor === b.uid ? (
                <ExercisePicker
                  d={d}
                  part={b.part}
                  onPick={(p) => setBlock(b.uid, (bb) => ({ ...bb, exercises: [...bb.exercises, newWorkoutExercise(p, { hiit })] }))}
                  onClose={() => setPickerFor(null)}
                />
              ) : (
                <button className="btn small ghost" onClick={() => setPickerFor(b.uid)}>+ Add exercise</button>
              )}
            </div>
          );
        })}
      </section>

      {nEx > 0 && (savingRoutine ? (
        <SaveRoutine name={name.trim() || finalKind} kind={finalKind} blocks={blocks} onClose={() => setSavingRoutine(false)} />
      ) : (
        <button className="btn block" onClick={() => setSavingRoutine(true)}>Save as routine</button>
      ))}

      <div className="bottombar">
        <div className="between small">
          <span><b>{nEx} exercises</b> · {nSets} sets</span>
          <span className="muted">{finalKind ? `${finalKind} · ` : ""}{nEx ? `about ${duration(est)} with rests` : "add an exercise to start"}</span>
        </div>
        <div className="row">
          {date === today ? (
            <>
              <button className="btn grow" disabled={!nEx} onClick={() => save(false)}>Save for today</button>
              <button className="btn primary grow" disabled={!nEx} onClick={() => save(true)}>Start</button>
            </>
          ) : (
            <button className="btn primary block" disabled={!nEx} onClick={() => save(false)}>
              {date > today ? `Plan for ${shortDate(date)}` : `Save to ${shortDate(date)}`}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
