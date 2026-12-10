"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { newPartner } from "@/lib/together";
import { Suspense, useEffect, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { REST_OPTIONS, restText } from "@/components/ExerciseControls";
import { ExerciseChecklist, type Checked } from "@/components/ExerciseChecklist";
import { PickField } from "@/components/FilterSheet";
import { DayPlanner, RestWarning, type DayPlan } from "@/components/RepeatSheet";
import { applyPlan, repeatDays } from "@/lib/repeat";
import { defaultFit } from "@/lib/library";
import { SaveRoutine } from "@/components/SaveRoutine";
import { duration, shortDate, todayKey } from "@/lib/dates";
import { getData, uid, update } from "@/lib/store";
import { KINDS_OF_DAY, KIND_TO_CATEGORY, type Block, type Data, type Workout, type WorkoutExercise } from "@/lib/types";
import {
  copyBlocks, countExercises, countSets, estimateSeconds, findExercise, lastTime, newWorkoutExercise,
  plugInLabel, STARTER,
} from "@/lib/workouts";

// Build a workout from scratch (3.9; rebuilt Dec 10 by the owner: one plain list, a tick-box picker, + / − for
// sets, reps and weight so the keyboard stays away), with copy exercises from before and Repeat (?from=<workout id>).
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
  const [picking, setPicking] = useState(false);
  const [editEx, setEditEx] = useState<string | null>(null);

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

  // Weight used the last time this exercise was finished, so + / − starts from it (owner, Dec 10).
  const lastWeight = (exerciseId: string): string | null => {
    const prev = lastTime(d, exerciseId, { id: "", date: "9999-12-31", createdAt: Infinity } as Workout);
    const done = prev?.sets.filter((s) => s.done && s.weight.trim()) ?? [];
    return done.length ? done[done.length - 1].weight.trim() : null;
  };
  const withLast = (e: WorkoutExercise): WorkoutExercise => {
    const w = lastWeight(e.exerciseId);
    return w ? { ...e, sets: e.sets.map((s) => ({ ...s, weight: w })) } : e;
  };
  // Ticked exercises go into the workout in one plain list; behind the scenes each body part keeps its own group.
  const addChecked = (list: Checked[]) =>
    setBlocks((bs) => {
      const out = bs.map((b) => ({ ...b, exercises: [...b.exercises] }));
      for (const c of list) {
        let b = out.find((x) => x.part === c.part && x.from !== "Run");
        if (!b) { b = { uid: uid(), part: c.part, exercises: [] }; out.push(b); }
        b.exercises.push(withLast(newWorkoutExercise(c, { hiit: c.part === "HIIT" })));
      }
      return out;
    });
  const moveEx = (buid: string, i: number, dir: -1 | 1) =>
    setBlock(buid, (b) => {
      const j = i + dir;
      if (j < 0 || j >= b.exercises.length) return b;
      const ex = [...b.exercises];
      [ex[i], ex[j]] = [ex[j], ex[i]];
      return { ...b, exercises: ex };
    });
  const removeEx = (buid: string, e: WorkoutExercise) =>
    setBlocks((bs) => {
      setUndoBlocks({ text: `${e.name} removed`, blocks: bs });
      setEditEx(null);
      return bs.map((b) => (b.uid === buid ? { ...b, exercises: b.exercises.filter((x) => x.uid !== e.uid) } : b)).filter((b) => b.exercises.length);
    });
  const [dayPlan, setDayPlan] = useState<DayPlan>({});
  const [moreOpen, setMoreOpen] = useState(false);
  const [undoBlocks, setUndoBlocks] = useState<{ text: string; blocks: Block[] } | null>(null);
  useEffect(() => {
    if (!undoBlocks) return;
    const t = setTimeout(() => setUndoBlocks(null), 6000);
    return () => clearTimeout(t);
  }, [undoBlocks]);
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

      <section className="stack-sm">
        <div className="between">
          <span className="card-title">Exercises{nEx ? ` · ${nEx}` : ""}</span>
          {nEx > 0 && <button className="btn small primary" onClick={() => setPicking(true)}>+ Add exercises</button>}
        </div>
        {nEx === 0 && (
          <button className="add-big" onClick={() => setPicking(true)}>
            <span className="add-big-plus" aria-hidden>+</span>
            <span><b>Add exercises</b><span className="small muted" style={{ display: "block" }}>Tick them off a list by body part, or copy a past workout</span></span>
          </button>
        )}
        {blocks.map((b) => {
          const hiit = b.part === "HIIT";
          const showHead = blocks.filter((x) => x.exercises.length).length > 1 && b.exercises.length > 0;
          return (
            <div key={b.uid} className="stack-sm">
              {showHead && <span className="label" style={{ marginTop: 6 }}>{b.from === "Run" ? "Run" : b.part}{hiit ? ` · about ${Math.round(estimateSeconds([b]) / 60)} min` : ""}</span>}
              {b.exercises.map((e, ei) => {
                const next = b.exercises[ei + 1];
                const linked = !!e.superset && next?.superset === e.superset;
                const inPair = !!e.superset && b.exercises.filter((x) => x.superset === e.superset).length > 1;
                const open = editEx === e.uid;
                return (
                  <div key={e.uid} className="ex-card">
                    <div className="between" style={{ alignItems: "flex-start" }}>
                      <div className="grow" style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 650, fontSize: 16 }}>{e.name}</div>
                        <div className="small muted">{e.equipment}{inPair ? ` · Superset ${e.superset}` : ""}</div>
                      </div>
                      <button className="icon-btn sm plain" aria-label={`More for ${e.name}`} aria-expanded={open} onClick={() => setEditEx(open ? null : e.uid)}>⋯</button>
                    </div>
                    <BuilderControls e={e} hiit={hiit} last={lastWeight(e.exerciseId)} onChange={(fn) => setEx(b.uid, e.uid, fn)} />
                    {open && (
                      <div className="panel" style={{ gap: 10 }}>
                        {!hiit && (
                          <div className="row wrap" style={{ gap: 8 }}>
                            <span className="small grow">Count</span>
                            <div className="seg" role="group" aria-label="Reps or timed">
                              <button className={e.kind === "reps" ? "on" : ""} onClick={() => setEx(b.uid, e.uid, (x) => ({ ...x, kind: "reps", sets: x.sets.map((s) => ({ ...s, target: 10 })) }))}>Reps</button>
                              <button className={e.kind === "timed" ? "on" : ""} onClick={() => setEx(b.uid, e.uid, (x) => ({ ...x, kind: "timed", sets: x.sets.map((s) => ({ ...s, target: 45 })) }))}>Timed</button>
                            </div>
                          </div>
                        )}
                        {!hiit && (
                          <div className="stack-sm">
                            <span className="small">Rest after each set</span>
                            <div className="chips">
                              {REST_OPTIONS.map((r) => (
                                <button key={r} className={`chip sm ${e.rest === r ? "on" : ""}`} aria-pressed={e.rest === r} onClick={() => setEx(b.uid, e.uid, (x) => ({ ...x, rest: r }))}>{r ? restText(r) : "None"}</button>
                              ))}
                            </div>
                          </div>
                        )}
                        <div className="row wrap" style={{ gap: 8 }}>
                          <button className="btn tiny" onClick={() => moveEx(b.uid, ei, -1)} disabled={ei === 0} aria-label="Move up">↑ Up</button>
                          <button className="btn tiny" onClick={() => moveEx(b.uid, ei, 1)} disabled={!next} aria-label="Move down">↓ Down</button>
                          {!hiit && next && (
                            <button className={`btn tiny ${linked ? "primary" : ""}`} aria-pressed={linked} onClick={() => setBlock(b.uid, (bb) => ({ ...bb, exercises: pairWithNext(bb.exercises, ei, blocks) }))}>
                              {linked ? "⛓ Superset ✓" : "⛓ Superset with next"}
                            </button>
                          )}
                          <button className="btn tiny danger" style={{ marginLeft: "auto" }} onClick={() => removeEx(b.uid, e)}>Remove</button>
                        </div>
                        {linked && <span className="small faint">Do one set of each back to back, then rest.</span>}
                      </div>
                    )}
                  </div>
                );
              })}
              {b.part === "Legs" && b.exercises.length > 0 && <LegDayTip b={b} onAdd={(x) => setBlock(b.uid, (bb) => ({ ...bb, exercises: [...bb.exercises, withLast(newWorkoutExercise(x))] }))} />}
            </div>
          );
        })}
        {nEx > 0 && <button className="btn block ghost" onClick={() => setPicking(true)}>+ Add more exercises</button>}
      </section>
      {picking && (
        <ExerciseChecklist d={d} have={blocks.flatMap((b) => b.exercises.map((e) => e.exerciseId))}
          onAdd={addChecked} onCopy={(bs) => setBlocks((cur) => [...cur, ...bs])} onClose={() => setPicking(false)} />
      )}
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

