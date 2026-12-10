"use client";

import Link from "next/link";
import { blockTint, partColor } from "@/lib/parts";
import { useRouter, useSearchParams } from "next/navigation";
import { newPartner } from "@/lib/together";
import { Suspense, useCallback, useEffect, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { ExerciseControls, REST_OPTIONS, restText } from "@/components/ExerciseControls";
import { PickField } from "@/components/FilterSheet";
import { ExercisePicker } from "@/components/ExercisePicker";
import { PlugIn } from "@/components/PlugIn";
import { DayPlanner, RestWarning, type DayPlan } from "@/components/RepeatSheet";
import { applyPlan, repeatDays } from "@/lib/repeat";
import { defaultFit } from "@/lib/library";
import { SaveRoutine } from "@/components/SaveRoutine";
import { usePieceDrag, type DropResult } from "@/components/PieceDrag";
import { duration, shortDate, todayKey } from "@/lib/dates";
import { getData, uid, update } from "@/lib/store";
import { BODY_PARTS, KINDS_OF_DAY, KIND_TO_CATEGORY, type Block, type BlockPart, type Data, type WorkoutExercise } from "@/lib/types";
import {
  copyBlocks, countExercises, countSets, estimateSeconds, findExercise, newWorkoutExercise,
  plugInLabel, STARTER,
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

  // Puzzle pieces (owner, Dec 9): tap one to add it at the end, or drag it into place; drag ⠿ to reorder; drag
  // a section out to remove it (with Undo). "Run" comes with a 10-minute run already in it.
  const insertPiece = (part: string, at: number) => {
    let b: Block;
    if (part === "Run") {
      const run = newWorkoutExercise({ id: "0685", name: "Run (treadmill)", equipment: "Machine" });
      b = { uid: uid(), part: "Full body", from: "Run", exercises: [{ ...run, kind: "timed", rest: 0, sets: [{ done: false, target: 600, weight: "" }] }] };
    } else b = { uid: uid(), part: part as BlockPart, exercises: [] };
    setBlocks((bs) => [...bs.slice(0, at), b, ...bs.slice(at)]);
    if (part !== "Run") setPickerFor(b.uid);
  };
  const [copyOpen, setCopyOpen] = useState(false);
  const [dayPlan, setDayPlan] = useState<DayPlan>({});
  const [moreOpen, setMoreOpen] = useState(false);
  const [undoBlocks, setUndoBlocks] = useState<{ text: string; blocks: Block[] } | null>(null);
  useEffect(() => {
    if (!undoBlocks) return;
    const t = setTimeout(() => setUndoBlocks(null), 6000);
    return () => clearTimeout(t);
  }, [undoBlocks]);
  const onDrop = useCallback((r: DropResult) => {
    if ("remove" in r) {
      if (r.item.kind !== "move") return;
      const uidOut = r.item.uid;
      setBlocks((bs) => { setUndoBlocks({ text: `${r.item.label} section removed`, blocks: bs }); return bs.filter((b) => b.uid !== uidOut); });
      return;
    }
    if (r.item.kind === "new") { insertPiece(r.item.part, r.index); return; }
    const moving = r.item.uid;
    setBlocks((bs) => {
      const it = bs.find((b) => b.uid === moving);
      if (!it) return bs;
      const rest = bs.filter((b) => b.uid !== moving);
      return [...rest.slice(0, r.index), it, ...rest.slice(r.index)];
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const drag = usePieceDrag(onDrop);
  const movingUid = drag.dragging?.item.kind === "move" ? drag.dragging.item.uid : null;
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
  const later = Object.fromEntries(Object.entries(dayPlan).filter(([k]) => k > date)) as DayPlan;
  const nMore = Object.keys(later).length;

  const save = (start: boolean) => {
    const id = uid();
    update((dd) => {
      dd.workouts[id] = {
        id, name: name.trim() || (finalKind ? finalKind : "Workout"), kind: finalKind, date, status: start ? "in_progress" : "planned", routineId: baseRoutine?.id,
        createdAt: Date.now(), elapsedMs: 0, startedAt: start ? Date.now() : undefined, runningSince: start ? Date.now() : undefined,
        blocks: blocks.filter((b) => b.exercises.length).map((b) => (buddy ? { ...b, partner: newPartner(b, buddy) } : b)), extras: [], note: "",
        withFriend: buddy,
      };
      const later = Object.fromEntries(Object.entries(dayPlan).filter(([k]) => k > date));
      if (Object.keys(later).length) applyPlan(dd, { ...dd.workouts[id], status: "planned" }, later, "same", defaultFit(dd));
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

      <PickField label="What kind of day?" placeholder="Optional · Leg day, Push day…" value={finalKind ? [finalKind] : []}
        options={KINDS_OF_DAY.map((k) => [k, k])} own="Type your own: Deload, Sprints, Hike…"
        onChange={(v) => { const k = v[0] ?? ""; if (!k || KINDS_OF_DAY.includes(k)) { setKind(k); setCustomOpen(false); } else { setKind("__custom"); setCustomKind(k); } }} />
      {KIND_TO_CATEGORY[finalKind] && (
        <Link className="link small" style={{ marginTop: -6 }} href={finalKind === "Rehab" ? "/workout/browse?c=mobility#rebuild" : `/workout/browse?c=${KIND_TO_CATEGORY[finalKind]}`}>
          {finalKind === "Rest & recovery" ? "Want it done for you? Easy stretch and recovery sessions ›" : finalKind === "Rehab" ? "Rebuild after an injury: physio-style plans ›" : `Or start from a ready-made ${finalKind.toLowerCase()} workout ›`}
        </Link>
      )}

      <section className="card">
        <span className="card-title">1 · Add a section</span>
        <span className="small muted">Tap a piece to add it, or drag it down into place. Mix any you like: legs + arms + core, or a run + HIIT.</span>
        <div className="hscroll piece-tray" role="list" aria-label="Pieces you can add">
          {[...BODY_PARTS, "HIIT", "Run"].map((p, i) => (
            <button key={p} role="listitem" className="tray-piece" style={{ ["--c" as string]: p === "Run" ? partColor("Full body", "Run") : partColor(p) }}
              onPointerDown={(e) => drag.begin(e, { kind: "new", part: p, label: p }, "y")}
              onClick={() => { if (!drag.dragging) insertPiece(p, blocks.length); }}
              aria-label={`Add ${p} section`}>
              <span className="tray-tab" />{p}
            </button>
          ))}
        </div>
      </section>

      <section className="stack-sm">
        <span className="label">2 · Your sections</span>
        {blocks.length === 0 && (
          <div className={`dashed-box ${drag.dragging ? "drop-ready" : ""}`}>{drag.dragging ? "Drop it here" : "Tap or drag a piece above. Sections run in order, top to bottom."}</div>
        )}
        {blocks.length > 1 && <span className="small muted">Hold ⠿ and drag to reorder. Drag a section out to remove it.</span>}
        {blocks.map((b, bi) => {
          const k = blocks.filter((x, xi) => xi < bi && x.uid !== movingUid).length; // position among the others
          const line = drag.dropIndex === k && b.uid !== movingUid ? <div className="drop-line" aria-hidden /> : null;
          const hiit = b.part === "HIIT";
          const hiitMin = Math.round(estimateSeconds([b]) / 60);
          return (
            <div key={b.uid} style={{ display: "contents" }}>
            {line}
            <div data-piece data-uid={b.uid} className={`piece ${b.uid === movingUid ? "lifted" : ""}`} style={{ ["--c" as string]: blockTint(b) }}>
              <span className="piece-top" />
              <div className="between">
                <div className="row" style={{ gap: 8 }}>
                  <button className="grip" aria-label={`Drag to move the ${b.part} section`} onPointerDown={(e) => drag.begin(e, { kind: "move", uid: b.uid, label: b.from === "Run" ? "Run" : b.part })}>⠿</button>
                  <span className="card-title">{b.from === "Run" ? "Run" : b.part}</span>
                  <span className={b.from ? "tag green" : "tag"}>{b.from === "Run" ? "Cardio" : b.from ?? "New"}</span>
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

              {b.exercises.map((e, ei) => {
                const next = b.exercises[ei + 1];
                const linked = !!e.superset && next?.superset === e.superset;
                const inPair = !!e.superset && b.exercises.filter((x) => x.superset === e.superset).length > 1;
                return (
                <div key={e.uid} className="ex-row" style={inPair ? { borderLeft: "3px solid var(--pink)", paddingLeft: 10 } : undefined}>
                  {inPair && <span className="tag pink" style={{ alignSelf: "flex-start" }}>Superset {e.superset}</span>}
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
                  <ExerciseControls e={e} hiit={hiit} noRest={!hiit} onChange={(fn) => setEx(b.uid, e.uid, fn)} />
                  {confirmEx === e.uid ? (
                    <div className="row">
                      <span className="small grow">Take {e.name} out?</span>
                      <button className="btn tiny" onClick={() => setConfirmEx(null)}>Keep</button>
                      <button className="btn tiny danger" onClick={() => { setEx(b.uid, e.uid, () => null); setConfirmEx(null); }}>Remove</button>
                    </div>
                  ) : (
                    <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
                      {!hiit && (
                        <select className="select" style={{ height: 34, width: 112, fontSize: 13 }} aria-label={`Rest after ${e.name}`} value={e.rest}
                          onChange={(ev) => setEx(b.uid, e.uid, (x) => ({ ...x, rest: Number(ev.target.value) }))}>
                          {REST_OPTIONS.map((r) => <option key={r} value={r}>{r ? `Rest ${restText(r)}` : "No rest"}</option>)}
                        </select>
                      )}
                      {!hiit && next && (
                        <button className={`btn tiny ${linked ? "primary" : ""}`} aria-pressed={linked} onClick={() => setBlock(b.uid, (bb) => ({ ...bb, exercises: pairWithNext(bb.exercises, ei, blocks) }))}>
                          {linked ? "⛓ Superset ✓" : "⛓ Superset with next"}
                        </button>
                      )}
                      <button className="link" style={{ color: "var(--text-muted)", fontWeight: 500, marginLeft: "auto" }} onClick={() => setConfirmEx(e.uid)}>Remove…</button>
                    </div>
                  )}
                  {linked && <span className="small faint">Do one set of each back to back, then rest.</span>}
                </div>
                );
              })}

              {b.part === "Legs" && b.exercises.length > 0 && <LegDayTip b={b} onAdd={(x) => setBlock(b.uid, (bb) => ({ ...bb, exercises: [...bb.exercises, newWorkoutExercise(x)] }))} />}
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
            </div>
          );
        })}
        {drag.dropIndex !== null && drag.dropIndex === blocks.filter((x) => x.uid !== movingUid).length && blocks.length > 0 && <div className="drop-line" aria-hidden />}
      </section>
      <section className="card" style={{ gap: 10 }}>
        <button className="between" style={{ background: "none", border: 0, padding: 0, color: "inherit", textAlign: "left" }} onClick={() => setCopyOpen(!copyOpen)} aria-expanded={copyOpen}>
          <span><b>Copy exercises you&apos;ve done before</b><span className="small muted" style={{ display: "block" }}>A whole section at once from a starter set, your routines or a past workout. All editable.</span></span>
          <span className="link">{copyOpen ? "Hide" : "Show"}</span>
        </button>
        {copyOpen && <PlugIn d={d} onPlug={(bs) => setBlocks((cur) => [...cur, ...bs])} />}
      </section>
      {drag.overlay}
      {undoBlocks && (
        <div className="undo-bar" role="status">
          <span className="grow">{undoBlocks.text}</span>
          <button className="link" onClick={() => { setBlocks(undoBlocks.blocks); setUndoBlocks(null); }}>Undo</button>
        </div>
      )}

      {nEx > 0 && !buddy && (
        <section className="card" style={{ gap: 10 }}>
          <button className="between" style={{ background: "none", border: 0, padding: 0, color: "inherit", textAlign: "left" }} onClick={() => setMoreOpen(!moreOpen)} aria-expanded={moreOpen}>
            <span><b>Just {date === today ? "today" : "this day"}, or more days?</b><span className="small muted" style={{ display: "block" }}>{nMore ? `Also on ${nMore} more day${nMore === 1 ? "" : "s"}. Each one is its own copy you can change.` : "Put it on any other days this week, with a stretch or easy cardio in between if you like. You can also do this after you finish."}</span></span>
            <span className="link">{moreOpen ? "Hide" : nMore ? "Change" : "Pick"}</span>
          </button>
          {moreOpen && (
            <>
              <DayPlanner d={d} from={date} days={repeatDays({ date })} name={name.trim() || finalKind || "This workout"} plan={later} onChange={setDayPlan} fit={defaultFit(d)} />
              <RestWarning w={{ date, blocks }} plan={later} />
            </>
          )}
        </section>
      )}

      {nEx > 0 && (savingRoutine ? (
        <SaveRoutine name={name.trim() || finalKind} kind={finalKind} blocks={blocks} onClose={() => setSavingRoutine(false)} />
      ) : (
        <button className="btn block" onClick={() => setSavingRoutine(true)}>Save as routine</button>
      ))}

      <div className="bottombar">
        <div className="between small">
          <span><b>{nEx} exercise{nEx === 1 ? "" : "s"}</b> · {nSets} set{nSets === 1 ? "" : "s"}{nMore ? <span className="accent"> · +{nMore} day{nMore === 1 ? "" : "s"}</span> : null}</span>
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

// Leg day covers the whole leg (owner, Dec 9): quads, hamstrings, glutes and calves. If a Legs section is missing
// one, offer it in one tap. Optional, like every tip.
const LEG_PARTS: { name: string; has: RegExp; add: string; label: string }[] = [
  { name: "Hamstrings", has: /leg curl|romanian|rdl|nordic|deadlift|good morning|pull through|swing/i, add: "1459", label: "Romanian deadlift" },
  { name: "Glutes", has: /glute|thrust|bridge|deadlift|lunge|squat|step-up|kickback|swing|split/i, add: "3013", label: "Glute bridge" },
  { name: "Calves", has: /calf/i, add: "0417", label: "Calf raise" },
];
function LegDayTip({ b, onAdd }: { b: Block; onAdd: (x: { id: string; name: string; equipment: string }) => void }) {
  const missing = LEG_PARTS.filter((p) => !b.exercises.some((e) => p.has.test(e.name)));
  if (!missing.length) return null;
  return (
    <div className="suggest" style={{ flexWrap: "wrap" }}>
      <span className="grow" style={{ minWidth: 160 }}>Round out leg day: nothing here works your {missing.map((m) => m.name.toLowerCase()).join(" or ")} yet.</span>
      {missing.map((m) => {
        const ex = STARTER.find((x) => x.id === m.add)!;
        return <button key={m.name} className="btn tiny" onClick={() => onAdd({ id: ex.id, name: ex.name, equipment: ex.equipment })}>+ {m.label}</button>;
      })}
    </div>
  );
}

/** Link (or unlink) an exercise with the one after it as a superset (owner, Dec 9). Letters run A, B, C… across the
 * whole workout; the live screen rests only after the last move of a superset. */
function pairWithNext(list: WorkoutExercise[], i: number, all: Block[]): WorkoutExercise[] {
  const out = list.map((e) => ({ ...e }));
  const a = out[i], b = out[i + 1];
  if (!b) return out;
  const used = new Set(all.flatMap((bl) => bl.exercises.map((e) => e.superset)).filter(Boolean) as string[]);
  const fresh = () => "ABCDEFGHIJKLMNOP".split("").find((l) => !used.has(l) && !out.some((e) => e.superset === l)) ?? "Z";
  if (a.superset && b.superset === a.superset) {
    // Split the chain after i; a lone move left on either side stops being a superset.
    const old = a.superset, letter = fresh();
    for (let k = i + 1; k < out.length && out[k].superset === old; k++) out[k].superset = letter;
    for (const l of [old, letter]) { const g = out.filter((e) => e.superset === l); if (g.length === 1) g[0].superset = undefined; }
    return out;
  }
  const letter = a.superset ?? b.superset ?? fresh();
  const merge = b.superset;
  a.superset = letter;
  for (const e of out) if (merge && e.superset === merge) e.superset = letter;
  b.superset = letter;
  return out;
}
