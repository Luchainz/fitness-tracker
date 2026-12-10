"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { BODIES, CYCLE, EX, FOCUS, FOCUS_DAY, GOALS, KINDS, SCHEME, TIPS, WEEKDAYS } from "@/lib/content/plan";
import { addDays, shortDate } from "@/lib/dates";
import { toExercise, type Scheme } from "@/lib/moves";
import { nextMonday } from "@/lib/programs";
import { uid, update } from "@/lib/store";
import type { Block, Data, Workout } from "@/lib/types";

// Build my week (3.18): a short consultation; the week builds live below the answers. Logic from Plan.dc.html.
export default function Plan() {
  return (
    <Suspense>
      <Screen tabs={false}>{(d) => <Body d={d} />}</Screen>
    </Suspense>
  );
}

const COLORS = ["#B7F43C", "#5BA8FF", "#FF9F43", "#F38BD4", "#A98BFF", "#4FE0C2"];
const OFFSET: Record<string, number> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };

type Answers = { kind: string; days: number; by: "goal" | "body"; body: string; focus: string[]; goal: string; level: 0 | 1 | 2 };

// Tailor it (owner, Dec 9): build the week around your goal OR your body type, then your level.
const GOAL_SCHEME: Record<string, { text: string; s: Scheme }> = {
  "Build muscle": { text: "3–4 sets × 8–12 reps · rest 60–90 s · finish each set close to failure", s: { sets: 4, reps: 10, rest: 75 } },
  "Tone up": { text: "3 sets × 12–15 reps · rest 45–60 s · plus a short HIIT finisher", s: { sets: 3, reps: 13, rest: 50 } },
  "Lose fat": { text: "3 sets × 10–15 reps · rest 30–45 s, circuit style · plus a HIIT finisher", s: { sets: 3, reps: 12, rest: 40 } },
  "Get stronger": { text: "4–5 sets × 3–6 reps · rest 2–3 min · add weight each week", s: { sets: 5, reps: 5, rest: 150 } },
  Endurance: { text: "2–3 sets × 15–20 reps · rest 30–45 s", s: { sets: 3, reps: 17, rest: 40 } },
};
const GOAL_LABEL: Record<string, string> = { "Lose fat": "Lose weight" };
const LEVELS = [
  ["Beginner", "New or coming back. Lighter, slower, more reps: learn the moves first."],
  ["Intermediate", "Training a few months. The plan as written."],
  ["Advanced", "A year or more. One more set on the big lifts."],
] as const;

function buildWeek(a: Answers, monday: string) {
  const cyc = CYCLE[a.kind], days = WEEKDAYS[a.days];
  let scheme = a.by === "goal" ? GOAL_SCHEME[a.goal].text : SCHEME[a.body];
  if (a.level === 0 && a.kind !== "cardio" && a.kind !== "hiit") scheme = "2–3 sets × 12–15 reps · rest about 60 s · slow: 4 s down, 2 s hold, 1 s up · light enough for perfect form";
  if (a.level === 2 && a.kind !== "cardio" && a.kind !== "hiit") scheme += " · +1 set on the big lifts";
  if (a.kind === "cardio" || a.kind === "hiit") scheme = a.kind === "hiit" ? "Work hard for 40 s, rest 20 s; 4 rounds of each move" : "Mostly easy pace, one hard interval day";
  const finisher = (a.by === "goal" ? a.goal === "Lose fat" || a.goal === "Tone up" : a.body === "endo") && a.level > 0 && !/cardio|hiit/.test(a.kind);
  const week = days.map((d, i) => {
    const name = days.length === 7 && i === 6 ? "Stretch + mobility" : cyc[i % cyc.length];
    const ex = EX[name].slice();
    const extras = a.focus.filter((f) => FOCUS_DAY[f].test(name) && (name.indexOf("Stretch") < 0 || f === "Core")).slice(0, 2).map((f) => FOCUS[f]);
    if (finisher && /Push|Pull|Leg|Upper|Lower|Full|Strength/.test(name)) extras.push("10-min HIIT finisher");
    const mins = /Stretch/.test(name) ? 20 : /Steady/.test(name) ? 40 : 35 + (ex.length + extras.length) * 4;
    return { weekday: d, date: addDays(monday, OFFSET[d]), name, ex, extras, mins, color: COLORS[i % COLORS.length] };
  });
  return { week, scheme, total: week.reduce((n, w) => n + w.mins, 0) };
}

/** The logging scheme for the plan's lifting days, from the body-type plan and goal (3.18 "Your week"). */
function liftScheme(a: Answers): Scheme {
  if (a.level === 0) return { sets: 2, reps: 13, rest: 60 };
  const base = baseScheme(a);
  return a.level === 2 ? { ...base, sets: base.sets + 1 } : base;
}
function baseScheme(a: Answers): Scheme {
  if (a.by === "goal") return GOAL_SCHEME[a.goal].s;
  return ({ ecto: { sets: 4, reps: 7, rest: 150 }, meso: { sets: 3, reps: 10, rest: 90 }, endo: { sets: 3, reps: 12, rest: 45 }, gen: { sets: 3, reps: 10, rest: 90 } } as Record<string, Scheme>)[a.body];
}