/** Sets, reps (or seconds) and weight with + / − buttons only (owner, Dec 10). Weight starts at last time's and moves
 * in 5 lb steps; tap the number to type one. HIIT gets rounds, work and rest the same way. */
function BuilderControls({ e, hiit, last, onChange }: {
  e: WorkoutExercise; hiit: boolean; last: string | null;
  onChange: (fn: (e: WorkoutExercise) => WorkoutExercise) => void;
}) {
  const n = e.sets.length;
  const first = e.sets[0] ?? { target: 10, weight: "", done: false };
  const setCount = (k: number) =>
    onChange((x) => {
      const c = Math.max(1, Math.min(10, k));
      const tmpl = x.sets[x.sets.length - 1] ?? first;
      return { ...x, sets: c <= x.sets.length ? x.sets.slice(0, c) : [...x.sets, ...Array.from({ length: c - x.sets.length }, () => ({ ...tmpl, done: false }))] };
    });
  const setAll = (patch: { target?: number; weight?: string }) => onChange((x) => ({ ...x, sets: x.sets.map((s) => ({ ...s, ...patch })) }));
  const timed = hiit || e.kind === "timed";
  const step = timed ? 5 : 1;
  const w = first.weight.trim();
  const wNum = /^\d+(\.\d+)?$/.test(w) ? Number(w) : w ? null : 0;
  const [typing, setTyping] = useState(false);
  const bumpW = (dir: 1 | -1) => setAll({ weight: String(Math.max(0, (wNum ?? 0) + dir * 5)).replace(/^0$/, "") });

  return (
    <div className="stack-sm" style={{ gap: 8 }}>
      <div className="steppers">
        <Step label={hiit ? "Rounds" : "Sets"} value={String(n)} onMinus={() => setCount(n - 1)} onPlus={() => setCount(n + 1)} />
        <Step label={hiit ? "Work" : timed ? "Seconds" : "Reps"} value={timed ? `${first.target}s` : String(first.target)}
          onMinus={() => setAll({ target: Math.max(step, first.target - step) })} onPlus={() => setAll({ target: Math.min(999, first.target + step) })} />
        {hiit ? (
          <Step label="Rest" value={`${e.rest}s`} onMinus={() => onChange((x) => ({ ...x, rest: Math.max(0, x.rest - 5) }))} onPlus={() => onChange((x) => ({ ...x, rest: Math.min(300, x.rest + 5) }))} />
        ) : (
          <Step label={wNum === 0 || wNum === null ? "Weight" : "Weight · lb"} value={wNum === 0 ? (e.equipment === "Bands" ? "Band" : "Body") : wNum === null ? w : String(wNum)}
            onMinus={() => bumpW(-1)} onPlus={() => bumpW(1)} onTap={() => setTyping(true)} />
        )}
      </div>
      {typing && (
        <div className="row" style={{ gap: 8 }}>
          <input className="input sm grow" autoFocus inputMode="decimal" placeholder="Weight in lb" defaultValue={w}
            onKeyDown={(ev) => { if (ev.key === "Enter") (ev.target as HTMLInputElement).blur(); }}
            onBlur={(ev) => { setAll({ weight: ev.target.value.trim().slice(0, 20) }); setTyping(false); }} aria-label="Weight in pounds" />
          <button className="btn tiny" onMouseDown={(ev) => ev.preventDefault()} onClick={() => setTyping(false)}>Done</button>
        </div>
      )}
      {!hiit && last && last !== w && (
        <button className="chip sm" style={{ alignSelf: "flex-start" }} onClick={() => setAll({ weight: last })}>Last time: {/^\d/.test(last) ? `${last} lb` : last} · use it</button>
      )}
      {!hiit && last && last === w && <span className="small faint">Same as last time</span>}
    </div>
  );
}

function Step({ label, value, onMinus, onPlus, onTap }: { label: string; value: string; onMinus: () => void; onPlus: () => void; onTap?: () => void }) {
  return (
    <div className="step">
      <span className="label">{label}</span>
      <div className="step-row">
        <button aria-label={`Less ${label.toLowerCase()}`} onClick={onMinus}>−</button>
        {onTap ? <button className="step-val" onClick={onTap} aria-label={`Type ${label.toLowerCase()}`}>{value}</button> : <span className="step-val">{value}</span>}
        <button aria-label={`More ${label.toLowerCase()}`} onClick={onPlus}>+</button>
      </div>
    </div>
  );
}
