"use client";

// Help me build it (owner, Dec 9): answer a few taps, get a balanced workout (or week) with the coach's notes,
// change anything, then Start now or put it on the calendar. Logic: src/lib/coach.ts.
import Link from "next/link";
import { PickField } from "@/components/FilterSheet";
import { gearPlace, myGear, placeSummary } from "@/lib/places";
import { GearPicker } from "@/components/GearPicker";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import {
  buildPlan, COACH_GOALS, nearParts, countFor, dayName, exerciseById, focusOf, FOCUSES, itemFor, minutes, options, pickItems, tips,
  toWorkoutFromPlan, weekTips, type CoachAnswers, type DayPlan,
} from "@/lib/coach";
import { shortDate, todayKey, addDays } from "@/lib/dates";
import { LEVEL_NAMES, placesOf } from "@/lib/library";
import { partColor } from "@/lib/parts";
import { nextMonday } from "@/lib/programs";
import { update } from "@/lib/store";
import { WARMUPS } from "@/lib/workouts";
import { BODY_PARTS, type BodyPart, type Data } from "@/lib/types";

const lower = (x: string) => x.toLowerCase();

export default function Coach() {
  return (
    <Suspense>
      <Screen tabs={false}>{(d) => <Body d={d} />}</Screen>
    </Suspense>
  );
}

