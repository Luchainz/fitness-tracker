"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Screen } from "@/components/Chrome";
import { AppHeader } from "@/components/Brand";
import { DailySummary, DateBar, FoodLink, Timeline, VoiceLog } from "@/components/JournalFuel";
import { DayLog, type LogKind } from "@/components/DayLog";
import { shortDate, todayKey } from "@/lib/dates";
import { FEELINGS, MOODS, hasContent, workoutLength } from "@/lib/journal";
import type { Data } from "@/lib/types";
import { sortedWorkouts } from "@/lib/workouts";

// Journal & Fuel (3.8, Master UI Dec 12): date bar, daily summary, voice/text logging, an editable timeline and the
// food bank for any day (?date=), plus All entries. Always private.
export default function Journal() {
  return (
    <Suspense>
      <Screen>{(d) => <Body d={d} />}</Screen>
    </Suspense>
  );
}



function Body({ d }: { d: Data }) {
  const params = useSearchParams();
  const router = useRouter();
  const today = todayKey();
  const date = params.get("date") || today;
  const [tab, setTab] = useState<"entry" | "all">(params.get("tab") === "all" ? "all" : "entry");
  const workoutDays = new Set(sortedWorkouts(d).filter((w) => w.status === "completed" && (w.note.trim() || w.feeling || w.effort)).map((w) => w.date));
  const days = [...new Set([...Object.values(d.journal).filter(hasContent).map((e) => e.date), ...workoutDays])].sort().reverse();

  return (
    <>
      <AppHeader d={d} />
      <div className="between">
        <h1 className="title">Journal</h1>
        <Link href="/progress" className="pill-link">12-week trends ›</Link>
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

function Entry({ d, date }: { d: Data; date: string }) {
  const params = useSearchParams();
  const start = params.get("open") as LogKind | null;
  const workouts = sortedWorkouts(d).filter((w) => w.date === date && w.status !== "planned");
  return (
    <>
      <DateBar date={date} />
      <DailySummary d={d} date={date} />
      <VoiceLog d={d} date={date} />
      <FoodLink d={d} date={date} />
      <Timeline d={d} date={date} />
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

      <DayLog d={d} date={date} full cards={false} start={start} />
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
