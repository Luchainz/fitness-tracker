"use client";

// Home cards (owner, Dec 10). Learn something: one short lesson (your next unread one) with Read it and More in
// Educate. Almost there: only when a goal is 70% or more done, as a filling ring like an achievement; goals
// themselves live on Progress.
import Link from "next/link";
import { useEffect, useState } from "react";
import { LESSONS, PATH, TOPICS } from "@/lib/content/learn";
import { LIBRARY, defaultFit, plan, type LibWorkout } from "@/lib/library";
import { workoutsFor } from "@/lib/parts";
import { uid, update } from "@/lib/store";
import { blankEntry } from "@/lib/journal";
import { shortDate } from "@/lib/dates";
import { useAccount } from "@/lib/account";
import { cheer, loadFeed, loadFriends, type Activity, type Person } from "@/lib/social";
import { ShelfCard } from "./Shelf";
import { goalNow, goalPct, weightStatus } from "@/lib/goals";
import { todayKey } from "@/lib/dates";
import type { BodyPart, Data, JournalEntry, MealCategory } from "@/lib/types";

/** Learn something (owner, Dec 10): three lessons to swipe through. First the next one on the beginner path, then
 * two more from other topics (unread first), changing each day. */
export function learnPicks(d: Data, n = 3, day = Math.floor(Date.now() / 864e5)) {
  const read = new Set(d.learn.read);
  const out: typeof LESSONS = [];
  const first = LESSONS.find((x) => x.id === PATH.find((id) => !read.has(id)));
  if (first) out.push(first);
  const unread = LESSONS.filter((l) => !read.has(l.id) && !out.includes(l));
  const pool = unread.length >= n ? unread : [...unread, ...LESSONS.filter((l) => read.has(l.id))];
  const rotated = [...pool.slice(day % Math.max(1, pool.length)), ...pool.slice(0, day % Math.max(1, pool.length))];
  for (const l of rotated) { if (out.length >= n) break; if (!out.some((o) => o.topic === l.topic)) out.push(l); }
  for (const l of rotated) { if (out.length >= n) break; if (!out.includes(l)) out.push(l); }
  return out;
}

