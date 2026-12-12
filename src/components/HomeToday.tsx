"use client";

// Home's day view (Master UI, Dec 12). The week strip is a time machine: today shows the live command center (the
// dark Today's Workout hero, Fuel & Hydration, the weigh-in strip); a past day turns Home into that day's receipt
// (workout with every set, food and water totals, meals, weight, steps, notes); a future day previews what's planned
// and the food targets. No empty filler: nothing planned on a future day is one quiet line with + Plan.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { mealCatOf, saveLog } from "@/lib/assistant";
import { addDays, duration, shortDate, todayKey, nowHM } from "@/lib/dates";
import { totals } from "@/lib/food";
import { shortenWorkout } from "@/lib/improvise";
import { MOODS, blankEntry } from "@/lib/journal";
import { materialize, occurrences } from "@/lib/routines";
import { uid, update } from "@/lib/store";
import type { Data, Workout } from "@/lib/types";
import { elapsedSeconds, estimateSeconds, workoutsOn } from "@/lib/workouts";
import { LogSheetModal, waterOz, hm } from "./DayLog";
import { latestWeight, setWeight } from "./ProfileSheet";
import { AddToDay } from "./AddToDay";
import { PlayIcon } from "./Icons";

const partsOf = (w: { blocks: Workout["blocks"] }) => [...new Set(w.blocks.map((b) => b.part))];
export const volumeOf = (w: Workout) => Math.round(w.blocks.reduce((t, b) => t + b.exercises.reduce((n, e) => n + e.sets.filter((s) => s.done).reduce((m, s) => m + (Number(s.weight) || 0) * s.target * (e.perSide ? 2 : 1), 0), 0), 0));
const goals = (d: Data) => ({ kcal: d.foodGoal?.kcal ?? 0, protein: d.foodGoal?.protein ?? 0, water: d.waterGoal ?? 100 });

function startNow(id: string) {
  update((x) => { const w = x.workouts[id]; if (w) { w.status = "in_progress"; w.startedAt ??= Date.now(); w.runningSince = Date.now(); } });
}

/** The dark hero: what am I doing today? */
export function TodayHero({ d }: { d: Data }) {
  const router = useRouter();
  const today = todayKey();
  const [express, setExpress] = useState(false);
  const ws = Object.values(d.workouts);
  const live = ws.find((w) => w.status === "in_progress" || w.status === "paused");
  const planned = ws.filter((w) => w.date === today && w.status === "planned").sort((a, b) => a.createdAt - b.createdAt)[0];
  const routine = occurrences(d, today, today)[0];
  const done = ws.filter((w) => w.date === today && w.status === "completed").sort((a, b) => (b.finishedAt ?? 0) - (a.finishedAt ?? 0))[0];

  const xBtn = (
    <button className={`hero-express ${express ? "on" : ""}`} aria-pressed={express} onClick={() => setExpress(!express)}>25-Min Express</button>
  );
  if (live) {
    return (
      <section className="hero-card" aria-label="Today's workout">
        <span className="hero-label">{live.status === "paused" ? "Paused" : "In progress"}</span>
        <h2 className="hero-title">{live.name || "Workout"}</h2>
        <span className="hero-tags">{partsOf(live).join(" · ")} · {duration(elapsedSeconds(live))} so far</span>
        <Link className="hero-cta" href={`/workout/${live.id}`}><PlayIcon size={18} /> Continue</Link>
      </section>
    );
  }
  if (planned) {
    const mins = Math.round(estimateSeconds(planned.blocks, planned.extras) / 60);
    return (
      <section className="hero-card" aria-label="Today's workout">
        <div className="between" style={{ alignItems: "flex-start" }}><span className="hero-label">Today&apos;s workout</span>{mins > 28 && xBtn}</div>
        <Link href={`/workout/${planned.id}`} className="hero-title">{planned.name || "Workout"}</Link>
        <span className="hero-tags">{partsOf(planned).join(" · ")} · ~{express ? Math.min(25, mins) : mins} min</span>
        <button className="hero-cta" onClick={() => { if (express) shortenWorkout(planned.id); startNow(planned.id); router.push(`/workout/${planned.id}`); }}><PlayIcon size={18} /> Start Workout</button>
      </section>
    );
  }
  if (routine) {
    return (
      <section className="hero-card" aria-label="Today's workout">
        <span className="hero-label">Today&apos;s workout</span>
        <h2 className="hero-title">{routine.routine.name}</h2>
        <span className="hero-tags">{partsOf(routine.routine).join(" · ")}</span>
        <button className="hero-cta" onClick={() => { const id = materialize(routine); startNow(id); router.push(`/workout/${id}`); }}><PlayIcon size={18} /> Start Workout</button>
      </section>
    );
  }
  if (done) {
    return (
      <section className="hero-card done" aria-label="Today's workout">
        <span className="hero-label">Done today ✓</span>
        <h2 className="hero-title">{done.name || "Workout"}</h2>
        <span className="hero-tags">{partsOf(done).join(" · ")} · {duration(elapsedSeconds(done))}{volumeOf(done) ? ` · ${volumeOf(done).toLocaleString()} lb` : ""}</span>
        <div className="row" style={{ gap: 8 }}>
          <Link className="hero-ghost grow" href={`/day/${done.id}`}>Summary</Link>
          <Link className="hero-ghost grow" href={`/workout/${done.id}`}>Do this again</Link>
        </div>
      </section>
    );
  }
  // Nothing on today: no card (owner, Dec 12: "get rid of today's pick"). Giddit's card up top covers what to do.
  return null;
}

