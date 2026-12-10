"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { MicButton } from "@/components/MicButton";
import { MediaStrip } from "@/components/MediaStrip";
import { mediaWhere } from "@/lib/media";
import { fromKey, shortDate, todayKey } from "@/lib/dates";
import { DAY_TAGS, FEELINGS, MOODS, blankEntry, hasContent, workoutLength } from "@/lib/journal";
import { uid, update } from "@/lib/store";
import type { Data, JournalEntry, Meal, MealCategory } from "@/lib/types";
import { sortedWorkouts } from "@/lib/workouts";

// Journal (3.8): today's entry (or any day's, ?date=) and All entries. Always private.
export default function Journal() {
  return (
    <Suspense>
      <Screen>{(d) => <Body d={d} />}</Screen>
    </Suspense>
  );
}

const WAKE = ["Drained", "Tired", "Okay", "Good", "Great"];
const CATS: { k: MealCategory; label: string; emoji: string; hint: string }[] = [
  { k: "breakfast", label: "Breakfast", emoji: "🍳", hint: "What did you have?" },
  { k: "lunch", label: "Lunch", emoji: "🥗", hint: "What did you have?" },
  { k: "dinner", label: "Dinner", emoji: "🍽", hint: "What did you have?" },
  { k: "snack", label: "Snack", emoji: "🥜", hint: "e.g. a handful of nuts" },
  { k: "beverage", label: "Beverage", emoji: "☕", hint: "What did you drink? e.g. tea, coffee, shake" },
];


function Body({ d }: { d: Data }) {
  const params = useSearchParams();
  const router = useRouter();
  const today = todayKey();
  const date = params.get("date") || today;
  const [tab, setTab] = useState<"entry" | "all">(params.get("tab") === "all" ? "all" : "entry");
  const workoutDays = new Set(sortedWorkouts(d).filter((w) => w.status === "completed" && (w.note.trim() || w.feeling)).map((w) => w.date));
  const days = [...new Set([...Object.values(d.journal).filter(hasContent).map((e) => e.date), ...workoutDays])].sort().reverse();

  return (
    <>
      <div className="between">
        <div className="row" style={{ gap: 12 }}>
        <BackButton href="/more" label="Back to More" />
        <div>
          <span className="label">Journal</span>
          <h1 className="title">{shortDate(date)}{date === today ? "" : `, ${fromKey(date).getFullYear()}`}</h1>
        </div>
        </div>
        {tab === "entry" && <SaveButton />}
      </div>
      <div className="seg" role="tablist" style={{ alignSelf: "flex-start" }}>
        <button role="tab" aria-selected={tab === "entry"} className={tab === "entry" ? "on" : ""} onClick={() => setTab("entry")}>{date === today ? "Today's entry" : "This day"}</button>
        <button role="tab" aria-selected={tab === "all"} className={tab === "all" ? "on" : ""} onClick={() => setTab("all")}>All entries ({days.length})</button>
      </div>
      {tab === "entry"
        ? <Entry key={date} d={d} date={date} />
        : <AllEntries d={d} days={days} open={(k) => { setTab("entry"); router.push(k === today ? "/journal" : `/journal?date=${k}`); }} />}
    </>
  );
}

function SaveButton() {
  const [saved, setSaved] = useState(false);
  useEffect(() => { if (saved) { const t = setTimeout(() => setSaved(false), 1800); return () => clearTimeout(t); } }, [saved]);
  // Everything already saves as you type; the button is the reassurance the spec asks for.
  return <button className="btn small primary" onClick={() => setSaved(true)}>{saved ? "Saved ✓" : "Save"}</button>;
}