function Body({ d }: { d: Data }) {
  const params = useSearchParams();
  const router = useRouter();
  const places = placesOf(d);
  const realToday = todayKey();
  const pDate = params.get("date");
  const [day, setDay] = useState(pDate && pDate >= realToday ? pDate : realToday);
  const today = day; // the day this workout is for (one build button, owner Dec 10)
  const monday = nextMonday();
  const first = params.get("part") as BodyPart | null;
  const usual = myGear(d);
  const [gearSaved, setGearSaved] = useState(false);
  const [a, setA] = useState<CoachAnswers>(() => ({
    parts: first && BODY_PARTS.includes(first) ? [first] : [], span: params.get("span") === "week" ? "week" : "day", days: 3, start: "today",
    mins: 45, count: null, equipment: usual.equipment, place: usual, max: null, goal: "muscle",
    level: (d.profile?.level ?? 0) as 0 | 1 | 2, warmup: [],
  }));
  const [plan, setPlan] = useState<DayPlan[]>(() => buildPlan(a, today, monday));
  const [seed, setSeed] = useState(0);
  const [saved, setSaved] = useState<string | null>(null);

  const set = (o: Partial<CoachAnswers>) => {
    const next = { ...a, ...o };
    setA(next);
    setPlan(buildPlan(next, today, monday));
    setSaved(null);
  };
  const autoCount = countFor(a.mins, a.goal, a.level);
  const count = a.count ?? autoCount;

  const editDay = (i: number, fn: (p: DayPlan) => DayPlan) => { setPlan((ps) => ps.map((p, j) => (j === i ? fn(p) : p))); setSaved(null); };
  const shuffle = () => {
    const s = seed + 1;
    setSeed(s);
    const seen: string[] = [];
    setPlan((ps) => ps.map((p, i) => { const items = pickItems(p.parts, p.items.length || count, a, s + i, seen); seen.push(...items.map((x) => x.exId)); return { ...p, items }; }));
  };

  const startNow = () => {
    const w = toWorkoutFromPlan(plan[0], a, "in_progress");
    update((dd) => { dd.workouts[w.id] = w; });
    router.push(`/workout/${w.id}`);
  };
  const putOnCalendar = () => {
    const ws = plan.filter((p) => p.items.length).map((p) => toWorkoutFromPlan(p, a, "planned"));
    update((dd) => { for (const w of ws) dd.workouts[w.id] = w; });
    if (a.span === "day") router.push(`/workout/${ws[0].id}`);
    else setSaved(`On your calendar ✓ ${ws.length} workouts`);
  };

  const card = (on: boolean) => ({ display: "flex", flexDirection: "column" as const, alignItems: "flex-start", gap: 2, textAlign: "left" as const, padding: "10px 12px", borderRadius: 12, border: `1px solid ${on ? "var(--accent)" : "var(--border)"}`, background: on ? "var(--accent-soft-bg)" : "var(--tabbar)" });
  const chip = (on: boolean, onClick: () => void, label: React.ReactNode, key?: string) => (
    <button key={key} className={`chip ${on ? "on" : ""}`} aria-pressed={on} onClick={onClick}>{label}</button>
  );
  const ready = a.parts.length > 0;
  const wt = a.span === "week" ? weekTips(plan) : [];

  return (
    <>
      <div className="head">
        <BackButton />
        <div className="grow">
          <h1 className="title">Build a workout</h1>
          <span className="small muted">Tell me what you want to work on. I&apos;ll pick the moves; you can change anything.</span>
          <Link className="link small" style={{ display: "block", marginTop: 4 }} href="/workout/new">Rather pick every exercise yourself? ›</Link>
        </div>
      </div>

      <section className="card">
        <span className="card-title">1. What do you want to work on?</span>
        <PickField label="Body parts" multi placeholder="Tap to pick one or more" value={a.parts} options={BODY_PARTS.map((p) => [p, p])} onChange={(v) => set({ parts: v as BodyPart[] })} />
        <span className="small muted">Pick one or more. {a.parts.length === 1 && a.parts[0] !== "Full body" ? `I'll mix ${FOCUSES[a.parts[0]].join(", ").toLowerCase()}.` : ""}</span>
        {a.parts.length === 1 && <Link className="link small" href={`/workout/browse?part=${encodeURIComponent(a.parts[0])}`}>Or see ready-made {a.parts[0].toLowerCase()} workouts ›</Link>}
      </section>

      <section className="card">
        <span className="card-title">2. When?</span>
        <div className="chips">
          {Array.from({ length: 7 }, (_, i) => addDays(realToday, i)).map((k, i) => chip(a.span === "day" && day === k, () => { setDay(k); const next = { ...a, span: "day" as const }; setA(next); setPlan(buildPlan(next, k, monday)); setSaved(null); },
            i === 0 ? "Today" : i === 1 ? "Tomorrow" : shortDate(k).replace(/,.*$/, "") + " " + Number(k.slice(8)), k))}
          {chip(a.span === "week", () => { setDay(realToday); const next = { ...a, span: "week" as const }; setA(next); setPlan(buildPlan(next, realToday, monday)); setSaved(null); }, "A whole week", "week")}
        </div>
        {a.span === "week" && (
          <>
            <span className="small muted">How many days?</span>
            <div className="chips">{[2, 3, 4, 5, 6].map((n) => chip(a.days === n, () => set({ days: n }), `${n} days`, String(n)))}</div>
            <span className="small muted">Starting</span>
            <div className="chips">
              {chip(a.start === "today", () => set({ start: "today" }), "Today")}
              {chip(a.start === "monday", () => set({ start: "monday" }), `Next Monday (${shortDate(monday).replace(/^\w+, /, "")})`)}
            </div>
          </>
        )}
      </section>

      <section className="card">
        <span className="card-title">3. How long{a.span === "week" ? " each day" : ""}?</span>
        <div className="chips">{[20, 30, 45, 60].map((m) => chip(a.mins === m, () => set({ mins: m, count: null }), `${m} min`, String(m)))}</div>
        <div className="between">
          <span className="small">How many exercises{a.parts.length > 1 ? " in all" : ""}?</span>
          <div className="row" style={{ gap: 8, alignItems: "center" }}>
            <button className="btn tiny" aria-label="Fewer exercises" onClick={() => set({ count: Math.max(1, count - 1) })}>−</button>
            <b style={{ minWidth: 22, textAlign: "center" }}>{count}</b>
            <button className="btn tiny" aria-label="More exercises" onClick={() => set({ count: Math.min(12, count + 1) })}>+</button>
          </div>
        </div>
        <span className="small muted">{a.count === null ? `${autoCount} fit in ${a.mins} min.` : <>You picked {count}. <button className="link small" onClick={() => set({ count: null })}>Use {autoCount} (fits {a.mins} min)</button></>}</span>
      </section>

      <section className="card">
        <span className="card-title">4. Equipment</span>
        <GearPicker items={a.place?.items ?? []} onChange={(items) => { const pl = gearPlace(items, usual.custom); set({ equipment: pl.equipment, place: pl }); setGearSaved(false); }} />
        {(() => {
          const cur = a.place?.items ?? [];
          const same = cur.length === (usual.items ?? []).length && cur.every((x) => usual.items?.includes(x));
          return (
            <button className="btn small block" disabled={same || gearSaved} onClick={() => { update((dd) => { dd.gear = cur; }); setGearSaved(true); }}>
              {gearSaved ? "Saved as my equipment ✓" : same ? "This is your saved equipment" : "Save as my equipment"}
            </button>
          );
        })()}
      </section>

      <section className="card">
        <span className="card-title">5. Heaviest weight you&apos;d use?</span>
        <div className="row" style={{ gap: 12, alignItems: "center" }}>
          <div className="step-row" style={{ width: 170 }}>
            <button aria-label="Less weight" onClick={() => set({ max: a.max === null ? null : a.max <= 5 ? null : a.max - 5 })}>−</button>
            <span className="step-val">{a.max === null ? "No limit" : `${a.max} lb`}</span>
            <button aria-label="More weight" onClick={() => set({ max: (a.max ?? 0) + 5 })}>+</button>
          </div>
          {a.max !== null && <button className="link small" onClick={() => set({ max: null })}>No limit</button>}
        </div>
        <span className="small muted">I won&apos;t suggest more than this.</span>
      </section>

      <section className="card">
        <span className="card-title">6. What&apos;s it for?</span>
        <div className="stack-sm">
          {COACH_GOALS.map((g) => (
            <button key={g.key} style={card(a.goal === g.key)} aria-pressed={a.goal === g.key} onClick={() => set({ goal: g.key, count: null })}>
              <b style={{ fontSize: 14.5 }}>{g.name}</b><span className="small muted">{g.line}</span>
            </button>
          ))}
        </div>
        <div className="seg full" role="group" aria-label="Your level">
          {LEVEL_NAMES.map((n, i) => <button key={n} className={a.level === i ? "on" : ""} aria-pressed={a.level === i} onClick={() => set({ level: i as 0 | 1 | 2 })}>{n}</button>)}
        </div>
      </section>

      <section className="card">
        <span className="card-title">7. Warm-up?</span>
        <PickField label="Warm-up" multi emptyLabel="None" value={a.warmup} options={WARMUPS.map((x) => [x.name, x.name])} onChange={(v) => set({ warmup: v })} />
        <span className="small muted">{a.warmup.length ? a.warmup.map((n) => WARMUPS.find((x) => x.name === n)!.details).join(" · ") : "Skip it, or add one later on the workout screen."}</span>
      </section>

      {!ready ? (
        <div className="panel small muted">Pick at least one body part above and your {a.span === "day" ? "workout" : "week"} builds here.</div>
      ) : (
        <section className="stack-sm" aria-live="polite">
          <div className="between">
            <span className="h2">{a.span === "day" ? "Your workout" : "Your week"}</span>
            <button className="btn tiny" onClick={shuffle}>⟳ Different moves</button>
          </div>
          {wt.map((t) => <div key={t} className="panel small" style={{ color: "var(--warn)" }}>💡 {t}</div>)}
          {plan.map((p, i) => <DayCard key={p.date + i} p={p} a={a} week={a.span === "week"} onChange={(fn) => editDay(i, fn)} />)}

          {a.span === "day" ? (
            <div className="row" style={{ gap: 10 }}>
              {day === realToday ? (
                <>
                  <button className="btn grow" onClick={putOnCalendar} disabled={!plan[0]?.items.length}>Save for later</button>
                  <button className="btn primary grow big" onClick={startNow} disabled={!plan[0]?.items.length}>Start now</button>
                </>
              ) : (
                <button className="btn primary grow big" onClick={putOnCalendar} disabled={!plan[0]?.items.length}>Plan for {shortDate(day)}</button>
              )}
            </div>
          ) : (
            <>
              <button className="btn primary block" onClick={putOnCalendar} disabled={!!saved}>{saved ?? "Put my week on the calendar"}</button>
              {saved && <Link className="link" href="/progress" style={{ alignSelf: "flex-start" }}>See it on the calendar ›</Link>}
            </>
          )}
          <span className="small faint">Everything stays changeable: open any day to edit sets, swap moves or add more.</span>
        </section>
      )}
    </>
  );
}

