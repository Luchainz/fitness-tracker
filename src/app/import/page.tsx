"use client";

// Opening a shared workout or program link (owner, Dec 9). Shows what's in it, then: save the workout to Made by me,
// start it now, put it on a date, or start the program on your calendar. Nothing is added until you tap.
import { weightRange } from "@/components/ExerciseControls";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { shortDate, todayKey } from "@/lib/dates";
import { editCollection, newCollection } from "@/lib/collections";
import { DAY_SHORT, keepWorkout, savePlanFrom } from "@/lib/mine";
import { nextMonday, programWorkouts } from "@/lib/programs";
import { readShared, sharedBlocks, type Shared } from "@/lib/share";
import { countSave, reportItem } from "@/lib/members";
import { uid, update } from "@/lib/store";
import { SharedMealsView } from "@/components/food/SharedMeals";
import type { Data, ProgramRun, Workout } from "@/lib/types";

export default function ImportPage() {
  return <Screen>{(d) => <><Body d={d} /><MemberReport /></>}</Screen>;
}

/** Opened from Made by members: who shared it, and a quiet Report (hides it until an admin checks). */
function MemberReport() {
  const [mid, setMid] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  useEffect(() => { setMid(new URLSearchParams(window.location.search).get("m")); }, []);
  if (!mid) return null;
  return done
    ? <span className="small muted" role="status">Thanks. It&apos;s hidden while we check it.</span>
    : <button className="link small" style={{ alignSelf: "flex-start", color: "var(--text-muted)" }} onClick={async () => { await reportItem(mid); setDone(true); }}>Report this</button>;
}

function Body({ d }: { d: Data }) {
  void d;
  const router = useRouter();
  const [o, setO] = useState<Shared | null | undefined>(undefined);
  const [date, setDate] = useState(todayKey());
  const [msg, setMsg] = useState("");
  const [mid, setMid] = useState<string | null>(null); // opened from Made by members
  useEffect(() => { setO(readShared(window.location.hash)); setMid(new URLSearchParams(window.location.search).get("m")); }, []);
  const saved = () => { if (mid) void countSave(mid); };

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

  if (o.t === "f") return <SharedMealsView o={o} onSaved={saved} />;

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
    const save = () => { saved(); const id = savePlanFrom(o); router.push(`/programs/mine?id=${id}`); };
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

  if (o.t === "x") {
    const saveAll = () => { saved(); update((dd) => { for (const [id] of o.x) if (!dd.favourites.includes(id)) dd.favourites.push(id); }); setMsg("Saved ✓ in Saved › Exercises"); };
    const build = () => { update((dd) => { for (const [id] of o.x) if (!dd.picks.includes(id)) dd.picks.push(id); }); router.push("/workout/new"); };
    const one = o.x.length === 1;
    return (
      <>
        <div className="head"><BackButton href="/" /><div className="grow"><span className="label">{one ? "An exercise" : `${o.x.length} exercises`}{o.from ? ` from ${o.from}` : ""}</span><h1 className="title">{one ? o.x[0][1] : "Good together"}</h1></div></div>
        <section className="card song-list" style={{ gap: 0 }}>
          {o.x.map(([id, name]) => (
            <Link key={id} className="set-row saved-link" href={`/exercises/${encodeURIComponent(id)}`}><b>{name}</b><span className="grow" /><span aria-hidden>›</span></Link>
          ))}
        </section>
        <button className="btn primary block big" onClick={build}>Build a workout with {one ? "it" : "these"}</button>
        <button className="btn block" onClick={saveAll} disabled={!!msg}>{msg || (one ? "Save it" : "Save all")}</button>
      </>
    );
  }

  if (o.t === "c") {
    const save = () => {
      saved();
      const ids = o.ws.map((w) => keepWorkout({ name: w.name, kind: w.kind, blocks: sharedBlocks(w, uid) }));
      const id = newCollection(o.name, ids);
      editCollection(id, (c) => { c.tint = o.tint; });
      router.push(`/saved/collection?id=${id}`);
    };
    return (
      <>
        <div className="head"><BackButton href="/" /><div className="grow"><span className="label">A collection{o.from ? ` from ${o.from}` : ""}</span><h1 className="title">{o.name}</h1></div></div>
        <section className="card" style={{ gap: 6 }}>
          <span className="small muted">{o.ws.length} workout{o.ws.length === 1 ? "" : "s"}</span>
          {o.ws.map((w, i) => (
            <div key={i} className="between small">
              <span>{w.name}</span>
              <span className="muted">{w.blocks.reduce((n, b) => n + b.x.length, 0)} exercises</span>
            </div>
          ))}
        </section>
        <span className="small muted">It goes in Saved, under Made by me. Change any workout once it&apos;s yours.</span>
        <button className="btn primary block big" onClick={save}>Save to Made by me</button>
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
    saved();
    keepWorkout({ name: o.name, kind: o.kind, blocks: sharedBlocks(o, uid) });
    setMsg("Saved ✓ in Saved › Made by me");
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