function Entry({ d, date }: { d: Data; date: string }) {
  const e = d.journal[date] ?? blankEntry(date);
  const [undo, setUndo] = useState<{ meal: Meal; index: number } | null>(null);
  const undoTimer = useRef<number | undefined>(undefined);
  const set = (fn: (x: JournalEntry) => void) =>
    update((dd) => {
      const x = dd.journal[date] ?? blankEntry(date);
      fn(x);
      x.updatedAt = Date.now();
      dd.journal[date] = x;
    });
  const workouts = sortedWorkouts(d).filter((w) => w.date === date && w.status !== "planned");
  const hours = e.sleepMin ? Math.floor(e.sleepMin / 60) : "";
  const mins = e.sleepMin ? e.sleepMin % 60 : "";
  const num = (v: string) => (v.trim() === "" ? undefined : Math.max(0, Number(v.replace(/[^\d.]/g, "")) || 0));

  const removeMeal = (i: number) => {
    const meal = e.meals[i];
    set((x) => { x.meals.splice(i, 1); });
    setUndo({ meal, index: i });
    window.clearTimeout(undoTimer.current);
    undoTimer.current = window.setTimeout(() => setUndo(null), 6000);
  };

  const [open, setOpen] = useState<null | "food" | "notes" | "body" | "files">(null);
  const files = mediaWhere(d, (m) => m.where === "journal" && m.date === date);
  const meals = e.meals.filter((m) => m.text.trim()).length;
  const tiles = [
    { k: "food" as const, emoji: "🍽", name: "Food", sub: meals ? `${meals} logged` : "What you ate" },
    { k: "notes" as const, emoji: "📝", name: "Notes", sub: e.notes.trim() ? "Written" : "Anything else" },
    { k: "files" as const, emoji: "📎", name: "Photos & files", sub: files.length ? `${files.length} added` : "Optional" },
    { k: "body" as const, emoji: "😴", name: "Sleep & weight", sub: [e.sleepMin ? `${Math.floor(e.sleepMin / 60)}h ${e.sleepMin % 60}m` : "", e.weight ? `${e.weight} lb` : "", e.water ? `${e.water} cups water` : "", e.steps ? `${e.steps.toLocaleString()} steps` : ""].filter(Boolean).join(" · ") || "Optional" },
  ];

  return (
    <>
      {workouts.map((w) => (
        <Link key={w.id} href={`/day/${w.id}`} className="card journal">
          <span className="small muted">From your workout · saved when you finished</span>
          <span className="row" style={{ gap: 8 }}>
            {w.feeling ? <span style={{ fontSize: 22 }} aria-hidden>{FEELINGS[w.feeling]}</span> : null}
            <b>{w.name} · {workoutLength(w)}{w.kind && w.kind !== w.name ? ` · ${w.kind}` : ""}</b>
          </span>
          {w.note.trim() ? <span style={{ whiteSpace: "pre-wrap" }}>{w.note}</span> : <span className="small muted">No note written.</span>}
          <span className="small accent">Linked to this workout · tap to open it</span>
        </Link>
      ))}

      {/* 1. Quick check-in: two taps and you're done. */}
      <section className="card" style={{ gap: 12 }}>
        <div className="between">
          <span className="card-title">How was today?</span>
          {e.mood ? <span className="small accent">Saved ✓</span> : <span className="small muted">One tap</span>}
        </div>
        <div className="mood-row" role="group" aria-label="How was today">
          {MOODS.map((m) => (
            <button key={m.v} className={e.mood === m.v ? "on" : ""} aria-pressed={e.mood === m.v} onClick={() => set((x) => { x.mood = x.mood === m.v ? undefined : m.v; })}>
              <span aria-hidden>{m.e}</span>{m.t}
            </button>
          ))}
        </div>
        <span className="small muted">Tap any that fit</span>
        <div className="chips" style={{ gap: 6 }}>
          {DAY_TAGS.map((t) => {
            const on = !!e.tags?.includes(t);
            return (
              <button key={t} className={`chip ${on ? "on" : ""}`} style={{ height: 36 }} aria-pressed={on}
                onClick={() => set((x) => { const cur = x.tags ?? []; x.tags = on ? cur.filter((y) => y !== t) : [...cur, t]; })}>{t}</button>
            );
          })}
        </div>
        {(e.mood || e.tags?.length) ? <span className="small muted">That&apos;s all you need. Add more below only if you want to.</span> : null}
      </section>

      {/* 2. Add more, one thing at a time. */}
      <div className="j-tiles">
        {tiles.map((t) => (
          <button key={t.k} className={`j-tile ${open === t.k ? "on" : ""}`} aria-expanded={open === t.k} onClick={() => setOpen(open === t.k ? null : t.k)}>
            <span className="j-emoji" aria-hidden>{t.emoji}</span>
            <b>{t.name}</b>
            <span className="small muted">{t.sub}</span>
          </button>
        ))}
      </div>

      {open === "food" && (
        <section className="card">
          <span className="label">Food · tap what you had</span>
          {e.meals.map((m, i) => {
            const c = CATS.find((x) => x.k === m.cat)!;
            return (
              <div key={m.uid} className="stack-sm" style={{ borderTop: i ? "1px solid var(--divider)" : 0, paddingTop: i ? 10 : 0 }}>
                <div className="row">
                  <span className={`tag ${m.cat === "beverage" ? "blue" : "green"}`} style={{ fontSize: 12, padding: "5px 9px" }}><span aria-hidden>{c.emoji}</span>&nbsp;{c.label}</span>
                  <input className="input sm" type="time" style={{ width: 118 }} value={m.time} aria-label={`${c.label} time`} onChange={(ev) => set((x) => { x.meals[i].time = ev.target.value; })} />
                  <span className="grow" />
                  <button className="icon-btn sm plain" aria-label={`Remove ${c.label}`} onClick={() => removeMeal(i)}>×</button>
                </div>
                <input className="input sm" placeholder={c.hint} value={m.text} autoFocus={!m.text && i === e.meals.length - 1} aria-label={`${c.label}: what you had`} onChange={(ev) => set((x) => { x.meals[i].text = ev.target.value; })} />
              </div>
            );
          })}
          {undo && (
            <div className="row small" role="status">
              <span className="grow muted">{CATS.find((x) => x.k === undo.meal.cat)!.label} removed</span>
              <button className="link" onClick={() => { set((x) => { x.meals.splice(Math.min(undo.index, x.meals.length), 0, undo.meal); }); setUndo(null); }}>Undo</button>
            </div>
          )}
          <div className="chips" style={{ gap: 6 }}>
            {CATS.map((c) => (
              <button key={c.k} className="chip" style={{ height: 36, borderStyle: "dashed", background: "transparent" }}
                onClick={() => set((x) => { x.meals.push({ uid: uid(), cat: c.k, time: "", text: "" }); })}>
                <span aria-hidden>{c.emoji}</span> + {c.label}
              </button>
            ))}
          </div>
        </section>
      )}

      {open === "notes" && (
        <section className="card">
          <span className="label">Notes</span>
          <textarea className="textarea" autoFocus value={e.notes} placeholder="How training felt, stress, soreness, wins…" onChange={(ev) => set((x) => { x.notes = ev.target.value; })} aria-label="Notes" />
          <MicButton label="Speak a note" onText={(t) => set((x) => { x.notes = x.notes ? `${x.notes.trimEnd()} ${t}` : t; })} />
        </section>
      )}

      {open === "files" && (
        <section className="card">
          <span className="label">Photos, videos &amp; files</span>
          <MediaStrip items={files} owner={{ where: "journal", date }} accept="*/*" addLabel="📎 Add a photo, video or file" size={72} />
          <span className="small faint">Saved on this phone only, like the rest of your journal&apos;s photos.</span>
        </section>
      )}

      {open === "body" && (
        <section className="card" style={{ gap: 14 }}>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div className="stack-sm" style={{ gap: 6 }}>
              <span className="label">Sleep last night</span>
              <div className="row" style={{ gap: 6 }}>
                <input className="input sm" style={{ width: 52 }} inputMode="numeric" placeholder="7" aria-label="Hours slept" value={hours}
                  onChange={(ev) => set((x) => { const h = num(ev.target.value); x.sleepMin = h === undefined && !mins ? undefined : (h ?? 0) * 60 + Number(mins || 0); })} />
                <span className="small muted">h</span>
                <input className="input sm" style={{ width: 52 }} inputMode="numeric" placeholder="30" aria-label="Minutes slept" value={mins}
                  onChange={(ev) => set((x) => { const m = Math.min(59, num(ev.target.value) ?? 0); x.sleepMin = Number(hours || 0) * 60 + m || undefined; })} />
                <span className="small muted">m</span>
              </div>
            </div>
            <div className="stack-sm" style={{ gap: 6 }}>
              <span className="label">Body weight</span>
              <div className="row" style={{ gap: 6 }}>
                <input className="input sm" inputMode="decimal" placeholder="lb" aria-label="Body weight in pounds" value={e.weight ?? ""}
                  onChange={(ev) => set((x) => { x.weight = num(ev.target.value); })} />
                <span className="small muted">lb</span>
              </div>
            </div>
          </div>
          <span className="label">How I felt waking up</span>
          <div className="row" style={{ gap: 6 }}>
            {WAKE.map((w, i) => (
              <button key={w} className={`chip ${e.wake === i + 1 ? "on" : ""}`} style={{ flex: 1, justifyContent: "center", padding: 0, height: 44, flexDirection: "column", gap: 0, fontSize: 11 }}
                aria-pressed={e.wake === i + 1} onClick={() => set((x) => { x.wake = x.wake === i + 1 ? undefined : i + 1; })}>
                <b style={{ fontSize: 15 }}>{i + 1}</b>{w}
              </button>
            ))}
          </div>
          <span className="small faint">Your journal and body weight are only ever seen by you.</span>
        </section>
      )}
    </>
  );
}

