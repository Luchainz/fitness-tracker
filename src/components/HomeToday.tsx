"use client";

// Home's day view (Master UI, Dec 12). The week strip is a time machine: today shows the live command center (the
// dark Today's Workout hero, Fuel & Hydration, the weigh-in strip); a past day turns Home into that day's receipt
// (workout with every set, food and water totals, meals, weight, steps, notes); a future day previews what's planned
// and the food targets. No empty filler: nothing planned on a future day is one quiet line with + Plan.
import { curatedOf } from "@/lib/curated";
import Link from "next/link";
import { giddOn, wants } from "@/lib/helpWith";
import { openAssistant } from "./Assistant";
import { buzz, useNow } from "./workout/timer";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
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
import { DoneMenu } from "./DoneMenu";
import { PlayIcon, XIcon } from "./Icons";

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
      <section className={`hero-card ${curatedOf(live.libraryId) ? "hero-cu" : ""}`} style={cuStyle(live.libraryId)} aria-label="Today's workout">
        <span className="hero-label">{live.status === "paused" ? "Paused" : "In progress"}</span>
        <h2 className="hero-title">{live.name || "Workout"}</h2>
        {/* Left running for hours (owner's screenshot, "7h 11m so far"): ask instead of counting on. */}
        {elapsedSeconds(live) > 3 * 3600 ? (
          <>
            <span className="hero-tags">Still going? This one started {duration(elapsedSeconds(live))} ago.</span>
            <div className="row" style={{ gap: 8 }}>
              <Link className="hero-cta grow" href={`/workout/${live.id}`}><PlayIcon size={18} /> Continue</Link>
              <button className="hero-cta grow ghost" onClick={() => endStale(live.id)}>End it</button>
            </div>
          </>
        ) : (
          <>
            <span className="hero-tags">{partsOf(live).join(" · ")} · {duration(elapsedSeconds(live))} so far</span>
            <Link className="hero-cta" href={`/workout/${live.id}`}><PlayIcon size={18} /> Continue</Link>
          </>
        )}
      </section>
    );
  }
  if (planned) {
    const mins = Math.round(estimateSeconds(planned.blocks, planned.extras) / 60);
    return (
      <section className={`hero-card ${curatedOf(planned.libraryId) ? "hero-cu" : ""}`} style={cuStyle(planned.libraryId)} aria-label="Today's workout">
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
        <div className="between" style={{ alignItems: "center" }}>
          <span className="hero-label">Done today ✓</span>
          <DoneMenu w={done} />
        </div>
        <Link href={`/workout/${done.id}`} className="hero-title">{done.name || "Workout"}</Link>
        <span className="hero-tags">{partsOf(done).join(" · ")} · {duration(elapsedSeconds(done))}{volumeOf(done) ? ` · ${volumeOf(done).toLocaleString()} lb` : ""}</span>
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
              <Link className="link small" href={`/workout/${w.id}`}>Summary ›</Link>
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

/** Quick icons on Home (owner, Dec 15, Control Center style): 3 to 6 round icons you pick and order. Journal (write
 *  anything for today, before or after training), Water (+8 oz in one tap), Build (straight into the builder) by
 *  default; Edit adds or takes away the rest. */
const I = (d: string) => <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>;
export const QUICK: { k: string; name: string; ic: React.ReactNode; href?: string; tone?: string; needs?: "water" | "photos" | "food" | "giddit" }[] = [
  { k: "journal", name: "Journal", href: "/journal", ic: I("M5 4.5A1.5 1.5 0 016.5 3H19v16H6.5A1.5 1.5 0 005 20.5v-16zM5 20.5A1.5 1.5 0 016.5 22H19M9 7.5h6M9 11h4") },
  { k: "water", name: "Water", tone: "water", needs: "water", ic: I("M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z") },
  { k: "build", name: "Build", href: "/workout/new", tone: "build", ic: I("M6.5 8v8M17.5 8v8M3.5 10v4M20.5 10v4M6.5 12h11") },
  { k: "find", name: "Workouts", href: "/workout", ic: I("M4 6h16M4 12h16M4 18h10") },
  { k: "plans", name: "My plans", href: "/programs/mine", ic: I("M4 5h16v15H4zM4 9h16M9 13h6M9 16h4") },
  { k: "timer", name: "Rest timer", ic: I("M12 21a8 8 0 100-16 8 8 0 000 16zM12 9v4l2.5 2M10 2.5h4") },
  { k: "giddit", name: "Ask Giddit", needs: "giddit", ic: I("M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8zM18.5 15l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z") },
  { k: "friends", name: "Friends", href: "/friends", ic: I("M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20a6.5 6.5 0 0113 0M16 11a3 3 0 100-6M18 14c2 .6 3.5 2.6 3.5 5") },
  { k: "progress", name: "Progress", href: "/progress", ic: I("M3 12h4l3-7 4 14 3-7h4") },
  { k: "awards", name: "Achievements", href: "/achievements", ic: I("M8 3h8v5a4 4 0 01-8 0zM8 5H5a3 3 0 003 4M16 5h3a3 3 0 01-3 4M12 12v4M8 21h8M9.5 21l.5-5h4l.5 5") },
  { k: "meals", name: "Meal plan", href: "/food/plan", needs: "food", ic: I("M7 3v8M5 3v4a2 2 0 004 0V3M7 11v10M16 3c-2 0-3 3-3 6s1 4 3 4v8") },
  { k: "run", name: "Run", href: "/run", ic: I("M13 4.5a1.5 1.5 0 100 .01M9 20l2.5-5 3 2.5V21M7 11l3-3 3 1 2 3 3 1") },
  { k: "weight", name: "Weight", href: "/goals/weight", ic: I("M5 7h14l-1.5 13h-11zM9 7a3 3 0 016 0M12 12l2-2") },
  { k: "calendar", name: "Calendar", href: "/calendar", ic: I("M4 6h16v14H4zM4 10h16M8 3v4M16 3v4") },
  { k: "saved", name: "Saved", href: "/saved", ic: I("M7 3h10v18l-5-4-5 4z") },
  { k: "photos", name: "Photos", href: "/photos", needs: "photos", ic: I("M4 7h3l2-3h6l2 3h3v13H4zM12 16.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7z") },
  { k: "learn", name: "Learn", href: "/learn", ic: I("M3 6l9-3 9 3-9 3zM7 8v6c3 2 7 2 10 0V8") },
];
const QUICK_START = ["journal", "water", "build"];

/** Shortcuts (owner, Dec 15): their own card, 3 at most. Press and hold the card to edit it, like Control Center:
 *  each icon gets a − to take it out, the rest show underneath with a + to put in. Tap Done to finish. */
export const QUICK_MAX = 3;
export function QuickRow({ d }: { d: Data }) {
  const today = todayKey();
  const e = d.journal[today];
  const oz = waterOz(e);
  const [timerOpen, setTimerOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const ok = (q: (typeof QUICK)[number]) => !q.needs || (q.needs === "giddit" ? giddOn(d) : wants(d, q.needs));
  const keys = (d.quick ?? QUICK_START).filter((k) => { const q = QUICK.find((x) => x.k === k); return q && ok(q); }).slice(0, QUICK_MAX);
  const rest = QUICK.filter((q) => ok(q) && !keys.includes(q.k));
  const full = keys.length >= QUICK_MAX;
  const take = (k: string) => update((x) => { x.quick = keys.filter((y) => y !== k); });
  const put = (k: string) => update((x) => { if (keys.length < QUICK_MAX) x.quick = [...keys, k]; });
  const addWater = () => update((x) => {
    const j = (x.journal[today] ??= blankEntry(today));
    j.waterOz = waterOz(j) + 8;
    j.waterLog = [...(j.waterLog ?? []), { uid: uid(), oz: 8, time: nowHM() }];
    j.updatedAt = Date.now();
  });
  // Tap Water = +8 oz with Undo; tap its "48 oz" = fix the total with − / + (holding is for editing the card now).
  const setWater = (to: number) => update((x) => {
    const j = (x.journal[today] ??= blankEntry(today));
    let log = [...(j.waterLog ?? [])];
    let diff = Math.max(0, to) - waterOz(j);
    while (diff < 0 && log.length) { const last = log[log.length - 1]; if (last.oz <= -diff) { diff += last.oz; log = log.slice(0, -1); } else { log[log.length - 1] = { ...last, oz: last.oz + diff }; diff = 0; } }
    if (diff > 0) log = [...log, { uid: uid(), oz: diff, time: nowHM() }];
    j.waterOz = Math.max(0, to); j.waterLog = log; j.updatedAt = Date.now();
  });
  const [undoOz, setUndoOz] = useState<number | null>(null);
  const [fixing, setFixing] = useState(false);
  useEffect(() => { if (undoOz === null) return; const t = setTimeout(() => setUndoOz(null), 4000); return () => clearTimeout(t); }, [undoOz]);
  // Press and hold anywhere on the card (about half a second, finger still) = edit.
  const hold = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);
  const start = useRef<[number, number]>([0, 0]);
  const stop = () => { if (hold.current) { clearTimeout(hold.current); hold.current = null; } };
  const holdProps = editing ? {} : {
    onPointerDown: (ev: React.PointerEvent) => {
      held.current = false; start.current = [ev.clientX, ev.clientY]; stop();
      if ((ev.target as HTMLElement).closest(".sheet-back, .undo-bar")) return;
      hold.current = setTimeout(() => { held.current = true; setEditing(true); try { navigator.vibrate?.(10); } catch { /* no buzz */ } }, 500);
    },
    onPointerMove: (ev: React.PointerEvent) => { if (Math.abs(ev.clientX - start.current[0]) + Math.abs(ev.clientY - start.current[1]) > 10) stop(); },
    onPointerUp: stop, onPointerLeave: stop, onPointerCancel: stop,
    onContextMenu: (ev: React.MouseEvent) => ev.preventDefault(),
    onClickCapture: (ev: React.MouseEvent) => { if (held.current) { ev.preventDefault(); ev.stopPropagation(); held.current = false; } },
  };
  const sub = (k: string) => (k === "water" ? (oz ? `${oz} oz` : "+8 oz") : k === "journal" && e?.notes?.trim() ? "Today ✓" : "");
  const icon = (q: (typeof QUICK)[number], withSub = true) => (
    <><span className={`qi-circle ${q.tone ?? ""}`} aria-hidden>{q.ic}</span><b>{q.name}</b>{withSub && sub(q.k) && <small className="num">{sub(q.k)}</small>}</>
  );
  return (
    <section className={`card quick ${editing ? "editing" : ""}`} aria-label="Shortcuts" {...holdProps}>
      <div className="quick-top">
        <b>Shortcuts</b>
        {editing
          ? <button className="btn small primary" onClick={() => setEditing(false)}>Done</button>
          : <button className="link small" onClick={() => setEditing(true)} aria-label="Edit shortcuts">Hold to edit</button>}
      </div>
      <div className="quick-grid">
        {keys.map((k) => {
          const q = QUICK.find((x) => x.k === k)!;
          if (editing) return (
            <div key={k} className="quick-ic jiggle">
              <button className="qi-minus" aria-label={`Take ${q.name} out`} onClick={() => take(k)}>−</button>
              {icon(q, false)}
            </div>
          );
          if (q.href) return <Link key={k} href={q.href} className="quick-ic">{icon(q)}</Link>;
          if (k === "water") return (
            <button key={k} className="quick-ic" aria-label={`Add 8 ounces of water. ${oz} ounces today`}
              onClick={(ev) => { if ((ev.target as HTMLElement).closest("small") && oz) { setFixing(true); return; } setUndoOz(oz); addWater(); }}>{icon(q)}</button>
          );
          return <button key={k} className="quick-ic" onClick={() => (k === "timer" ? setTimerOpen(true) : openAssistant())}>{icon(q)}</button>;
        })}
        {editing && Array.from({ length: QUICK_MAX - keys.length }, (_, i) => (
          <span key={`gap${i}`} className="quick-ic jiggle"><span className="qi-circle empty" aria-hidden /><b>&nbsp;</b></span>
        ))}
      </div>
      {editing && (
        <>
          <span className="sec-label">{full ? "Take one out to swap in another" : "Tap one to add it"}</span>
          <div className="quick-grid more">
            {rest.map((q) => (
              <button key={q.k} className="quick-ic pick" disabled={full} aria-label={`Add ${q.name}`} onClick={() => put(q.k)}>
                <span className="qi-plus" aria-hidden>+</span>{icon(q, false)}
              </button>
            ))}
          </div>
        </>
      )}
      {timerOpen && <RestTimerSheet onClose={() => setTimerOpen(false)} />}
      {undoOz !== null && !fixing && (
        <div className="undo-bar" role="status"><span className="grow">+8 oz water · {oz} oz today</span>
          <button className="link" onClick={() => { setWater(undoOz); setUndoOz(null); }}>Undo</button></div>
      )}
      {fixing && <CountSheet title="Water today" value={oz} step={8} unit="oz" onChange={setWater} onClose={() => setFixing(false)} />}
    </section>
  );
}

/** Rest timer from Home (owner, Dec 15): pick a time, it counts down and buzzes; −15 / +15 and Stop. */
function RestTimerSheet({ onClose }: { onClose: () => void }) {
  const [end, setEnd] = useState<number | null>(null);
  const now = useNow(!!end);
  const left = end ? Math.max(0, Math.ceil((end - now) / 1000)) : 0;
  const [fired, setFired] = useState(false);
  useEffect(() => { if (end && left === 0 && !fired) { setFired(true); buzz(); } }, [end, left, fired]);
  const go = (secs: number) => { setFired(false); setEnd(Date.now() + secs * 1000); };
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Rest timer" onClick={(ev) => ev.stopPropagation()}>
        <div className="between"><h2 className="h2" style={{ margin: 0 }}>Rest timer</h2><button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button></div>
        {end ? (
          <>
            <b className="num rest-big" role="timer">{left ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}` : "Go!"}</b>
            <div className="row" style={{ gap: 8, justifyContent: "center" }}>
              <button className="btn small" onClick={() => setEnd((e) => (e ? Math.max(Date.now(), e - 15000) : e))}>−15</button>
              <button className="btn small" onClick={() => { setFired(false); setEnd((e) => (e ? Math.max(e, Date.now()) + 15000 : e)); }}>+15</button>
              <button className="btn small" onClick={() => setEnd(null)}>Stop</button>
            </div>
          </>
        ) : (
          <div className="chips" style={{ justifyContent: "center" }}>
            {[30, 60, 90, 120, 180].map((s) => <button key={s} className="chip" onClick={() => go(s)}>{s < 60 ? `${s} sec` : s % 60 ? `${Math.floor(s / 60)}:${s % 60}` : `${s / 60} min`}</button>)}
          </div>
        )}
      </div>
    </div>
  );
}

/** A curated workout's colour on Home (owner, Dec 15: the same pink on Home as on its Workouts card). */
function cuStyle(key?: string): React.CSSProperties | undefined {
  const c = curatedOf(key);
  return c ? ({ "--from": c.from, "--to": c.to, "--c": c.color } as React.CSSProperties) : undefined;
}

/** End a workout that was left running: saved as done (or incomplete if nothing was checked), the clock capped at
 *  its planned length so a forgotten phone doesn't log 7 hours. */
function endStale(id: string) {
  update((dd) => {
    const x = dd.workouts[id];
    if (!x) return;
    const any = x.blocks.some((b) => b.exercises.some((e) => e.sets.some((s) => s.done)));
    x.elapsedMs = Math.min(elapsedSeconds(x) * 1000, Math.max(20, estimateSeconds(x.blocks, x.extras)) * 1000 * 1.5);
    x.runningSince = undefined;
    x.status = any ? "completed" : "incomplete";
    x.finishedAt = Date.now();
  });
}

/** One way to fix any tap counter (owner, Dec 15): − / + in steps, the total in the middle, Done. */
export function CountSheet({ title, value, step, unit, onChange, onClose }: { title: string; value: number; step: number; unit: string; onChange: (v: number) => void; onClose: () => void }) {
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(ev) => ev.stopPropagation()}>
        <div className="between"><h2 className="h2" style={{ margin: 0 }}>{title}</h2><button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button></div>
        <div className="count-row">
          <button className="count-btn" aria-label={`${step} ${unit} less`} disabled={value <= 0} onClick={() => onChange(Math.max(0, value - step))}>−</button>
          <b className="num count-val">{value} <small>{unit}</small></b>
          <button className="count-btn" aria-label={`${step} ${unit} more`} onClick={() => onChange(value + step)}>+</button>
        </div>
        <button className="btn primary block" onClick={onClose}>Done</button>
      </div>
    </div>
  );
}