function dayWorkout(a: Answers, day: ReturnType<typeof buildWeek>["week"][number]): Workout {
  const hiitDay = /HIIT/.test(day.name);
  const s: Scheme = hiitDay ? { sets: 4, reps: 0, rest: 20, timed: 40, hiit: true } : /Stretch|Pilates/.test(day.name) ? { sets: 1, reps: 0, rest: 0, timed: 60 }
    : /Boxing|Kickboxing|Rope/.test(day.name) ? { sets: 3, reps: 0, rest: 60, timed: 120 } : /Intervals|Steady/.test(day.name) ? { sets: 1, reps: 0, rest: 0, timed: 600 } : liftScheme(a);
  // Lines that are instructions ("4 rounds · 40 s on / 20 s off", "then 10-min HIIT…") become the day's note.
  const isNote = (t: string) => /^\d+\s*(rounds|×)|^then |^Then |rounds ·/.test(t) || /^\d+ min easy$/.test(t) || /^\d+–\d+ min at/.test(t) || /^\d+ × \d+ min hard/.test(t);
  const notes = day.ex.filter(isNote);
  const lifts = day.ex.filter((t) => !isNote(t));
  const main: Block = { uid: uid(), part: hiitDay ? "HIIT" : "Full body", exercises: lifts.map((t) => toExercise(t, s)) };
  const blocks: Block[] = main.exercises.length ? [main] : [];
  const extras = day.extras.filter((x) => x !== "10-min HIIT finisher");
  if (extras.length) blocks.push({ uid: uid(), part: "Full body", from: "Your focus", exercises: extras.map((t) => toExercise(t, liftScheme(a))) });
  if (day.extras.includes("10-min HIIT finisher")) {
    blocks.push({ uid: uid(), part: "HIIT", from: "Finisher", exercises: ["Kettlebell swing", "Burpees", "Mountain climbers"].map((t) => toExercise(t, { sets: 4, reps: 0, rest: 20, timed: 40, hiit: true })) });
  }
  return {
    id: uid(), name: day.name, kind: day.name, date: day.date, status: "planned", createdAt: Date.now(), elapsedMs: 0, blocks,
    extras: [], note: notes.length ? `Plan: ${notes.join(" · ")}` : "",
  };
}

