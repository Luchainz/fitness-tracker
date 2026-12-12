"use client";

// Opening a shared workout or program link (owner, Dec 9). Shows what's in it, then: save the workout to Made by me,
// start it now, put it on a date, or start the program on your calendar. Nothing is added until you tap.
import { weightRange } from "@/components/ExerciseControls";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { shortDate, todayKey } from "@/lib/dates";
import { DAY_SHORT, savePlanFrom } from "@/lib/mine";
import { nextMonday, programWorkouts } from "@/lib/programs";
import { readShared, sharedBlocks, type Shared } from "@/lib/share";
import { uid, update } from "@/lib/store";
import type { Data, ProgramRun, Workout } from "@/lib/types";

export default function ImportPage() {
  return <Screen>{(d) => <Body d={d} />}</Screen>;
}

function Body({ d }: { d: Data }) {
  void d;
  const router = useRouter();
  const [o, setO] = useState<Shared | null | undefined>(undefined);
  const [date, setDate] = useState(todayKey());
  const [msg, setMsg] = useState("");
  useEffect(() => { setO(readShared(window.location.hash)); }, []);

  if (o === undefined) return null;
  if (!o) {
    return (
      <div className="stack" style={{ paddingTop: 40 }}>
        <h1 className="title">This link didn&apos;t open</h1>
        <span className="muted">It may have been cut short when it was copied. Ask for it again.</span>
        <Link className="btn primary" href="/">Go to Home</Link>
      </div>
    );
  }

  if (o.t === "p") {
    const c = o.c;
    const start = () => {
      const id = uid(), monday = nextMonday();
      const run: ProgramRun = { ...c, id, status: "active", startDate: monday, createdAt: Date.now() };
      update((dd) => {
        for (const p of dd.programs) if (p.status === "active") p.status = "ended";
        dd.programs.push(run);
        for (const w of programWorkouts(run, id, monday)) dd.workouts[w.id] = w;
      });
      setMsg(`Started ✓ on your calendar from ${shortDate(monday)}`);
    };
    return (
      <>
        <div className="head"><BackButton href="/" /><div className="grow"><span className="label">A program{o.from ? ` from ${o.from}` : ""}</span><h1 className="title">{c.name}</h1></div></div>
        <section className="card">
          <b>{c.weeks} weeks · {c.days} days a week</b>
          <span className="small muted">Every day goes on your calendar from next Monday. You can open and change any day.</span>
        </section>
        {msg ? <><span className="accent" role="status">{msg}</span><Link className="btn primary block" href="/progress">See it on the calendar</Link></>
          : <button className="btn primary block big" onClick={start}>Start this program</button>}
      </>
    );
  }

  if (o.t === "m") {
    const save = () => { const id = savePlanFrom(o); router.push(`/programs/mine?id=${id}`); };
    return (
      <>
        <div className="head"><BackButton href="/" /><div className="grow"><span className="label">A plan{o.from ? ` from ${o.from}` : ""}</span><h1 className="title">{o.name}</h1></div></div>
        <section className="card" style={{ gap: 6 }}>
          {DAY_SHORT.map((day, i) => (
            <div key={day} className="between small">
              <b>{day}</b>
              <span className={o.days[i]?.length ? "" : "muted"}>{o.days[i]?.length ? o.days[i].map((k) => o.ws[k]?.name).join(" + ") : "Rest"}</span>
            </div>
          ))}
        </section>
        <span className="small muted">It goes in your plans. Change any day, then start it when you&apos;re ready.</span>
        <button className="btn primary block big" onClick={save}>Save to my plans</button>
      </>
    );
  }

  const blocks = sharedBlocks(o, uid);
  const sets = blocks.reduce((n, b) => n + b.exercises.reduce((m, e) => m + e.sets.length, 0), 0);
  const make = (status: Workout["status"], day: string): Workout => ({
    id: uid(), name: o.name, kind: o.kind, date: day, status, createdAt: Date.now(), elapsedMs: 0,
    startedAt: status === "in_progress" ? Date.now() : undefined, runningSince: status === "in_progress" ? Date.now() : undefined,
    blocks: sharedBlocks(o, uid), extras: [], note: "",
  });
  const save = () => {
    update((dd) => { const id = uid(); dd.routines[id] = { id, name: o.name, kind: o.kind, blocks: sharedBlocks(o, uid), createdAt: Date.now(), timesUsed: 0 }; });
    setMsg("Saved ✓ in My workouts & plans");
  };
  const put = (status: Workout["status"]) => {
    const w = make(status, status === "in_progress" ? todayKey() : date);
    update((dd) => { dd.workouts[w.id] = w; });
    router.push(`/workout/${w.id}`);
  };

  return (
    <>
      <div className="head"><BackButton href="/" /><div className="grow"><span className="label">A workout{o.from ? ` from ${o.from}` : ""}</span><h1 className="title">{o.name}</h1></div></div>
      <section className="card" style={{ gap: 6 }}>
        <span className="small muted">{blocks.reduce((n, b) => n + b.exercises.length, 0)} exercises · {sets} sets</span>
        {blocks.flatMap((b) => b.exercises).map((e) => (
          <div key={e.uid} className="between small">
            <span>{e.name}</span>
            <span className="muted">{e.sets.length} × {e.kind === "timed" ? `${e.sets[0]?.target ?? 0} s` : e.sets[0]?.target} · {weightRange(e.sets, e.equipment)}</span>
          </div>
        ))}
      </section>
      <button className="btn primary block big" onClick={() => put("in_progress")}>Start now</button>
      <div className="row" style={{ gap: 8 }}>
        <input className="input grow" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Day to do it" />
        <button className="btn" onClick={() => put("planned")}>Put on this day</button>
      </div>
      <button className="btn block" onClick={save} disabled={!!msg}>{msg || "Save to my workouts"}</button>
    </>
  );
}
