"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Screen } from "@/components/Chrome";
import { AppHeader } from "@/components/Brand";
import { ActionMenu, MI } from "@/components/ActionMenu";
import { Notebook, nbRowsFor } from "@/components/Notebook";
import { update } from "@/lib/store";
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

  const [more, setMore] = useState(params.get("open") ? true : false);
  const [editing, setEditing] = useState(false);
  const goAll = (on: boolean) => { setTab(on ? "all" : "entry"); };
  const off = new Set(d.journalRows ?? []);
  const toggleRow = (k: string) => update((x) => {
    const s = new Set(x.journalRows ?? []);
    if (s.has(k)) s.delete(k); else s.add(k);
    x.journalRows = [...s];
  });

  return (
    <>
      <AppHeader d={d} />
      <div className="between">
        <h1 className="title">{tab === "all" ? "All entries" : "Journal"}</h1>
        <ActionMenu label="Journal" top={[
          { icon: MI.edit, label: "Edit page", onClick: () => { setTab("entry"); setEditing(true); }, close: true },
          { icon: MI.list, label: tab === "all" ? "This day" : "All entries", onClick: () => goAll(tab !== "all"), close: true },
          { icon: MI.history, label: "Trends", onClick: () => router.push("/progress"), close: true },
        ]} groups={[[
          { icon: MI.add, label: more ? "Hide more logs" : "More logs", sub: "Sleep, weight, steps, mood", onClick: () => { setTab("entry"); setMore(!more); } },
        ]]} />
      </div>
      {tab === "all" ? (
        <AllEntries d={d} days={days} open={(k) => { setTab("entry"); router.push(k === today ? "/journal" : `/journal?date=${k}`); }} />
      ) : (
        <>
          {editing && (
            <section className="card nb-edit">
              <div className="between"><b>Rows on your page</b><button className="btn small" onClick={() => setEditing(false)}>Done</button></div>
              <div className="chips">
                {nbRowsFor(d).map((r) => (
                  <button key={r.k} className={`chip ${off.has(r.k) ? "" : "on"}`} aria-pressed={!off.has(r.k)} onClick={() => toggleRow(r.k)}>{off.has(r.k) ? "" : "✓ "}{r.t}</button>
                ))}
              </div>
            </section>
          )}
          <Notebook key={date} d={d} date={date} />
          {more && <DayLog d={d} date={date} full cards={false} start={params.get("open") as LogKind | null} />}
          <span className="small faint" style={{ textAlign: "center" }}>Private, always.</span>
        </>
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
            {w && <span className="tag" style={{ alignSelf: "flex-start", background: "var(--bg-subtle)", color: "var(--text-primary)" }}>{w.kind || w.name} · {workoutLength(w)}</span>}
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
