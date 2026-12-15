"use client";

// The Journal as a notebook page (Luchainz, Dec 15): "open your gym bag, take out your journal, log real quick, put
// it back." Date on top, then checklist rows: the day's workout and water fill in on their own, then Breakfast /
// Lunch / Dinner / Snack / Other (only when food is on), each with one-line entries and the time. One or two light
// prompts rotate at the bottom; × closes one for the day. Rows can be turned off from the Journal's ⋯ menu.
import Link from "next/link";
import { useState } from "react";
import { addDays, nowHM, shortDate, todayKey } from "@/lib/dates";
import { blankEntry, logValue, logsOf, removeLog, workoutLength } from "@/lib/journal";
import { wants } from "@/lib/helpWith";
import { update, uid } from "@/lib/store";
import type { Data, JournalEntry, MealCategory } from "@/lib/types";
import { sortedWorkouts } from "@/lib/workouts";
import { hm, waterOz } from "./DayLog";

export const NB_ROWS: { k: string; t: string; food?: boolean; water?: boolean }[] = [
  { k: "workout", t: "Workout" },
  { k: "water", t: "Water", water: true },
  { k: "breakfast", t: "Breakfast", food: true },
  { k: "lunch", t: "Lunch", food: true },
  { k: "dinner", t: "Dinner", food: true },
  { k: "snack", t: "Snack", food: true },
  { k: "other", t: "Other", food: true },
  { k: "notes", t: "Notes" },
];
/** Rows this person can have at all (food and water follow Settings → What shows up). */
export const nbRowsFor = (d: Data) => NB_ROWS.filter((r) => (!r.food || wants(d, "food")) && (!r.water || wants(d, "water")));
const rowOn = (d: Data, k: string) => !(d.journalRows ?? []).includes(k);

const STARTERS: Record<string, string[]> = {
  breakfast: ["Eggs & toast", "Oatmeal", "Yogurt & fruit", "Protein shake"],
  lunch: ["Chicken & rice", "Sandwich", "Salad", "Leftovers"],
  dinner: ["Salmon & veggies", "Pasta", "Steak & potatoes", "Tacos"],
  snack: ["Fruit", "Protein bar", "Nuts", "Greek yogurt"],
  other: ["Coffee", "Pre-workout", "Electrolytes", "Dessert"],
};

type Prompt = { k: string; t: string; food?: boolean; workout?: boolean; meals?: boolean; noMeals?: boolean };
const PROMPTS: Prompt[] = [
  { k: "feel", t: "How do you feel today?" },
  { k: "wk", t: "How did the workout feel?", workout: true },
  { k: "after", t: "How did you feel after training?", workout: true },
  { k: "eaten", t: "Have you eaten today?", food: true, noMeals: true },
  { k: "food", t: "How do you feel after eating?", food: true, meals: true },
  { k: "skip", t: "Skipped anything today? How did that feel?", food: true, meals: true },
  { k: "sleep", t: "How did you sleep?" },
  { k: "energy", t: "Energy right now?" },
  { k: "win", t: "One small win today?" },
];

const set = (date: string, fn: (e: JournalEntry) => void) =>
  update((x) => { const j = (x.journal[date] ??= blankEntry(date)); fn(j); j.updatedAt = Date.now(); });