function AllEntries({ d, days, open }: { d: Data; days: string[]; open: (k: string) => void }) {
  const [filter, setFilter] = useState<"all" | "workout" | "notes">("all");
  const today = todayKey();
  const ws = sortedWorkouts(d).filter((w) => w.status === "completed");
  const list = days.filter((k) => {
    const has = ws.some((w) => w.date === k);
    return filter === "all" || (filter === "workout" ? has : !has);
  });
  return (
    <>
      <div className="chips">
        {([["all", "All"], ["workout", "With a workout"], ["notes", "Notes only"]] as const).map(([k, l]) => (
          <button key={k} className={`chip ${filter === k ? "on" : ""}`} aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>
        ))}
      </div>
      {!days.includes(today) && <button className="btn dashed" onClick={() => open(today)}>+ New entry for today</button>}
      {list.length === 0 && <span className="small muted">No entries here yet.</span>}
      {list.map((k) => {
        const e = d.journal[k];
        const w = ws.find((x) => x.date === k);
        const meals = e?.meals.filter((m) => m.text.trim()).length ?? 0;
        const note = e?.notes.trim() || w?.note.trim() || "";
        const bits = [meals ? `${meals} meal${meals === 1 ? "" : "s"}` : "", e?.sleepMin ? `slept ${Math.floor(e.sleepMin / 60)}h ${String(e.sleepMin % 60).padStart(2, "0")}m` : ""].filter(Boolean);
        return (
          <button key={k} className="card" style={{ textAlign: "left", border: 0 }} onClick={() => open(k)}>
            <span className="between">
              <b>{shortDate(k)}{k === today ? " · Today" : ""}</b>
              {e?.mood ? <span aria-hidden style={{ fontSize: 20 }}>{MOODS.find((m) => m.v === e.mood)!.e}</span> : w?.feeling ? <span aria-hidden style={{ fontSize: 20 }}>{FEELINGS[w.feeling]}</span> : null}
            </span>
            {w && <span className="tag" style={{ alignSelf: "flex-start", background: "#221A3A", color: "#A98BFF" }}>🏋 {w.kind || w.name} · {workoutLength(w)}</span>}
            {note && <span className="small" style={{ color: "var(--text-2)", overflow: "hidden", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical" }}>{note}</span>}
            {e?.tags?.length ? <span className="small" style={{ color: "var(--text-2)" }}>{e.tags.join(" · ")}</span> : null}
            {bits.length > 0 && <span className="small muted">{bits.join(" · ")}</span>}
          </button>
        );
      })}
      <span className="small faint">Your journal is private, always.</span>
    </>
  );
}