export function LearnCard({ d }: { d: Data }) {
  const picks = learnPicks(d);
  return (
    <section className="stack-sm" aria-label="Learn something">
      <div className="between"><span className="label">Learn something</span><Link className="link small" href="/learn">All lessons ›</Link></div>
      <div className="hscroll learn-row">
        {picks.map((l) => {
          const t = TOPICS[l.topic];
          return (
            <Link key={l.id} href={`/learn?open=${l.id}`} className="learn-card" aria-label={`${l.title}, ${l.mins} minute read`}>
              <span className="learn-emoji" style={{ background: t?.bg }} aria-hidden>{l.emoji}</span>
              <span className="grow" style={{ minWidth: 0 }}>
                <span className="learn-topic" style={{ color: t?.color }}>{t?.name ?? "Lesson"} · {l.mins} min</span>
                <b className="learn-title">{l.title}</b>
                <span className="small muted learn-short">{l.short}</span>
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export function AlmostThere({ d }: { d: Data }) {
  const close: { title: string; pct: number; left: string; href: string }[] = [];
  for (const g of d.goals) {
    const now = goalNow(d, g);
    const pct = goalPct(g, now);
    if (pct >= 70 && pct < 100 && g.type !== "custom") {
      close.push({ title: `${g.title} → ${g.goal} ${g.unit}`, pct, left: `${Math.abs(g.goal - now)} ${g.unit} to go`, href: "/goals" });
    }
  }
  if (d.weightGoal) {
    const w = weightStatus(d, d.weightGoal, todayKey());
    if (w.pct >= 70 && w.pct < 100) close.push({ title: `Weight: ${d.weightGoal.targetLb} lb`, pct: w.pct, left: `${Math.round(w.toGo)} lb to go`, href: "/goals/weight" });
  }
  const g = close.sort((a, b) => b.pct - a.pct)[0];
  if (!g) return null;
  const r = 30, c = 2 * Math.PI * r;
  return (
    <Link href={g.href} className="almost-card" aria-label={`Almost there: ${g.title}, ${g.pct}%`}>
      <span className="almost-ring">
        <svg width="76" height="76" viewBox="0 0 76 76" aria-hidden>
          <circle cx="38" cy="38" r={r} fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="7" />
          <circle cx="38" cy="38" r={r} fill="none" stroke="#FFD84D" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${(c * g.pct) / 100} ${c}`} transform="rotate(-90 38 38)" />
        </svg>
        <span className="num">{g.pct}%</span>
      </span>
      <span className="grow" style={{ minWidth: 0 }}>
        <span className="label" style={{ color: "#FFD84D" }}>🏅 Almost there</span>
        <b style={{ display: "block", fontSize: 17 }}>{g.title}</b>
        <span className="small muted">{g.left} · tap to see your goal</span>
      </span>
    </Link>
  );
}

// ---------- Activity (steps, active minutes, workouts this week) ----------
// A web app can't read Apple Health or a watch: Apple only allows that from an iPhone app. So: steps you type in,
// GIDDIT's own workout minutes, and "Connect Apple Watch" says it comes with the iPhone app (owner, Dec 10).
const STEP_GOAL = 8000;
const USUAL_WEEK: Record<string, number> = { "0-1": 2, "2-4": 3, "5+": 5 };

function Ring({ r, pct, color, w = 9 }: { r: number; pct: number; color: string; w?: number }) {
  const c = 2 * Math.PI * r;
  return (
    <>
      <circle cx="60" cy="60" r={r} fill="none" stroke={color} strokeOpacity=".18" strokeWidth={w} />
      <circle cx="60" cy="60" r={r} fill="none" stroke={color} strokeWidth={w} strokeLinecap="round" strokeDasharray={`${c * Math.min(1, pct)} ${c}`} transform="rotate(-90 60 60)" />
    </>
  );
}

export function ActivityCard({ d }: { d: Data }) {
  const today = todayKey();
  const steps = d.journal[today]?.steps ?? 0;
  const ws = Object.values(d.workouts);
  const mins = Math.round(ws.filter((w) => w.date === today && (w.status === "completed" || w.status === "in_progress" || w.status === "paused"))
    .reduce((t, w) => t + w.elapsedMs + (w.runningSince ? Date.now() - w.runningSince : 0), 0) / 60000);
  const mon = (() => { const t = new Date(`${today}T12:00:00`); t.setDate(t.getDate() - ((t.getDay() + 6) % 7)); return t.toISOString().slice(0, 10); })();
  const week = ws.filter((w) => w.status === "completed" && w.date >= mon && w.date <= today).length;
  const goal = USUAL_WEEK[d.profile?.workoutsAWeek ?? "2-4"] ?? 3;
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(steps ? String(steps) : "");
  const save = () => {
    const n = Math.max(0, Math.min(100000, Math.round(Number(val) || 0)));
    update((x) => { const e = (x.journal[today] ??= blankEntry(today)); e.steps = n; e.updatedAt = Date.now(); });
    setEditing(false);
  };
  // Only once there's something to show (owner, Dec 10): steps logged, minutes trained today, or a workout this week.
  if (!steps && !mins && !week && !editing) return null;
  return (
    <section className="activity-card" aria-label="Today's activity">
      <svg width="96" height="96" viewBox="0 0 120 120" role="img" aria-label={`${steps} steps, ${mins} active minutes, ${week} of ${goal} workouts this week`}>
        <Ring r={52} pct={steps / STEP_GOAL} color="#FF3B5C" />
        <Ring r={40} pct={mins / 30} color="#B7F43C" />
        <Ring r={28} pct={week / goal} color="#38BDF8" />
      </svg>
      <div className="grow stack-sm" style={{ gap: 6, minWidth: 0 }}>
        <div className="act-row"><span className="act-dot" style={{ background: "#FF3B5C" }} /><b className="num">{steps.toLocaleString()}</b><span className="small muted">/ {STEP_GOAL.toLocaleString()} steps</span></div>
        <div className="act-row"><span className="act-dot" style={{ background: "#B7F43C" }} /><b className="num">{mins}</b><span className="small muted">/ 30 active min</span></div>
        <div className="act-row"><span className="act-dot" style={{ background: "#38BDF8" }} /><b className="num">{week}</b><span className="small muted">/ {goal} workouts this week</span></div>
        {editing ? (
          <form className="row" style={{ gap: 6 }} onSubmit={(e) => { e.preventDefault(); save(); }}>
            <input className="input sm" style={{ width: 110 }} inputMode="numeric" placeholder="Steps" value={val} onChange={(e) => setVal(e.target.value.replace(/[^\d]/g, ""))} aria-label="Steps today" autoFocus />
            <button className="btn small primary" type="submit">Save</button>
          </form>
        ) : (
          <div className="act-btns">
            <button className="act-btn" onClick={() => setEditing(true)}>{steps ? "Change steps" : "+ Add steps"}</button>
          </div>
        )}
      </div>
    </section>
  );
}

// ---------- For you today ----------
const MOOD_CATS: Record<"strength" | "stretch" | "cardio" | "hiit", string[]> = { strength: ["strength", "gym"], stretch: ["yoga", "pilates", "mobility"], cardio: ["running", "cross"], hiit: ["hiit"] };
const UPPER = ["Chest", "Back", "Shoulders", "Arms"];

/** What to train next, from your last workout: upper body last time → legs and core; legs → upper body; else full body. */
export function nextParts(d: Data): { parts: BodyPart[]; why: string } {
  const last = Object.values(d.workouts).filter((w) => w.status === "completed").sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.finishedAt ?? 0) - (a.finishedAt ?? 0)))[0];
  if (!last) return { parts: ["Full body"], why: "Start with a full-body workout." };
  const did = [...new Set(last.blocks.map((b) => b.part))].filter((p) => p !== "HIIT") as BodyPart[];
  const name = did.length ? did.join(" + ") : last.name || "a workout";
  const upper = did.some((p) => UPPER.includes(p));
  const lower = did.some((p) => p === "Legs" || p === "Glutes");
  const parts: BodyPart[] = upper && lower ? (did.includes("Core") ? ["Back", "Shoulders"] : ["Core", "Shoulders"]) : upper ? ["Legs", "Core"] : lower ? ["Chest", "Back"] : ["Full body"];
  return { parts, why: `${name} last time, so today: ${parts.join(" + ").toLowerCase()}.` };
}

/** Time chips, each "this long or less" (owner: if it says 20 min, it's 20 min or less): 15 = up to 15 min,
 * 20 = 16–20, 30 = 21–30, 45+ = longer. Few ready-made workouts are under 12 min, so the first chip is 15. */
export const TIME_BUCKETS: [number, string][] = [[15, "15 min"], [20, "20 min"], [30, "30 min"], [45, "45+ min"]];
export function timeBucket(m: number): number {
  return m <= 15 ? 15 : m <= 20 ? 20 : m <= 30 ? 30 : 45;
}

export function ForYouToday({ d }: { d: Data }) {
  // Time filter (owner, Dec 10): square chips, tap as many as you like (15 + 20 + 30), tap again to take one off.
  const [times, setTimes] = useState<number[]>([]);
  const fit = defaultFit(d);
  const next = nextParts(d);
  const mins = (w: LibWorkout) => plan(w, fit).minutes;
  const fits = (w: LibWorkout) => !times.length || times.includes(timeBucket(mins(w)));
  const day = Math.floor(Date.now() / 864e5);
  const doneKeys = new Set(Object.values(d.workouts).filter((w) => w.libraryId).map((w) => w.libraryId!));
  const used = new Set<string>();
  // Several reasons, one workout each (owner, Dec 10): after your last workout, short on time, strength, stretch,
  // cardio, something new. Picks turn over daily and never repeat across cards.
  const pick = (pool: LibWorkout[]) => {
    const ok = pool.filter((w) => fits(w) && !used.has(w.key));
    const w = ok.length ? ok[day % ok.length] : undefined;
    if (w) used.add(w.key);
    return w;
  };
  const byCats = (cats: string[]) => LIBRARY.filter((w) => cats.includes(w.cat));
  const ideas: { why: string; w?: LibWorkout }[] = [
    { why: next.parts[0] === "Full body" && !Object.values(d.workouts).some((w) => w.status === "completed") ? "A good first one" : `After ${next.why.split(" last time")[0]}`, w: pick([...new Set(next.parts.flatMap((p) => workoutsFor(p, fit)))]) },
    { why: "Short on time", w: pick(LIBRARY.filter((w) => mins(w) <= 20)) },
    { why: "Go for strength", w: pick(byCats(MOOD_CATS.strength)) },
    { why: "Stretch it out", w: pick(byCats(MOOD_CATS.stretch)) },
    { why: "Get your heart up", w: pick([...byCats(MOOD_CATS.cardio), ...byCats(MOOD_CATS.hiit)]) },
    { why: "Try something new", w: pick(LIBRARY.filter((w) => !doneKeys.has(w.key))) },
  ];
  // With a time picked, fill the row with more that fit (up to 10 cards), so "10 min" really shows the 10s.
  if (times.length) for (let i = 0; i < 10 && ideas.filter((x) => x.w).length < 10; i++) {
    const w = pick(LIBRARY);
    if (!w) break;
    ideas.push({ why: `${TIME_BUCKETS.find((b) => b[0] === timeBucket(mins(w)))![1]}`, w });
  }
  const shown = ideas.filter((x): x is { why: string; w: LibWorkout } => !!x.w);
  const chip = (on: boolean, label: string, onClick: () => void) => <button key={label} className={`chip sq ${on ? "on" : ""}`} aria-pressed={on} onClick={onClick}>{on && <span aria-hidden>✓</span>}{label}</button>;
  return (
    <section className="stack-sm" aria-label="For you today">
      <div className="between"><h2 className="shelf-title" style={{ margin: 0 }}>For you today</h2><Link className="link small" href="/workout">All workouts ›</Link></div>
      <div className="chips nowrap" role="group" aria-label="How long">
        {chip(!times.length, "Any time", () => setTimes([]))}
        {TIME_BUCKETS.map(([m, label]) => chip(times.includes(m), label, () => setTimes(times.includes(m) ? times.filter((x) => x !== m) : [...times, m].sort((a, b) => a - b))))}
      </div>
      {shown.length ? (
        <div className="hscroll shelf-row">
          {shown.map((x) => (
            <div key={x.w.key} className="idea">
              <span className="idea-why">{x.why}</span>
              <ShelfCard w={x.w} fit={fit} />
            </div>
          ))}
        </div>
      ) : (
        <span className="small muted">Nothing that fits {times.map((t) => TIME_BUCKETS.find((b) => b[0] === t)![1]).join(" or ")}. Try another time, or <Link className="link" href="/workout/new">build one</Link>.</span>
      )}
    </section>
  );
}

// ---------- Friends today ----------
export function FriendsToday() {
  const a = useAccount();
  const [st, setSt] = useState<{ friends: Person[]; feed: Activity[]; me: string } | null>(null);
  useEffect(() => {
    if (!a.user) return;
    void (async () => {
      try {
        const f = await loadFriends();
        const feed = await loadFeed(f.friends.map((x) => x.id), 2);
        setSt({ friends: f.friends, feed, me: f.me });
      } catch { setSt({ friends: [], feed: [], me: "" }); }
    })();
  }, [a.user]);
  if (!a.backend) return null;
  if (!a.user || (st && !st.friends.length)) {
    return (
      <Link href="/friends" className="friends-card empty">
        <span className="friends-ic" aria-hidden>👥</span>
        <span className="grow"><b style={{ display: "block" }}>Train with friends</b><span className="small muted">{a.user ? "Add a friend to see what they're doing today, their numbers, and cheer them on." : "Sign in and add friends to see their workouts and cheer them on."}</span></span>
        <span className="link small">{a.user ? "Add ›" : "Sign in ›"}</span>
      </Link>
    );
  }
  if (!st) return null;
  const today = todayKey();
  const rows = st.friends.map((f) => {
    const mine = st.feed.filter((x) => x.user_id === f.id);
    const done = mine.find((x) => x.kind === "workout" && x.day === today) ?? mine.find((x) => x.kind === "workout");
    const planned = mine.find((x) => x.kind === "plan" && x.day === today);
    return { f, done, planned };
  }).sort((x, y) => Number(!!y.done && y.done.day === today) - Number(!!x.done && x.done.day === today));
  return (
    <section className="friends-card" aria-label="Friends today">
      <div className="between"><span className="label">Friends today</span><Link className="link small" href="/friends">All friends ›</Link></div>
      {rows.slice(0, 4).map(({ f, done, planned }) => {
        const cheered = done?.cheers.includes(st.me);
        return (
          <div key={f.id} className="friend-row">
            <span className="avatar sm" style={{ background: f.color }}>{(f.first_name[0] ?? "?").toUpperCase()}</span>
            <span className="grow" style={{ minWidth: 0 }}>
              <b>{f.first_name}</b>
              <span className="small muted" style={{ display: "block" }}>
                {done ? `${done.day === today ? "Did today" : "Yesterday"}: ${done.title}` : planned ? `Plans today: ${planned.title}` : f.last_workout ? `Last workout ${shortDate(f.last_workout)}` : "No workout yet this week"}
                {f.streak ? ` · 🔥 ${f.streak}` : ""}
              </span>
              {done?.detail && <span className="small num" style={{ display: "block" }}>{done.detail}</span>}
            </span>
            {done && <button className={`chip sm ${cheered ? "on" : ""}`} aria-pressed={cheered} aria-label={cheered ? "Take back cheer" : `Cheer ${f.first_name}`}
              onClick={async () => { await cheer(done.id, !cheered, f.id); setSt((s) => s && ({ ...s, feed: s.feed.map((x) => (x.id === done.id ? { ...x, cheers: cheered ? x.cheers.filter((c) => c !== s.me) : [...x.cheers, s.me] } : x)) })); }}>👏 {done.cheers.length || ""}</button>}
          </div>
        );
      })}
    </section>
  );
}

// ---------- Explore: one tap to every part of the app ----------
export function ExploreGrid({ d }: { d: Data }) {
  const today = todayKey();
  const j = d.journal[today];
  const read = d.learn.read.length;
  const goals = d.goals.length + (d.weightGoal ? 1 : 0);
  const done = Object.values(d.workouts).filter((w) => w.status === "completed").length;
  const tiles = [
    { href: "/workout", ic: "🏋️", name: "Workouts", sub: `${LIBRARY.length} ready-made` },
    { href: "/learn", ic: "📚", name: "Educate", sub: `${read} of ${LESSONS.length} read` },
    { href: "/journal", ic: "📝", name: "Journal", sub: j && (j.notes || j.meals.length || j.mood) ? "Logged today ✓" : "How did today go?" },
    { href: "/goals", ic: "🎯", name: "Goals", sub: goals ? `${goals} set` : "Set one" },
    { href: "/progress", ic: "📈", name: "Progress", sub: `${done} workouts` },
    { href: "/friends", ic: "👥", name: "Friends", sub: "Cheer & share" },
  ];
  return (
    <section className="stack-sm" aria-label="Explore">
      <span className="label">Explore</span>
      <div className="explore-grid">
        {tiles.map((t) => (
          <Link key={t.href} href={t.href} className="explore-tile">
            <span className="explore-ic" aria-hidden>{t.ic}</span>
            <b>{t.name}</b>
            <span className="small muted">{t.sub}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

// ---------- Quick log (owner, Dec 10): log the day in one tap without opening the Journal ----------
const MEAL_KINDS: [MealCategory, string, string][] = [["breakfast", "Breakfast", "🍳"], ["lunch", "Lunch", "🥗"], ["dinner", "Dinner", "🍽"], ["snack", "Snack", "🍎"], ["beverage", "Drink", "🥤"]];
const MOODS = ["😫", "😕", "😐", "🙂", "😄"];
type LogKind = "meal" | "water" | "steps" | "weight" | "mood";

export function QuickLog({ d }: { d: Data }) {
  const today = todayKey();
  const e = d.journal[today];
  const [open, setOpen] = useState<LogKind | null>(null);
  const [text, setText] = useState("");
  const [cat, setCat] = useState<MealCategory>(() => { const h = new Date().getHours(); return h < 11 ? "breakfast" : h < 15 ? "lunch" : h < 21 ? "dinner" : "snack"; });
  const [num, setNum] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const set = (fn: (x: JournalEntry) => void, msg?: string) => {
    update((x) => { const j = (x.journal[today] ??= blankEntry(today)); fn(j); j.updatedAt = Date.now(); });
    if (msg) { setSaved(msg); setTimeout(() => setSaved(null), 1800); }
  };
  const meals = e?.meals.filter((m) => m.text.trim()).length ?? 0;
  const items: { k: LogKind; ic: string; name: string; sub: string }[] = [
    { k: "meal", ic: "🍽", name: "Meal", sub: meals ? `${meals} today` : "Log" },
    { k: "water", ic: "💧", name: "Water", sub: e?.water ? `${e.water} cups` : "Log" },
    { k: "steps", ic: "👣", name: "Steps", sub: e?.steps ? e.steps.toLocaleString() : "Log" },
    { k: "weight", ic: "⚖️", name: "Weight", sub: e?.weight ? `${e.weight} lb` : "Log" },
    { k: "mood", ic: e?.mood ? MOODS[e.mood - 1] : "😊", name: "Mood", sub: e?.mood ? "Saved" : "Log" },
  ];
  const openIt = (k: LogKind) => { setOpen(k); setText(""); setNum(k === "steps" ? String(e?.steps ?? "") : k === "weight" ? String(e?.weight ?? "") : ""); };
  const close = () => setOpen(null);
  const time = () => { const t = new Date(); return `${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`; };
  return (
    <section className="quicklog" aria-label="Quick log">
      <div className="between"><span className="label">Quick log</span>{saved ? <span className="small accent">{saved}</span> : <Link className="link small" href="/journal">Journal ›</Link>}</div>
      <div className="ql-row">
        {items.map((it) => (
          <button key={it.k} className={`ql-btn ${it.sub !== "Log" ? "on" : ""}`} onClick={() => openIt(it.k)} aria-label={`Log ${it.name.toLowerCase()}: ${it.sub}`}>
            <span className="ql-ic" aria-hidden>{it.ic}</span><b>{it.name}</b><span className="ql-sub num">{it.sub}</span>
          </button>
        ))}
      </div>
      {open && (
        <div className="sheet-back" onClick={close}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label={`Log ${open}`} onClick={(ev) => ev.stopPropagation()}>
            <div className="between"><h2 className="h2">{items.find((x) => x.k === open)!.ic} {open === "meal" ? "What did you eat?" : open === "water" ? "Water today" : open === "steps" ? "Steps today" : open === "weight" ? "Body weight" : "How do you feel today?"}</h2><button className="icon-btn sm" aria-label="Close" onClick={close}>✕</button></div>
            {open === "meal" && (
              <form className="stack-sm" onSubmit={(ev) => { ev.preventDefault(); if (!text.trim()) return; set((j) => { j.meals.push({ uid: uid(), cat, time: time(), text: text.trim() }); }, `${MEAL_KINDS.find((m) => m[0] === cat)![1]} saved ✓`); close(); }}>
                <div className="chips">{MEAL_KINDS.map(([k, l, ic]) => <button type="button" key={k} className={`chip sm ${cat === k ? "on" : ""}`} aria-pressed={cat === k} onClick={() => setCat(k)}>{ic} {l}</button>)}</div>
                <input className="input" placeholder="Chicken, rice and broccoli" value={text} onChange={(ev) => setText(ev.target.value)} aria-label="What you ate" autoFocus />
                <button className="btn primary block" type="submit" disabled={!text.trim()}>Save</button>
              </form>
            )}
            {open === "water" && (
              <div className="stack-sm" style={{ alignItems: "center" }}>
                <div className="row" style={{ gap: 18, alignItems: "center" }}>
                  <button className="ql-step" aria-label="One cup less" onClick={() => set((j) => { j.water = Math.max(0, (j.water ?? 0) - 1); })}>−</button>
                  <span className="num" style={{ fontFamily: "var(--font-head)", fontSize: 44, fontWeight: 800 }}>{e?.water ?? 0}</span>
                  <button className="ql-step" aria-label="One cup more" onClick={() => set((j) => { j.water = (j.water ?? 0) + 1; })}>+</button>
                </div>
                <span className="small muted">cups · about 8 a day is a good aim</span>
                <button className="btn primary block" onClick={close}>Done</button>
              </div>
            )}
            {(open === "steps" || open === "weight") && (
              <form className="stack-sm" onSubmit={(ev) => { ev.preventDefault(); const n = Number(num); if (!n) return; set((j) => { if (open === "steps") j.steps = Math.round(n); else j.weight = Math.round(n * 10) / 10; }, open === "steps" ? "Steps saved ✓" : "Weight saved ✓"); close(); }}>
                <input className="input" inputMode={open === "steps" ? "numeric" : "decimal"} placeholder={open === "steps" ? "e.g. 6400" : "lb"} value={num} onChange={(ev) => setNum(ev.target.value.replace(open === "steps" ? /[^\d]/g : /[^\d.]/g, ""))} aria-label={open === "steps" ? "Steps today" : "Body weight in pounds"} autoFocus />
                {open === "steps" && <span className="small muted">From your watch or phone&apos;s Health app. Automatic once there&apos;s a GIDDIT iPhone app.</span>}
                <button className="btn primary block" type="submit" disabled={!Number(num)}>Save</button>
              </form>
            )}
            {open === "mood" && (
              <div className="mood-pick">
                {MOODS.map((m, i) => <button key={m} className={e?.mood === i + 1 ? "on" : ""} aria-label={`Mood ${i + 1} of 5`} onClick={() => { set((j) => { j.mood = i + 1; }, "Mood saved ✓"); close(); }}>{m}</button>)}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