function DayCard({ p, a, week, onChange }: { p: DayPlan; a: CoachAnswers; week: boolean; onChange: (fn: (p: DayPlan) => DayPlan) => void }) {
  const [open, setOpen] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const notes = tips(p.items, p.parts, a);
  const color = partColor(p.parts[0]);
  const used = new Set(p.items.map((it) => it.exId));

  const add = (id: string) => onChange((x) => ({ ...x, items: [...x.items, itemFor(exerciseById(id), a)] }));
  const swap = (i: number) => {
    const e = exerciseById(p.items[i].exId);
    const same = options(e.body_part, focusOf(e), a).filter((o) => !used.has(o.id));
    const any = options(e.body_part, null, a).filter((o) => !used.has(o.id));
    const next = same[0] ?? any[0];
    if (next) onChange((x) => ({ ...x, items: x.items.map((it, j) => (j === i ? itemFor(next, a) : it)) }));
  };
  const remove = (i: number) => onChange((x) => ({ ...x, items: x.items.filter((_, j) => j !== i) }));
  const move = (i: number, by: number) => onChange((x) => {
    const items = x.items.slice();
    const j = i + by;
    if (j < 0 || j >= items.length) return x;
    [items[i], items[j]] = [items[j], items[i]];
    return { ...x, items };
  });
  const setNum = (i: number, k: "sets" | "reps" | "weight", v: string) => onChange((x) => ({
    ...x, items: x.items.map((it, j) => (j !== i ? it : k === "weight" ? { ...it, weight: v } : { ...it, [k]: Math.max(1, Number(v) || 1) })),
  }));

  return (
    <div className="card" style={{ borderLeft: `5px solid ${color}`, gap: 8 }}>
      {week && <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: ".05em", textTransform: "uppercase", color }}>{shortDate(p.date)}</span>}
      <div className="between"><b>{dayName(p.parts)}</b><span className="small muted">{p.items.length} moves · ~{minutes(p.items, a.goal, a.level, a.warmup.length > 0)} min</span></div>

      {notes.map((t) => (
        <div key={t.text} className="panel small" style={{ gap: 6 }}>
          <span>💡 {t.text}</span>
          {t.adds.length > 0 && (
            <div className="chips">
              {t.adds.map((x) => <button key={x.id} className="chip" style={{ height: "auto", minHeight: 34, whiteSpace: "normal", textAlign: "left" }} onClick={() => add(x.id)}>+ {x.label}</button>)}
            </div>
          )}
        </div>
      ))}

      {p.items.length === 0 && <span className="small muted">No moves fit this equipment yet. Change Equipment above, or add one below.</span>}
      {p.items.map((it, i) => {
        const e = exerciseById(it.exId);
        const c = partColor(e.body_part);
        return (
          <div key={it.exId + i} className="stack-sm" style={{ borderTop: i ? "1px solid var(--border)" : undefined, paddingTop: i ? 8 : 0 }}>
            <div className="row" style={{ gap: 8, alignItems: "center" }}>
              <span aria-hidden style={{ width: 8, height: 8, borderRadius: 4, background: c, flex: "none" }} />
              <button className="grow" style={{ textAlign: "left", minWidth: 0, background: "none", border: 0, padding: 0, color: "inherit" }} onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
                <span style={{ display: "block", fontWeight: 600 }}>{e.name}</span>
                <span className="small muted">
                  <span style={{ color: c }}>{focusOf(e)}</span> · {it.sets} × {it.timed ? `${it.reps} s` : it.reps}{it.weight ? ` · ${it.weight} lb` : ""}
                </span>
              </button>
              <button className="btn tiny" aria-label={`Swap ${e.name}`} onClick={() => swap(i)}>⇄</button>
              <button className="btn tiny" aria-label={`Remove ${e.name}`} onClick={() => remove(i)}>✕</button>
            </div>
            {open === i && (
              <div className="panel" style={{ gap: 8 }}>
                <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
                  <label className="small">Sets <input type="number" inputMode="numeric" value={it.sets} style={{ width: 64 }} onChange={(ev) => setNum(i, "sets", ev.target.value)} /></label>
                  <label className="small">{it.timed ? "Seconds" : "Reps"} <input type="number" inputMode="numeric" value={it.reps} style={{ width: 64 }} onChange={(ev) => setNum(i, "reps", ev.target.value)} /></label>
                  {!it.timed && <label className="small">lb <input type="text" inputMode="decimal" value={it.weight} placeholder="body" style={{ width: 72 }} onChange={(ev) => setNum(i, "weight", ev.target.value)} /></label>}
                </div>
                <div className="row" style={{ gap: 8 }}>
                  <button className="btn tiny" onClick={() => move(i, -1)} disabled={i === 0}>↑ Earlier</button>
                  <button className="btn tiny" onClick={() => move(i, 1)} disabled={i === p.items.length - 1}>↓ Later</button>
                  <Link className="link small" href={`/exercises/${e.id}`}>How to do it ›</Link>
                </div>
              </div>
            )}
          </div>
        );
      })}

      {!adding ? (
        <button className="btn tiny" style={{ alignSelf: "flex-start" }} onClick={() => setAdding(true)}>+ Add a move</button>
      ) : (
        <div className="panel" style={{ gap: 8 }}>
          <div className="between"><b className="small">Add a move</b><button className="link small" onClick={() => setAdding(false)}>Done</button></div>
          {[...p.parts, ...p.parts.flatMap(nearParts).filter((np) => !p.parts.includes(np))].map((part) => (
            <div key={part} className="stack-sm">
              {FOCUSES[part].map((f) => {
                const opts = options(part, f, a).filter((o) => !used.has(o.id));
                if (!opts.length) return null;
                const have = p.items.filter((it) => focusOf(exerciseById(it.exId)) === f && exerciseById(it.exId).body_part === part).length;
                return (
                  <div key={f} className="stack-sm">
                    <span className="small" style={{ color: partColor(part) }}>{part}{p.parts.includes(part) ? "" : ` (goes with ${lower(p.parts[0])})`} · {f}{have ? ` (you have ${have})` : " (none yet)"}</span>
                    <div className="chips">
                      {opts.map((o) => <button key={o.id} className="chip" onClick={() => onChange((x) => ({ ...x, items: [...x.items, itemFor(o, a)] }))}>+ {o.name}</button>)}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
