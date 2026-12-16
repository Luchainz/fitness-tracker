"use client";

import { myRoutines } from "@/lib/mine";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { newPartner } from "@/lib/together";
import { Suspense, useEffect, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { ExerciseControls, REST_OPTIONS, restText } from "@/components/ExerciseControls";
import { ExerciseChecklist, type Checked } from "@/components/ExerciseChecklist";
import { DayPlanner, RestWarning, type DayPlan } from "@/components/RepeatSheet";
import { applyPlan, copyToDays, repeatDays } from "@/lib/repeat";
import { defaultFit } from "@/lib/library";
import { SaveRoutine } from "@/components/SaveRoutine";
import { addDays, duration, shortDate, todayKey } from "@/lib/dates";
import { getData, uid, update } from "@/lib/store";
import { BAG_EVENT, bagBlocks } from "@/lib/queue";
import { keepNamed, NameSheet } from "@/components/SavedMenu";
import { WhenRow } from "@/components/WhenRow";
import { BookmarkIcon } from "@/components/LibraryCards";
import { autoCooldown, autoWarmup, cooldownsFor, warmupsFor } from "@/lib/sections";
import { BODY_PARTS, KINDS_OF_DAY, type Block, type BlockPart, type Data, type Extra, type Workout, type WorkoutExercise } from "@/lib/types";
import { FoldChevron, useFolds } from "@/components/Fold";
import { AddEx, RepeatTimes, XIcon } from "@/components/Icons";
import { SectionMenu } from "@/components/RowMenus";
import { ActionMenu, MI } from "@/components/ActionMenu";
import { WatchMoves } from "@/components/WatchMoves";
import type { Line } from "@/lib/library";
import { blockTint } from "@/lib/parts";
import { ExerciseThumb } from "@/components/ExerciseFigure";
import {
  copyBlocks, countExercises, countSets, estimateSeconds, findExercise, lastTime, newWorkoutExercise,
  plugInLabel, STARTER,
} from "@/lib/workouts";

// Build a workout from scratch (3.9; rebuilt Dec 10 by the owner: one plain list, a tick-box picker, + / − for
// sets, reps and weight so the keyboard stays away), with copy exercises from before and Repeat (?from=<workout id>).
export default function NewWorkoutPage() {
  return (
    <Suspense>
      <Screen>{(d) => <Builder d={d} />}</Screen>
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

  // One builder (owner, Dec 10): the workout being built is kept (d.draft), so + anywhere in the app adds to it and
  // you can leave and come back. Repeat / Use as base / Train together start a fresh one.
  const fresh = !!(repeatOf || buddy);
  const saved = fresh ? undefined : getData().draft;
  const src = repeatOf ?? saved;
  const [date, setDate] = useState(params.get("date") || (saved?.date && saved.date >= todayKey() ? saved.date : todayKey()));
  const [name, setName] = useState(src?.name ?? "");
  const [kind, setKind] = useState(src?.kind && KINDS_OF_DAY.includes(src.kind) ? src.kind : src?.kind ? "__custom" : "");
  const [customKind, setCustomKind] = useState(() => (src && src.kind && !KINDS_OF_DAY.includes(src.kind) ? src.kind : ""));
  const [extras, setExtras] = useState<Extra[]>(() => (fresh ? [] : saved?.extras ?? []));
  const [fromSheet, setFromSheet] = useState(false);
  // Warm-up and cool-down are added for you (owner, Dec 15), matched to what you picked; swap or remove either.
  const [noWarm, setNoWarm] = useState(!!saved?.noWarmup);
  const [noCool, setNoCool] = useState(!!saved?.noCooldown);
  const folds = useFolds("builder"); // every part starts folded, same as everywhere (owner, Dec 15)
  const [blocks, setBlocks] = useState<Block[]>(() => {
    if (fromWorkout) return copyBlocks(fromWorkout.blocks, plugInLabel(fromWorkout));
    if (baseRoutine) return copyBlocks(baseRoutine.blocks, params.get("edit") ? undefined : baseRoutine.name);
    // The saved draft, then exercises added with + since (lib/queue bagBlocks: paired picks become supersets).
    return fresh ? structuredClone(saved?.blocks ?? []) : bagBlocks(getData(), saved?.blocks ?? []);
  });
  const editId = params.get("edit") && baseRoutine ? baseRoutine.id : undefined; // changing one of your workouts
  const [savingRoutine, setSavingRoutine] = useState(!!editId);
  const [kept, setKept] = useState<string | null>(null); // saved with the bookmark (owner, Dec 15)
  const [naming, setNaming] = useState(false); // saving asks for a name (owner, Dec 15)
  const [picking, setPicking] = useState(false);
  const [asking, setAsking] = useState(false); // the one-line "Add exercise" asks what kind first
  // Came in with moves already (the bag, a routine, a repeat): step 1 asked nothing new, so it hides (owner, Dec 15).
  const [cameWithMoves] = useState(() => blocks.some((b) => b.exercises.length > 0));
  // One builder (owner, Dec 15 cleanup): a new build starts by picking exercises (Build my own), never here. This
  // page only opens with moves already in it (the bag, a copy, editing one of yours).
  useEffect(() => { if (!cameWithMoves && !baseRoutine && !fromWorkout && !buddy) router.replace("/workout/categories"); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Step 1 (owner, Dec 12): what you're working on and how you count it, set once; every move you pick starts there.
  const [focus, setFocus] = useState<BlockPart | "">(() => (blocks[0]?.part ?? ""));
  const [style, setStyleState] = useState<Style>(() => (typeof window !== "undefined" && (localStorage.getItem("giddit:build-style") as Style)) || "muscle");
  const setStyle = (v: Style) => { setStyleState(v); try { localStorage.setItem("giddit:build-style", v); } catch {} };
  const pickFocus = (p: BlockPart) => { setFocus(p); if (!kind) setKind(FOCUS_KIND[p] ?? ""); };
  // ⛓ Superset: tap two moves to pair them.
  const [pairing, setPairing] = useState<string | null | false>(false);
  const [editEx, setEditEx] = useState<string | null>(null);

  // The gym bag can take moves out (or empty it) while you're here: show what's left.
  useEffect(() => {
    if (buddy) return;
    const reload = () => {
      const dr = getData().draft;
      setBlocks(structuredClone(dr?.blocks ?? []));
      setExtras(dr?.extras ?? []);
      if (!dr) { setName(""); setKind(""); setCustomKind(""); }
    };
    window.addEventListener(BAG_EVENT, reload);
    return () => window.removeEventListener(BAG_EVENT, reload);
  }, [buddy]);

  useEffect(() => {
    if (!fresh && getData().picks.length) update((dd) => { dd.picks = []; delete dd.queueRounds; delete dd.pickPairs; });
  }, [fresh]);

  const today = todayKey();
  const finalKind = kind === "__custom" ? customKind.trim() : kind;
  // Keep the draft as you build (not for Train together, which belongs to that one session).
  useEffect(() => {
    if (buddy) return;
    const empty = !blocks.some((b) => b.exercises.length) && !name.trim() && !extras.length;
    update((dd) => { if (empty) delete dd.draft; else dd.draft = { name, kind: finalKind, date, blocks, extras, noWarmup: noWarm || undefined, noCooldown: noCool || undefined }; });
  }, [blocks, name, finalKind, date, extras, buddy, noWarm, noCool]);
  const parts = blocks.filter((b) => b.exercises.length).map((b) => b.part as string);
  const partsKey = parts.join(",");
  useEffect(() => {
    if (!partsKey || repeatOf) return;
    const ps = partsKey.split(",");
    setExtras((xs) => {
      let out = xs;
      // Keep a warm-up you chose; refresh one we picked (marked auto) when the parts change.
      const w = out.find((x) => x.where === "warmup");
      if (!noWarm && (!w || w.auto)) { const a = autoWarmup(ps); if (!w || w.name !== a.name) out = [...out.filter((x) => x.where !== "warmup"), { uid: uid(), ...a, where: "warmup", done: false, auto: true }]; }
      const c = out.find((x) => x.where === "after");
      if (!noCool && (!c || c.auto)) { const a = autoCooldown(ps); if (!c || c.details !== a.details) out = [...out.filter((x) => x.where !== "after"), { uid: uid(), ...a, where: "after", done: false, auto: true }]; }
      return out;
    });
  }, [partsKey, noWarm, noCool, repeatOf]);
  const extraRow = (where: Extra["where"]) => {
    const x = extras.find((e) => e.where === where);
    const off = where === "warmup" ? noWarm : noCool;
    const setOff = where === "warmup" ? setNoWarm : setNoCool;
    const word = where === "warmup" ? "Warm-up" : "Cool-down";
    if (!parts.length) return null;
    if (!x || off) return <button className="link small" style={{ alignSelf: "flex-start" }} onClick={() => setOff(false)}>+ Add a {word.toLowerCase()}</button>;
    const list = where === "warmup" ? warmupsFor(parts) : cooldownsFor(parts); // matched to the body parts (owner, Dec 15)
    const next = list[(list.findIndex((l) => l.name === x.name) + 1) % list.length];
    // The same card as a part (owner, Dec 15): number, name, one ⋯ (Swap / Remove). Columns line up with the parts.
    const nParts = blocks.filter((b) => b.exercises.length).length;
    return (
      <section className="sec-card live closed" aria-label={word}>
        <div className="sec-head">
          <span className="row sec-toggle">
            <span className="sec-n">{where === "warmup" ? 1 : nParts + 2}</span>
            <span className="sec-titles"><h3>{word}</h3><small>{x.name} · {x.details.split(" · ")[0]}</small></span>
            <span className="oc-space" aria-hidden />
          </span>
          <span className="rb-space" aria-hidden />
          <ActionMenu label={word} top={[{ icon: MI.swap, label: "Swap", onClick: () => { setExtras((xs) => xs.map((e) => (e.uid === x.uid ? { ...e, ...next, auto: false } : e))); return `Now ${next.name} ✓`; } }]}
            groups={[[{ icon: MI.remove, label: `Remove ${word.toLowerCase()}`, onClick: () => { setOff(true); setExtras((xs) => xs.filter((e) => e.where !== where)); } }]]} />
        </div>
      </section>
    );
  };
  const discard = () => { setBlocks([]); setNoWarm(false); setNoCool(false); setName(""); setKind(""); setCustomKind(""); setExtras([]); update((dd) => { delete dd.draft; dd.picks = []; delete dd.pickPairs; }); };
  // ⟳ on a section: sets for every move in it (3 → 4 → 5 → 1 → 2).
  const moveBlock = (buid: string, dir: -1 | 1) => setBlocks((bs) => {
    const out = [...bs]; const i = out.findIndex((x) => x.uid === buid); const j = i + dir;
    if (i < 0 || j < 0 || j >= out.length) return bs;
    [out[i], out[j]] = [out[j], out[i]]; return out;
  });
  const [watchB, setWatchB] = useState<{ title: string; lines: Line[] } | null>(null);
  const cycleSets = (buid: string) => setBlock(buid, (b) => {
    const n = Math.max(...b.exercises.map((e) => e.sets.length));
    const next = n >= 5 ? 1 : n + 1;
    return { ...b, exercises: b.exercises.map((e) => ({ ...e, sets: Array.from({ length: next }, (_, i) => ({ ...(e.sets[i] ?? e.sets[e.sets.length - 1] ?? { target: 10, weight: "" }), done: false })) })) };
  });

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
        let b = out.find((x) => x.part === c.part && !x.from);
        if (!b) { b = { uid: uid(), part: c.part, exercises: [] }; out.push(b); }
        b.exercises.push(withStyle(withLast(newWorkoutExercise(c, { hiit: c.part === "HIIT" })), c.part === "HIIT" ? null : style));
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
  // Pair two picked moves as a superset: the second moves right after the first, each keeps its own sets and reps.
  const pairTap = (euid: string) => {
    if (!pairing) { setPairing(euid); return; }
    if (pairing === euid) { setPairing(null); return; }
    const first = pairing;
    setBlocks((bs) => {
      const out = bs.map((b) => ({ ...b, exercises: [...b.exercises] }));
      const ai = out.findIndex((b) => b.exercises.some((e) => e.uid === first));
      const bi = out.findIndex((b) => b.exercises.some((e) => e.uid === euid));
      if (ai < 0 || bi < 0) return bs;
      const second = out[bi].exercises.find((e) => e.uid === euid)!;
      out[bi].exercises = out[bi].exercises.filter((e) => e.uid !== euid);
      const list = out[ai].exercises;
      const at = list.findIndex((e) => e.uid === first);
      const a = list[at];
      const used = new Set(out.flatMap((b) => b.exercises.map((e) => e.superset)).filter(Boolean) as string[]);
      const letter = a.superset ?? ("ABCDEFGHIJKLMNOP".split("").find((l) => !used.has(l)) ?? "Z");
      list[at] = { ...a, superset: letter };
      let end = at + 1;
      while (end < list.length && list[end].superset === letter) end++;
      list.splice(end, 0, { ...second, superset: letter });
      return out.filter((b) => b.exercises.length);
    });
    setPairing(false);
  };
  const unpair = (buid: string, e: WorkoutExercise) => setBlock(buid, (b) => {
    const ex = b.exercises.map((x) => (x.uid === e.uid ? { ...x, superset: undefined } : x));
    const left = ex.filter((x) => x.superset === e.superset);
    return { ...b, exercises: left.length === 1 ? ex.map((x) => (x.uid === left[0].uid ? { ...x, superset: undefined } : x)) : ex };
  });
  // One day picker (owner, Dec 15 walkthrough): the week strip, with the day it's for already ticked. Tap more days
  // to extend it; the first workout day ticked is when it starts.
  const [dayPlan, setDayPlan] = useState<DayPlan>(() => ({ [date]: "this" }));
  const [laterPick, setLaterPick] = useState(false);
  const pickDays = (p: DayPlan) => {
    setDayPlan(p);
    const first = Object.keys(p).filter((k) => p[k] === "this").sort()[0];
    if (first) setDate(first);
  };
  useEffect(() => { if (params.get("extend") === "1") setTimeout(() => document.getElementById("extend")?.scrollIntoView({ behavior: "smooth", block: "start" }), 400); }, [params]);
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
  const later = Object.fromEntries(Object.entries(dayPlan).filter(([k]) => k !== date)) as DayPlan;
  const stripDays = (() => {
    const t = todayKey();
    const ks = Array.from({ length: 7 }, (_, i) => addDays(t, i));
    for (const k of [date, ...Object.keys(dayPlan)]) if (k >= t && !ks.includes(k)) ks.push(k);
    return ks.sort();
  })();
  const nMore = Object.keys(later).length;

  const save = (start: boolean, day = date, ask = false, more: string[] = []) => {
    const id = uid();
    update((dd) => {
      dd.workouts[id] = {
        id, name: name.trim() || (finalKind ? finalKind : "Workout"), kind: finalKind, date: day, status: start ? "in_progress" : "planned", routineId: baseRoutine?.id,
        createdAt: Date.now(), elapsedMs: 0, startedAt: start ? Date.now() : undefined, runningSince: start ? Date.now() : undefined,
        blocks: blocks.filter((b) => b.exercises.length).map((b) => (buddy ? { ...b, partner: newPartner(b, buddy) } : b)), extras, note: "",
        withFriend: buddy,
      };
      const later = Object.fromEntries(Object.entries(dayPlan).filter(([k]) => k !== day));
      if (Object.keys(later).length) applyPlan(dd, { ...dd.workouts[id], status: "planned" }, later, "same", defaultFit(dd));
      copyToDays(dd, id, more);
      delete dd.draft;
      dd.picks = [];
      delete dd.pickPairs;
    });
    // Planned for a day: back to Home, where the week shows it (owner, Dec 10: the next screen should make sense).
    router.replace(start ? `/workout/${id}` : ask && !more.length ? `/workout/${id}?repeat=1` : "/");
  };

  return (
    <>
      <div className="head build-head">
        <BackButton />
        <div className="grow stack-sm">
          <span className="label">{fromWorkout ? "REPEAT A DAY" : baseRoutine ? `FROM MY ROUTINE · ${baseRoutine.name.toUpperCase()}` : "BUILD A WORKOUT"}</span>
          <input className="input" style={{ fontFamily: "var(--font-head)", fontSize: 20, fontWeight: 600, height: 48 }} placeholder="Name this workout" value={name} onChange={(e) => setName(e.target.value)} aria-label="Workout name" />
        </div>
      </div>

      {buddy && (
        <div className="card friend" style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <span className="tag blue">{buddy.name.toUpperCase()}</span>
          <span className="small grow">Training together: each section saves {buddy.name}&apos;s weight and reps next to yours, and puts it on their calendar when you finish.</span>
        </div>
      )}

      {/* Build in 3 steps (owner, Dec 12): what you're working on, pick the moves, then set them. Nothing extra
          shows until you tap it, and Giddit can help from the header at any point. */}
      {!cameWithMoves && (
      <section className="card plan-step">
        <span className="plan-n">1</span>
        <b>What do you want to work on today?</b>
        <div className="chips">
          {[...BODY_PARTS, "HIIT" as const].map((p) => (
            <button key={p} className={`chip ${focus === p ? "on" : ""}`} aria-pressed={focus === p} onClick={() => pickFocus(p)}>{p}</button>
          ))}
        </div>
        {focus !== "HIIT" && (
          <>
            <div className="seg plan-seg" role="group" aria-label="Count">
              {STYLES.map((x) => <button key={x.id} className={style === x.id ? "on" : ""} aria-pressed={style === x.id} onClick={() => setStyle(x.id)}>{x.label}</button>)}
            </div>
          </>
        )}
        <button className="link small" style={{ alignSelf: "flex-start" }} onClick={() => setFromSheet(true)}>Or start from one of yours</button>
      </section>
      )}

      {/* ONE line (owner, Dec 15: "just taking up one single spot … did you want to add an exercise? … what kind?").
          New builds already said what kind in step 1, so it opens the list; otherwise it asks first. */}
      {!cameWithMoves && focus ? (
        <button className="sec-add add-ex-row" onClick={() => setPicking(true)}><AddEx /></button>
      ) : !cameWithMoves ? null : !asking ? (
        <button className="sec-add add-ex-row" aria-expanded={false} onClick={() => setAsking(true)}><AddEx /></button>
      ) : (
        <section className="card add-ask" aria-label="Add exercise">
          <div className="between"><b>What kind?</b><button className="icon-btn sm" aria-label="Close" onClick={() => setAsking(false)}><XIcon size={16} /></button></div>
          <div className="seg plan-seg sm" role="group" aria-label="Count new exercises">
            {STYLES.map((x) => <button key={x.id} className={style === x.id ? "on" : ""} aria-pressed={style === x.id} onClick={() => setStyle(x.id)}>{x.label}</button>)}
          </div>
          <div className="chips">
            {[...BODY_PARTS, "HIIT" as const].map((p) => (
              <button key={p} className={`chip ${focus === p ? "on" : ""}`} aria-pressed={focus === p} onClick={() => pickFocus(p)}>{p}</button>
            ))}
          </div>
          <button className="btn primary block" onClick={() => { setAsking(false); setPicking(true); }}>{focus ? `Show ${focus.toLowerCase()} exercises` : "Show exercises"}</button>
          <button className="link small" style={{ alignSelf: "flex-start" }} onClick={() => { setAsking(false); setFromSheet(true); }}>Or start from one of yours</button>
        </section>
      )}

      {nEx > 0 && (
        <div className="build-step3">
          <div className="row" style={{ gap: 10, alignItems: "center" }}>
            <span className="plan-n static">{cameWithMoves ? 1 : 2}</span>
            <b className="grow">Set it</b>
            {/* Superset starts from a part's ⋯ (one way, Dec 15); this only ends pairing. */}
            {pairing !== false && <button className="btn tiny primary" onClick={() => setPairing(false)}>Done pairing</button>}
          </div>
          {pairing !== false && <span className="small muted">{pairing ? "Now tap the exercise to pair it with." : "Tap two exercises to do them back to back."}</span>}
        </div>
      )}
      {extraRow("warmup")}

      <section className="stack-sm">
        {blocks.filter((b) => b.exercises.length).map((b, bi) => {
          const hiit = b.part === "HIIT";
          const open = folds.isOpen(b.uid);
          const sets = Math.max(...b.exercises.map((e) => e.sets.length));
          return (
            <div key={b.uid} className={`sec-card live tinted ${open ? "" : "closed"}`} style={{ "--tint": blockTint(b), animationDelay: `${bi * 60}ms` } as React.CSSProperties}>
              <div className="sec-head">
                <button className="row sec-toggle" style={{ gap: 12, alignItems: "center" }} onClick={() => folds.toggle(b.uid)} aria-expanded={open}>
                  <span className="sec-n" style={{ background: blockTint(b), color: "#0b0b0b" }}>{bi + (extras.some((x) => x.where === "warmup") && !noWarm ? 2 : 1)}</span>
                  <span className="sec-titles"><h3>{b.from === "Run" ? "Run" : b.part}</h3><small className="num">{b.from && b.from !== "Run" ? `${b.from} · ` : ""}{b.exercises.length} exercise{b.exercises.length === 1 ? "" : "s"} · about {Math.max(1, Math.round(estimateSeconds([b]) / 60))} min</small></span>
                  <FoldChevron open={open} />
                </button>
                <button className={`repeat-badge ${sets > 1 ? "" : "one"}`} style={{ background: "none", border: 0 }} onClick={() => cycleSets(b.uid)} aria-label={`${sets} sets each. Tap to change`}>
                  <span key={sets} className="spin-in"><RepeatTimes n={sets} size={26} /></span><span className="repeat-word">{sets === 1 ? "set" : "sets"}</span>
                </button>
                {/* The same ⋯ as everywhere (owner, Dec 15). */}
                <SectionMenu label={b.part} rounds={sets}
                  onAddMove={() => setPicking(true)}
                  onWatch={() => setWatchB({ title: b.part, lines: b.exercises.map((e): Line => ({ name: e.name, extra: "", amount: "", text: "", reps: e.sets[0]?.target ?? 10, secs: e.kind === "timed" ? e.sets[0]?.target ?? 30 : null })) })}
                  onEdit={() => { if (!open) folds.toggle(b.uid); setEditEx(b.exercises[0]?.uid ?? null); }}
                  onRounds={(n) => setBlock(b.uid, (bb) => ({ ...bb, exercises: bb.exercises.map((e) => ({ ...e, sets: Array.from({ length: n }, (_, i) => ({ ...(e.sets[i] ?? e.sets[e.sets.length - 1] ?? { target: 10, weight: "" }), done: false })) })) }))}
                  onSuperset={b.exercises.length > 1 ? () => { if (!open) folds.toggle(b.uid); setPairing(null); } : undefined}
                  onUp={bi > 0 ? () => moveBlock(b.uid, -1) : undefined}
                  onDown={bi < blocks.filter((x) => x.exercises.length).length - 1 ? () => moveBlock(b.uid, 1) : undefined}
                  onRemove={() => setBlocks((bs) => { setUndoBlocks({ text: `${b.part} removed`, blocks: bs }); return bs.filter((x) => x.uid !== b.uid); })} />
              </div>
              {open && <div className="sec-body">
              {b.exercises.map((e, ei) => {
                const next = b.exercises[ei + 1];
                const inPair = !!e.superset && b.exercises.filter((x) => x.superset === e.superset).length > 1;
                const open = editEx === e.uid;
                return (
                  <div key={e.uid} className="ex-card">
                    <div className={`ex-head tap ${pairing === e.uid ? "picked" : ""}`} role="button" tabIndex={0}
                      onClick={(ev) => { if ((ev.target as HTMLElement).closest("a")) return; if (pairing !== false) pairTap(e.uid); else setEditEx(open ? null : e.uid); }}>
                      {!e.exerciseId.startsWith("move:") && (
                        <Link href={`/exercises/${encodeURIComponent(e.exerciseId)}`} aria-label={`How to do ${e.name}`} style={{ flex: "none" }}>
                          <ExerciseThumb id={e.exerciseId} size={48} equipment={e.equipment} />
                        </Link>
                      )}
                      <div className="grow" style={{ minWidth: 0 }}>
                        <div className="ex-name">{e.name}</div>
                        <div className="small muted num">{setsLine(e)}{inPair ? ` · ⛓ Superset ${e.superset}` : ""}</div>
                      </div>
                      {pairing === false && <span className="open-ic" aria-hidden>{open ? "−" : "+"}</span>}
                    </div>
                    {open && pairing === false && <BuilderControls e={e} hiit={hiit} last={lastWeight(e.exerciseId)} onChange={(fn) => setEx(b.uid, e.uid, fn)} />}
                    {open && pairing === false && (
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
                          {inPair && <button className="btn tiny" onClick={() => unpair(b.uid, e)}>Unpair</button>}
                          <button className="btn tiny danger" style={{ marginLeft: "auto" }} onClick={() => removeEx(b.uid, e)}>Remove</button>
                        </div>
                        {inPair && <span className="small faint">Do one set of each back to back, then rest.</span>}
                      </div>
                    )}
                  </div>
                );
              })}
              {b.part === "Legs" && b.exercises.length > 0 && <LegDayTip b={b} onAdd={(x) => setBlock(b.uid, (bb) => ({ ...bb, exercises: [...bb.exercises, withLast(newWorkoutExercise(x))] }))} />}
              </div>}
            </div>
          );
        })}
        {extraRow("after")}
        {nEx > 0 && !buddy && <button className="link small" style={{ alignSelf: "flex-end", color: "var(--text-muted)" }} onClick={discard}>Clear and start over</button>}
      </section>
      {fromSheet && <StartFrom d={d} onClose={() => setFromSheet(false)} onPick={(bs, nm, ex) => { setBlocks((cur) => [...cur, ...bs]); if (!name.trim() && nm) setName(nm); if (ex.length) setExtras((cur) => [...cur, ...ex]); setFromSheet(false); }} />}
      {picking && (
        <ExerciseChecklist d={d} start={focus || undefined} have={blocks.flatMap((b) => b.exercises.map((e) => e.exerciseId))}
          onAdd={addChecked} onCopy={(bs) => setBlocks((cur) => [...cur, ...bs])} onClose={() => setPicking(false)} />
      )}
      {watchB && <WatchMoves title={watchB.title} lines={watchB.lines} onClose={() => setWatchB(null)} />}
      {undoBlocks && (
        <div className="undo-bar" role="status">
          <span className="grow">{undoBlocks.text}</span>
          <button className="link" onClick={() => { setBlocks(undoBlocks.blocks); setUndoBlocks(null); }}>Undo</button>
        </div>
      )}

      {/* Extend is a follow-up, not a choice up front (owner, Dec 15): this only shows when you came here to extend. */}
      {nEx > 0 && (params.get("extend") === "1" || nMore > 0) && (
        <section className="card" id="extend" style={{ gap: 10, scrollMarginTop: 16 }}>
          <b>Which days?</b>
          <DayPlanner d={d} from={today} days={stripDays} name={name.trim() || finalKind || "This workout"} plan={dayPlan} onChange={pickDays} fit={defaultFit(d)} />
          {laterPick
            ? <input className="input" type="date" min={today} onChange={(e) => { const k = e.target.value; if (k) { pickDays({ ...dayPlan, [k]: "this" }); setLaterPick(false); } }} aria-label="Pick a later day" />
            : <button className="link small" style={{ alignSelf: "flex-start" }} onClick={() => setLaterPick(true)}>A later date…</button>}
          <RestWarning w={{ date, blocks }} plan={later} />
        </section>
      )}

      <div id="save-routine" />
      {/* Editing one of your workouts keeps its own Save changes; a new one is kept with the bookmark below. */}
      {nEx > 0 && editId && (savingRoutine ? (
        <SaveRoutine name={name.trim() || finalKind} kind={finalKind} blocks={blocks} editId={editId} onClose={() => setSavingRoutine(false)} />
      ) : (
        <button className="btn block" onClick={() => setSavingRoutine(true)}>Save changes</button>
      ))}
      {naming && <NameSheet d={d} suggest={name.trim() || finalKind || "My workout"} onClose={() => setNaming(false)}
        onSave={(nm, col) => { setName(nm); setKept(keepNamed({ name: nm, kind: finalKind, blocks, extras }, nm, col)); setNaming(false); }} />}
      {kept && (
        <Link className="panel small kept-note" href="/saved?tab=mine">
          <BookmarkIcon on size={16} /><span className="grow">Saved to Made by me. Open it any time to change it, start it or put it on your calendar.</span><span className="link">›</span>
        </Link>
      )}

      <div className="bottombar">
        <div className="between small">
          {/* Same words as the bag bar you tapped to get here (owner, Dec 12: two bars, one meaning; only one shows at a time). */}
          <span><b>{nEx} exercise{nEx === 1 ? "" : "s"}</b> · {nSets} set{nSets === 1 ? "" : "s"}{nMore ? <span className="accent"> · +{nMore} day{nMore === 1 ? "" : "s"}</span> : null}</span>
          <span className="muted">{finalKind ? `${finalKind} · ` : ""}{nEx ? `~${duration(est)}` : ""}</span>
        </div>
        <div className="row">
          {date === today && !nMore ? (
            // When? (owner, Dec 15): Now, Pick a day, or Later. Repeating it is asked after a day is picked.
            <WhenRow name={name.trim() || finalKind || "This workout"} disabled={!nEx} kept={!!kept}
              onNow={() => save(true)} onDay={(day, more) => save(false, day, true, more)} onLater={() => setNaming(true)} />
          ) : (
            <button className="btn primary block" disabled={!nEx} onClick={() => save(false)}>
              {date > today ? `Plan for ${shortDate(date)}` : date === today ? "Save" : `Save to ${shortDate(date)}`}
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
/** ↺ Start from… (owner, Dec 10): recent workouts and your routines, added to what you're building. */
function StartFrom({ d, onPick, onClose }: { d: Data; onPick: (blocks: Block[], name: string, extras: Extra[]) => void; onClose: () => void }) {
  const recent = Object.values(d.workouts).filter((w) => w.blocks.some((b) => b.exercises.length)).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt)).slice(0, 8);
  const routines = myRoutines(d).sort((a, b) => (b.lastUsed ?? "").localeCompare(a.lastUsed ?? "") || b.createdAt - a.createdAt);
  const strip = (es: Extra[]) => es.map((x) => ({ ...x, uid: uid(), done: false, skipped: undefined }));
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Start from" onClick={(e) => e.stopPropagation()}>
        <div className="between"><h2 className="h2">Start from…</h2><button className="icon-btn sm" aria-label="Close" onClick={onClose}>✕</button></div>
        {routines.length > 0 && <span className="label">My workouts</span>}
        {routines.map((r) => (
          <button key={r.id} className="pick-row" onClick={() => onPick(copyBlocks(r.blocks).map((b) => ({ ...b, from: undefined })), r.name, [])}>
            <b>{r.name}</b><span className="muted small">{r.blocks.reduce((t, b) => t + b.exercises.length, 0)} exercises</span>
          </button>
        ))}
        {recent.length > 0 && <span className="label">Recent workouts</span>}
        {recent.map((w) => (
          <button key={w.id} className="pick-row" onClick={() => onPick(copyBlocks(w.blocks, plugInLabel(w)), w.name, strip(w.extras))}>
            <b>{w.name || "Workout"}</b><span className="muted small">{shortDate(w.date)} · {countExercises(w)} exercises</span>
          </button>
        ))}
        {!routines.length && !recent.length && <span className="small muted">Nothing yet. Finish a workout or keep one as yours and it shows up here.</span>}
      </div>
    </div>
  );
}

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
function BuilderControls({ e, hiit, last, onChange }: {
  e: WorkoutExercise; hiit: boolean; last: string | null;
  onChange: (fn: (e: WorkoutExercise) => WorkoutExercise) => void;
}) {
  const same = e.sets.every((s) => s.weight.trim() === last);
  return (
    <div className="stack-sm" style={{ gap: 8 }}>
      <ExerciseControls e={e} hiit={hiit} onChange={onChange} />
      {!hiit && last && !same && (
        <button className="chip sm" style={{ alignSelf: "flex-start" }} onClick={() => onChange((x) => ({ ...x, sets: x.sets.map((s) => ({ ...s, weight: last })) }))}>
          Last time: {/^\d/.test(last) ? `${last} lb` : last} · use it
        </button>
      )}
      {!hiit && last && same && <span className="small faint">Same as last time</span>}
    </div>
  );
}

// How a picked move starts (owner, Dec 12): set once in step 1, changed per move with a tap.
type Style = "muscle" | "strength" | "timed";
const STYLES: { id: Style; label: string; about: string; sets: number; target: number }[] = [
  { id: "muscle", label: "Reps", about: "Build muscle: exercises start at 3 sets of 10.", sets: 3, target: 10 },
  { id: "strength", label: "Heavy", about: "Get stronger: exercises start at 5 sets of 5, heavier weight.", sets: 5, target: 5 },
  { id: "timed", label: "Timed", about: "On the clock: exercises start at 3 rounds of 40 seconds.", sets: 3, target: 40 },
];
const FOCUS_KIND: Partial<Record<BlockPart, string>> = {
  Chest: "Push day", Back: "Pull day", Shoulders: "Upper body", Arms: "Arms", Legs: "Leg day", Glutes: "Glutes",
  Core: "Core", "Full body": "Full body", HIIT: "HIIT",
};
function withStyle(e: WorkoutExercise, style: Style | null): WorkoutExercise {
  if (!style) return e;
  const st = STYLES.find((x) => x.id === style)!;
  if (style !== "timed" && e.kind === "timed") return e; // planks and holds stay on the clock
  const base = e.sets[0] ?? { done: false, target: 10, weight: "" };
  return { ...e, kind: style === "timed" ? "timed" : "reps", sets: Array.from({ length: st.sets }, () => ({ ...base, done: false, target: st.target })) };
}
function setsLine(e: WorkoutExercise): string {
  const n = e.sets.length, t = e.sets[0]?.target ?? 0;
  const w = e.sets[0]?.weight?.trim();
  return `${n} × ${t}${e.kind === "timed" ? " sec" : ""}${w ? ` · ${/^\d/.test(w) ? `${w} lb` : w}` : ""}${e.perSide ? " each side" : ""}`;
}