function Bar({ pct, color, track }: { pct: number; color: string; track?: string }) {
  return <span className="fuel-bar" style={{ background: track }}><i style={{ width: `${Math.max(0, Math.min(1, pct)) * 100}%`, background: color }} /></span>;
}

/** Today's Fuel & Hydration (owner circled it): kcal and protein left, water, +8 oz and Log Next Meal. */
export function FuelCard({ d, date = todayKey() }: { d: Data; date?: string }) {
  const [logging, setLogging] = useState(false);
  const e = d.journal[date];
  const t = totals(e?.meals ?? []);
  const g = goals(d);
  const oz = waterOz(e);
  const addWater = () => update((x) => {
    const j = (x.journal[date] ??= blankEntry(date));
    j.waterOz = waterOz(j) + 8;
    j.waterLog = [...(j.waterLog ?? []), { uid: uid(), oz: 8, time: nowHM() }];
    j.updatedAt = Date.now();
  });
  return (
    <section className="card fuel-card" aria-label="Today's fuel and hydration">
      <div className="between">
        <span className="sec-label">Today&apos;s Fuel &amp; Hydration</span>
        <Link className="sec-link" href="/journal">Journal ›</Link>
      </div>
      <div className="fuel-two">
        <div>
          <b className="num">{g.kcal ? `${Math.max(0, g.kcal - t.kcal).toLocaleString()} kcal left` : `${t.kcal.toLocaleString()} kcal`}</b>
          <Bar pct={g.kcal ? t.kcal / g.kcal : 0} color="var(--text)" />
        </div>
        <div style={{ textAlign: "right" }}>
          <b className="num accent">{g.protein ? `${Math.max(0, g.protein - t.protein)}g Protein left` : `${t.protein}g Protein`}</b>
          <Bar pct={g.protein ? t.protein / g.protein : 0} color="#8cc63f" />
        </div>
      </div>
      {!g.kcal && <Link className="small muted" href="/journal?open=meal">Set a daily calorie &amp; protein goal ›</Link>}
      <div className="between"><span className="muted small" style={{ fontWeight: 600 }}>Water Intake</span><b className="num small">{oz} / {g.water} oz</b></div>
      <Bar pct={oz / g.water} color="var(--water)" track="rgba(59,130,246,.14)" />
      <div className="fuel-btns">
        <button onClick={addWater}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--water)" strokeWidth="2.2" aria-hidden><path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z" /></svg>+8 oz Water</button>
        <button onClick={() => setLogging(true)}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden className="accent"><path d="M7 3v8M5 3v5a2 2 0 004 0V3M7 11v10M17 3c-2 0-3 2.5-3 6s1.5 4 3 4v8" /></svg>Log Next Meal</button>
      </div>
      {logging && <LogSheetModal d={d} k="meal" date={date} onClose={() => setLogging(false)} />}
    </section>
  );
}