export function Notebook({ d, date }: { d: Data; date: string }) {
  const today = todayKey();
  const e = d.journal[date];
  const [open, setOpen] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [hint, setHint] = useState("");
  const [undo, setUndo] = useState<{ t: string; fn: () => void } | null>(null);
  const rows = nbRowsFor(d).filter((r) => rowOn(d, r.k));
  const ws = sortedWorkouts(d).filter((w) => w.date === date);
  const done = ws.filter((w) => w.status !== "planned");
  const planned = ws.filter((w) => w.status === "planned");
  const meals = e?.meals.filter((m) => m.text.trim()) ?? [];
  const notes = logsOf(e, "notes");
  const oz = waterOz(e);

  const flash = (t: string, fn: () => void) => { setUndo({ t, fn }); setTimeout(() => setUndo((u) => (u?.t === t ? null : u)), 4000); };
  const openRow = (k: string, h = "") => { setOpen(open === k && !h ? null : k); setText(""); setHint(h); };
  const addMeal = (cat: string, t: string) => {
    const v = t.trim();
    if (!v) return;
    const id = uid();
    set(date, (j) => { j.meals = [...j.meals, { uid: id, cat: cat as MealCategory, time: date === today ? nowHM() : "", text: v }]; });
    setText(""); setOpen(null);
  };
  const dropMeal = (id: string) => {
    const m = e?.meals.find((x) => x.uid === id);
    set(date, (j) => { j.meals = j.meals.filter((x) => x.uid !== id); });
    if (m) flash(`Removed ${m.text}`, () => set(date, (j) => { j.meals = [...j.meals, m]; }));
  };
  const addNote = () => {
    const v = text.trim();
    if (!v) return;
    set(date, (j) => logValue(j, "notes", hint ? `${hint} ${v}` : v, date === today ? nowHM() : ""));
    setText(""); setHint(""); setOpen(null);
  };
  const dropNote = (id: string, v: string) => {
    set(date, (j) => removeLog(j, "notes", id));
    flash("Removed note", () => set(date, (j) => logValue(j, "notes", v, "")));
  };
  const addWater = (n: number) => {
    const id = uid();
    set(date, (j) => {
      j.waterOz = Math.max(0, waterOz(j) + n);
      j.waterLog = [...(j.waterLog ?? []), { uid: id, oz: n, time: date === today ? nowHM() : "" }];
    });
    flash(`+${n} oz water`, () => set(date, (j) => {
      j.waterOz = Math.max(0, waterOz(j) - n);
      j.waterLog = (j.waterLog ?? []).filter((x) => x.uid !== id);
    }));
  };
  // Past entries in this row first, then a few starters, never the ones already logged today.
  const ideas = (cat: string) => {
    const count = new Map<string, number>();
    for (const j of Object.values(d.journal)) for (const m of j.meals) if (m.cat === cat && m.text.trim()) count.set(m.text.trim(), (count.get(m.text.trim()) ?? 0) + 1);
    const mine = [...count.entries()].sort((a, b) => b[1] - a[1]).map(([t]) => t);
    const have = new Set(meals.filter((m) => m.cat === cat).map((m) => m.text.trim()));
    return [...new Set([...mine, ...(STARTERS[cat] ?? [])])].filter((t) => !have.has(t)).slice(0, 4);
  };

  // One or two light prompts, a different pair each day; × hides one for the day.
  const food = wants(d, "food");
  const fits = !rows.some((r) => r.k === "notes") ? [] : PROMPTS.filter((p) => (!p.food || food) && (!p.workout || done.length) && (!p.meals || meals.length) && (!p.noMeals || !meals.length) && !e?.hidPrompts?.includes(p.k));
  const seed = Number(date.replaceAll("-", "")) % Math.max(1, fits.length);
  const prompts = [...fits.slice(seed), ...fits.slice(0, seed)].slice(0, 2);

  const check = (on: boolean) => <span className={`nb-box ${on ? "on" : ""}`} aria-hidden>{on ? "✓" : ""}</span>;
  const input = (k: string, onSave: () => void, ph: string) => (
    <form className="nb-input" onSubmit={(ev) => { ev.preventDefault(); onSave(); }}>
      <input autoFocus value={text} onChange={(ev) => setText(ev.target.value)} placeholder={ph} aria-label={ph} enterKeyHint="done" />
      <button className="nb-save" disabled={!text.trim()}>Add</button>
    </form>
  );

  return (
    <section className="notebook" aria-label={`Journal page, ${shortDate(date)}`}>
      <div className="nb-rings" aria-hidden>{Array.from({ length: 9 }, (_, i) => <i key={i} />)}</div>
      <header className="nb-date">
        <Link className="nb-arrow" aria-label="Previous day" href={`/journal?date=${addDays(date, -1)}`}>‹</Link>
        <div>
          <b>{date === today ? "Today" : shortDate(date).split(",")[0]}</b>
          <span>{date === today ? shortDate(date) : shortDate(date).replace(/^\w+, /, "")}</span>
        </div>
        {date < today ? <Link className="nb-arrow" aria-label="Next day" href={addDays(date, 1) === today ? "/journal" : `/journal?date=${addDays(date, 1)}`}>›</Link> : <span className="nb-arrow off" />}
      </header>

      <ul className="nb-lines">
        {rows.map((r) => {
          if (r.k === "workout") {
            if (!done.length && !planned.length) return (
              <li key={r.k} className="nb-row">
                {check(false)}<span className="nb-t">Workout</span><Link className="nb-faint" href="/workout">Rest day? Or find one ›</Link>
              </li>
            );
            return [...done, ...planned].map((w) => (
              <li key={w.id} className="nb-row">
                {check(w.status === "completed")}
                <Link className="nb-link" href={w.status === "completed" ? `/day/${w.id}` : `/workout/${w.id}`}>
                  <span className="nb-t">{w.name}</span>
                  <span className="nb-faint">{w.status === "completed" ? workoutLength(w) : w.status === "planned" ? "Planned" : "Going"} ›</span>
                </Link>
              </li>
            ));
          }
          if (r.k === "water") {
            const times = (e?.waterLog ?? []).filter((x) => x.time).map((x) => hm(x.time));
            return (
              <li key={r.k} className="nb-row">
                {check(oz > 0)}<span className="nb-t">Water</span>
                <span className="nb-faint grow">{oz ? `${oz} oz${times.length ? ` · ${times.slice(-4).join(", ")}` : ""}` : "None yet"}</span>
                <button className="nb-plus" aria-label="Add 8 ounces of water" onClick={() => addWater(8)}>+8</button>
              </li>
            );
          }
          if (r.k === "notes") return (
            <li key={r.k} className="nb-block">
              <div className="nb-row">
                {check(notes.length > 0)}<span className="nb-t">Notes</span><span className="grow" />
                <button className="nb-plus" aria-label="Write a note" onClick={() => openRow("notes")}>+</button>
              </div>
              {notes.map((n) => (
                <div key={n.uid} className="nb-entry"><span>{String(n.value)}</span>{n.time && <i>{hm(n.time)}</i>}
                  <button aria-label="Remove note" onClick={() => dropNote(n.uid, String(n.value))}>×</button></div>
              ))}
              {open === "notes" && (
                <>
                  {hint && <span className="nb-hint">{hint}</span>}
                  {input("notes", addNote, hint ? "A word or two…" : "Write a line…")}
                </>
              )}
            </li>
          );
          const mine = meals.filter((m) => m.cat === r.k);
          return (
            <li key={r.k} className="nb-block">
              <div className="nb-row">
                <button className="nb-check" aria-label={`Log ${r.t}`} onClick={() => openRow(r.k)}>{check(mine.length > 0)}</button>
                <button className="nb-t nb-tbtn" onClick={() => openRow(r.k)}>{r.t}</button>
                <span className="grow" />
                <button className="nb-plus" aria-label={`Add to ${r.t}`} onClick={() => openRow(r.k)}>+</button>
              </div>
              {mine.map((m) => (
                <div key={m.uid} className="nb-entry"><span>{m.text}</span>{m.time && <i>{hm(m.time)}</i>}
                  <button aria-label={`Remove ${m.text}`} onClick={() => dropMeal(m.uid)}>×</button></div>
              ))}
              {open === r.k && (
                <>
                  {input(r.k, () => addMeal(r.k, text), `What did you have?`)}
                  <div className="nb-ideas">{ideas(r.k).map((t) => <button key={t} onClick={() => addMeal(r.k, t)}>{t}</button>)}</div>
                </>
              )}
            </li>
          );
        })}
      </ul>

      {prompts.length > 0 && (
        <div className="nb-prompts">
          {prompts.map((p) => (
            <span key={p.k} className="nb-prompt">
              <button onClick={() => openRow("notes", p.t)}>{p.t}</button>
              <button aria-label="Not now" className="x" onClick={() => set(date, (j) => { j.hidPrompts = [...(j.hidPrompts ?? []), p.k]; })}>×</button>
            </span>
          ))}
        </div>
      )}
      {undo && (
        <div className="nb-undo" role="status">{undo.t}<button onClick={() => { undo.fn(); setUndo(null); }}>Undo</button></div>
      )}
    </section>
  );
}