function Body({ d }: { d: Data }) {
  const params = useSearchParams();
  const myGoal = d.profile?.goals.find((g) => g in GOAL_SCHEME);
  const [a, setA] = useState<Answers>({
    kind: params.get("kind") ?? "ppl", days: Number(params.get("days")) || 3, by: params.get("body") ? "body" : "goal", body: params.get("body") ?? "meso",
    focus: params.get("kind") ? [] : ["Glutes"], goal: myGoal ?? "Build muscle", level: (d.profile?.level ?? 0) as 0 | 1 | 2,
  });
  const [saved, setSaved] = useState<string | null>(null);
  const set = (o: Partial<Answers>) => { setA((x) => ({ ...x, ...o })); setSaved(null); };
  const monday = nextMonday();
  const { week, scheme, total } = buildWeek(a, monday);
  const card = (on: boolean) => ({ display: "flex", flexDirection: "column" as const, alignItems: "flex-start", gap: 2, textAlign: "left" as const, padding: "10px 12px", borderRadius: 12, border: `1px solid ${on ? "var(--accent)" : "var(--border)"}`, background: on ? "var(--accent-soft-bg)" : "var(--tabbar)" });

  const put = () => {
    const ws = week.map((day) => dayWorkout(a, day));
    update((dd) => { for (const w of ws) dd.workouts[w.id] = w; });
    setSaved(`On your calendar ✓ ${shortDate(week[0].date).replace(/^\w+, /, "")}–${shortDate(week[week.length - 1].date).replace(/^\w+, \w+ /, "")}`);
  };

  return (
    <>
      <div className="head">
        <BackButton />
        <div className="grow">
          <h1 className="title">Build my week</h1>
          <span className="small muted">Tailored to you: your goal or your body type, and your level. Your week builds below.</span>
        </div>
      </div>

      <section className="card">
        <span className="card-title">What kind of week?</span>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {KINDS.map(([k, name, sub]) => (
            <button key={k} style={card(a.kind === k)} aria-pressed={a.kind === k} onClick={() => set({ kind: k })}>
              <b style={{ fontSize: 13.5 }}>{name}</b><span className="small muted">{sub}</span>
            </button>
          ))}
        </div>
        <div className="panel small" style={{ color: "var(--text-2)" }}>{TIPS[a.kind]}</div>
      </section>

      <section className="card">
        <span className="card-title">How many days this week?</span>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)", gap: 6 }}>
          {[2, 3, 4, 5, 6, 7].map((n) => (
            <button key={n} className={`chip ${a.days === n ? "on" : ""}`} style={{ justifyContent: "center", height: 44, fontSize: 16, padding: 0 }} aria-pressed={a.days === n} onClick={() => set({ days: n })}>{n}</button>
          ))}
        </div>
        <span className="small muted">
          {a.days <= 3 ? "Great for starting out: a rest day between each." : a.days <= 4 ? "A solid week with time to recover." : a.days === 7 ? "Every day, but Sunday is an easy recovery day (stretch + mobility). Muscles grow while they rest." : "A big week. Sleep and food matter even more."}
        </span>
      </section>

      <section className="card">
        <span className="card-title">Build it around…</span>
        <div className="seg" role="group" aria-label="Build it around" style={{ alignSelf: "flex-start" }}>
          <button className={a.by === "goal" ? "on" : ""} aria-pressed={a.by === "goal"} onClick={() => set({ by: "goal" })}>My goal</button>
          <button className={a.by === "body" ? "on" : ""} aria-pressed={a.by === "body"} onClick={() => set({ by: "body" })}>My body type</button>
        </div>
        {a.by === "goal" ? (
          <div className="stack-sm">
            {GOALS.map((g) => (
              <button key={g} style={card(a.goal === g)} aria-pressed={a.goal === g} onClick={() => set({ goal: g })}>
                <b style={{ fontSize: 14.5 }}>{GOAL_LABEL[g] ?? g}</b><span className="small muted">{GOAL_SCHEME[g].text}</span>
              </button>
            ))}
          </div>
        ) : (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {BODIES.map(([k, name, sub]) => (
                <button key={k} style={card(a.body === k)} aria-pressed={a.body === k} onClick={() => set({ body: k })}>
                  <b style={{ fontSize: 13.5 }}>{name}</b><span className="small muted">{sub}</span>
                </button>
              ))}
            </div>
            <span className="small muted">Pick the one that sounds closest; nothing is saved about you. Body type is a starting point, not a rule: your goal and progress matter more. <Link className="link" href="/learn?topic=body">What are body types? ›</Link></span>
          </>
        )}
      </section>

      <section className="card">
        <span className="card-title">Your level</span>
        <div className="stack-sm">
          {LEVELS.map(([name, sub], i) => (
            <button key={name} style={card(a.level === i)} aria-pressed={a.level === i} onClick={() => set({ level: i as 0 | 1 | 2 })}>
              <b style={{ fontSize: 14.5 }}>{name}</b><span className="small muted">{sub}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <span className="card-title">What do you want to work on?</span>
        <div className="chips">
          {Object.keys(FOCUS).map((f) => (
            <button key={f} className={`chip ${a.focus.includes(f) ? "on" : ""}`} aria-pressed={a.focus.includes(f)}
              onClick={() => set({ focus: a.focus.includes(f) ? a.focus.filter((x) => x !== f) : [...a.focus, f] })}>{f}</button>
          ))}
        </div>
        <span className="small muted">Each adds one extra exercise on the days that train it.</span>
      </section>

      <section className="stack-sm" aria-live="polite">
        <div className="between">
          <span className="h2">Your week</span>
          <span className="small muted">{a.days} days · about {Math.round((total / 60) * 10) / 10} hours</span>
        </div>
        <span className="small" style={{ color: "var(--text-2)" }}>{a.by === "goal" ? GOAL_LABEL[a.goal] ?? a.goal : BODIES.find((b) => b[0] === a.body)![1]} · {LEVELS[a.level][0]}: {scheme}</span>
        {week.map((w) => (
          <div key={w.weekday} className="card" style={{ borderLeft: `5px solid ${w.color}`, gap: 6 }}>
            <span style={{ fontSize: 11, fontWeight: 800, letterSpacing: ".05em", textTransform: "uppercase", color: w.color }}>{shortDate(w.date)}</span>
            <div className="between"><b>{w.name}</b><span className="small muted">{w.ex.length + w.extras.length} parts · ~{w.mins} min</span></div>
            <span className="small" style={{ color: "var(--text-2)" }}>{w.ex.join(" · ")}</span>
            {w.extras.length > 0 && <span className="small accent">+ {w.extras.join(" · ")}</span>}
          </div>
        ))}
      </section>

      <button className="btn primary block" onClick={put} disabled={!!saved}>{saved ?? "Put my week on the calendar"}</button>
      {saved && <Link className="link" href="/progress" style={{ alignSelf: "flex-start" }}>See it on the calendar ›</Link>}
      <span className="small faint">Each day shows as Coming up; open it to start, change or delete it.</span>
    </>
  );
}