/** Weigh-in with ±0.2 steppers, and Journal / 12-week progress. */
export function WeighStrip({ d, href = "/progress", label = "See 12-week progress ›" }: { d: Data; href?: string; label?: string }) {
  const today = todayKey();
  const lb = d.journal[today]?.weight ?? latestWeight(d);
  return (
    <section className="card weigh-strip" aria-label="Weigh-in">
      <button className="step-btn" aria-label="0.2 lb less" onClick={() => setWeight((lb ?? 160) - 0.2)}>−</button>
      <span className="weigh-val"><span className="label">Weigh-in</span><b className="num">{lb ? `${lb.toFixed(1)} lb` : "—"}</b></span>
      <button className="step-btn" aria-label="0.2 lb more" onClick={() => setWeight((lb ?? 160) + 0.2)}>+</button>
      <Link className="sec-link grow" style={{ textAlign: "right" }} href={href}>{label}</Link>
    </section>
  );
}

/** A past day: everything that happened, expandable. */
export function DayReceipt({ d, date, onToday }: { d: Data; date: string; onToday: () => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const e = d.journal[date];
  const ws = workoutsOn(d, date).filter((w) => w.status === "completed" || w.status === "incomplete");
  const t = totals(e?.meals ?? []);
  const oz = waterOz(e);
  const mood = MOODS.find((m) => m.v === e?.mood);
  const notes = e?.noteLog?.length ? e.noteLog : e?.notes?.trim() ? [{ uid: "n", time: "", text: e.notes }] : [];
  const empty = !ws.length && !t.kcal && !oz && !e?.weight && !e?.steps && !notes.length && !(e?.meals.length);
  return (
    <>
      <div className="viewing-bar">
        <span>Viewing <b>{shortDate(date)}</b></span>
        <button className="pill-btn" onClick={onToday}>Jump to Today</button>
      </div>
      {empty && <section className="card"><b>Rest day</b><span className="small muted">Nothing was logged.</span></section>}
      {ws.map((w) => (
        <section key={w.id} className="card receipt">
          <button className="between receipt-head" aria-expanded={open === w.id} onClick={() => setOpen(open === w.id ? null : w.id)}>
            <span><span className="sec-label">{w.status === "completed" ? "Completed workout" : "Incomplete"}</span>
              <b style={{ display: "block", fontSize: 18 }}>{w.name || partsOf(w).join(" & ")}</b>
              <span className="small muted num">{duration(elapsedSeconds(w))}{volumeOf(w) ? ` · ${volumeOf(w).toLocaleString()} lb` : ""} · {partsOf(w).join(" · ")}</span></span>
            <span className="muted" aria-hidden>{open === w.id ? "▴" : "▾"}</span>
          </button>
          {open === w.id && (
            <div className="receipt-sets">
              {w.blocks.flatMap((b) => b.exercises).map((x) => (
                <div key={x.uid} className="receipt-ex">
                  <b>{x.name}</b>
                  <span className="small muted num">{x.sets.filter((s) => s.done).map((s) => `${s.weight ? `${s.weight}×` : ""}${s.target}${x.kind === "timed" ? "s" : ""}`).join(" · ") || "Skipped"}</span>
                </div>
              ))}
              <Link className="link small" href={`/day/${w.id}`}>Full summary ›</Link>
            </div>
          )}
        </section>
      ))}
      {(t.kcal > 0 || oz > 0 || (e?.meals.length ?? 0) > 0) && (
        <section className="card">
          <span className="sec-label">Nutrition &amp; hydration</span>
          <b className="num" style={{ fontSize: 18 }}>{t.kcal.toLocaleString()} cal · {t.protein}g protein · {oz} oz water</b>
          {(e?.meals ?? []).filter((m) => m.text.trim()).map((m) => (
            <div key={m.uid} className="receipt-ex"><span className="small"><span className="num muted">{m.time ? `${hm(m.time)} · ` : ""}</span>{m.text}</span>{m.kcal ? <span className="small muted num">{m.kcal} cal · {m.protein ?? 0}g protein</span> : null}</div>
          ))}
        </section>
      )}
      {(e?.weight || e?.steps || mood || notes.length > 0) && (
        <section className="card">
          <span className="sec-label">Body &amp; notes</span>
          <span className="num">{[e?.weight ? `${e.weight} lb` : "", e?.steps ? `${e.steps.toLocaleString()} steps` : "", mood ? `${mood.e} ${mood.t}` : ""].filter(Boolean).join(" · ")}</span>
          {notes.map((n) => <span key={n.uid} className="small">“{n.text}”</span>)}
          <Link className="link small" href={`/journal?date=${date}`}>Open this day in the Journal ›</Link>
        </section>
      )}
    </>
  );
}

/** A future day: what's planned, and the food targets. */
export function FutureDay({ d, date, onToday }: { d: Data; date: string; onToday: () => void }) {
  const [adding, setAdding] = useState(false);
  const router = useRouter();
  const ws = workoutsOn(d, date).filter((w) => w.status === "planned");
  const rs = occurrences(d, date, date);
  const g = goals(d);
  return (
    <>
      <div className="viewing-bar">
        <span>{date === addDays(todayKey(), 1) ? "Tomorrow" : "Planned"} · <b>{shortDate(date)}</b></span>
        <button className="pill-btn" onClick={onToday}>Jump to Today</button>
      </div>
      {ws.map((w) => (
        <Link key={w.id} href={`/workout/${w.id}`} className="card song-row">
          <span className="song-thumb" aria-hidden>{(w.name || "W")[0]}</span>
          <span className="grow"><b style={{ display: "block" }}>{w.name || "Workout"}</b><span className="small muted">{partsOf(w).join(" · ")} · ~{Math.round(estimateSeconds(w.blocks, w.extras) / 60)} min</span></span>
          <span className="link small">Open ›</span>
        </Link>
      ))}
      {rs.map((o) => (
        <button key={`${o.schedule.id}`} className="card song-row" onClick={() => router.push(`/workout/${materialize(o)}`)}>
          <span className="song-thumb" aria-hidden>{o.routine.name[0]}</span>
          <span className="grow" style={{ textAlign: "left" }}><b style={{ display: "block" }}>{o.routine.name}</b><span className="small muted">My routine · {partsOf(o.routine).join(" · ")}</span></span>
          <span className="link small">Open ›</span>
        </button>
      ))}
      {!ws.length && !rs.length && (
        <div className="between quiet-line"><span className="muted">Rest &amp; recover</span><button className="pill-btn" onClick={() => setAdding(true)}>+ Plan</button></div>
      )}
      {(g.kcal > 0 || g.protein > 0) && (
        <section className="card"><span className="sec-label">Targets</span><b className="num">{g.kcal ? `${g.kcal.toLocaleString()} kcal` : ""}{g.kcal && g.protein ? " · " : ""}{g.protein ? `${g.protein}g protein` : ""} · {g.water} oz water</b></section>
      )}
      {adding && <AddToDay date={date} onClose={() => setAdding(false)} />}
    </>
  );
}

/** This week's meal plan (Dec 12, owner: "if they have a meal plan… I want that on the screen displayed nicely"):
 * each meal with its numbers and a one-tap Log, the shopping list folded away, ⋯ to remove the plan. */
export function MealPlanCard({ d }: { d: Data }) {
  const p = d.mealPlan;
  const [shop, setShop] = useState(false);
  const [sure, setSure] = useState(false);
  if (!p || !p.meals.length) return null;
  const today = d.journal[todayKey()];
  const logged = (items: string) => !!today?.meals.some((m) => m.text === items);
  const kcal = p.meals.reduce((a, m) => a + m.kcal, 0), protein = p.meals.reduce((a, m) => a + m.protein, 0);
  return (
    <section className="card plan-meals" aria-label="Your meal plan">
      <div className="between">
        <span className="sec-label">{p.name || "Your meal plan"} · {p.days} days</span>
        <span className="row" style={{ gap: 12 }}>
        {!sure && <Link className="link small" href="/food/plan">Edit</Link>}
        {sure
          ? <span className="row" style={{ gap: 6 }}><button className="btn tiny" onClick={() => setSure(false)}>Keep</button><button className="btn tiny danger" onClick={() => update((x) => { delete x.mealPlan; })}>Remove</button></span>
          : <button className="link small" onClick={() => setSure(true)}>Remove</button>}
        </span>
      </div>
      <span className="small muted num">A day on the plan: {kcal.toLocaleString()} cal · {protein}g protein</span>
      <div className="pm-list">
        {p.meals.map((m, i) => {
          const done = logged(m.items);
          return (
            <div key={i} className="pm-row">
              <span className="pm-ic" aria-hidden>{foodEmoji(`${m.label} ${m.items}`)}</span>
              <span className="grow" style={{ minWidth: 0 }}>
                <span className="label">{m.label}</span>
                <b className="pm-items">{m.items}</b>
                <span className="small muted num">{m.kcal} cal · {m.protein}g protein</span>
              </span>
              <button className={`btn tiny ${done ? "" : "primary"}`} disabled={done} onClick={() => saveLog({ meals: [{ text: m.items, kcal: m.kcal, protein: m.protein, cat: mealCatOf(m.label) }], waterOz: 0, weightLb: 0, note: "" })}>{done ? "Logged ✓" : "Log"}</button>
            </div>
          );
        })}
      </div>
      {p.shopping.length > 0 && (
        <>
          <button className="link small" style={{ alignSelf: "flex-start" }} aria-expanded={shop} onClick={() => setShop(!shop)}>{shop ? "Hide shopping list" : "Shopping list ›"}</button>
          {shop && p.shopping.map((s) => <div key={s.aisle} className="small"><span className="label">{s.aisle}</span><div className="muted">{s.items.join(" · ")}</div></div>)}
        </>
      )}
    </section>
  );
}

const FOOD_EMOJI: [RegExp, string][] = [
  [/egg/i, "🥚"], [/oat|porridge|cereal|granola/i, "🥣"], [/yog(h)?urt/i, "🥛"], [/shake|whey|smoothie|protein drink/i, "🥤"],
  [/chicken|turkey/i, "🍗"], [/steak|beef|burger/i, "🥩"], [/salmon|tuna|fish|shrimp/i, "🐟"], [/rice|bowl/i, "🍚"],
  [/pasta|noodle/i, "🍝"], [/salad|spinach|greens|broccoli|veg/i, "🥗"], [/avocado/i, "🥑"], [/banana/i, "🍌"],
  [/apple/i, "🍎"], [/berr/i, "🫐"], [/bread|toast|sandwich|wrap|bagel/i, "🍞"], [/potato|fries/i, "🥔"],
  [/coffee|latte/i, "☕"], [/water/i, "💧"], [/pizza/i, "🍕"], [/nut|almond|peanut/i, "🥜"], [/cheese/i, "🧀"],
];
/** A picture for a food when there's no photo: the first food it names. */
export const foodEmoji = (text: string) => FOOD_EMOJI.find(([re]) => re.test(text))?.[1] ?? "🍽️";
