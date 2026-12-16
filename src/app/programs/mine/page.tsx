"use client";

// Your own plans (owner, Dec 12): "Maybe I'm making my own 7 day push and pull workout with core added, but the next
// time I wanna do it with some yoga added." Three steps: 1 name it, 2 put your workouts on the days (as many on one
// day as you like), 3 pick how many weeks and start. ⋯ makes a copy to change, sends it, or deletes it.
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState, type CSSProperties } from "react";
import { partColor } from "@/lib/parts";
import { BackButton, Screen } from "@/components/Chrome";
import { PlanRow, RowMenu } from "@/components/WorkoutsHub";
import { PlanStart } from "@/components/PlanStart";
import { shortDate, todayKey } from "@/lib/dates";
import { LIBRARY, category } from "@/lib/library";
import {
  DAY_NAMES, PLAN_WEEKS, copyPlan, deletePlan, editPlan, keepReadyMade, myRoutines, newPlan, planEnd, planWorkouts, startPlan,
  stopPlan,
} from "@/lib/mine";
import { routineParts } from "@/lib/routines";
import { myPlanPayload, shareLink, shareUrl } from "@/lib/share";
import type { Data, MyPlan } from "@/lib/types";

export default function MyPlansPage() {
  return <Suspense><Screen>{(d) => <Body d={d} />}</Screen></Suspense>;
}

function Body({ d }: { d: Data }) {
  const id = useSearchParams().get("id");
  const p = id ? (d.myPlans ?? []).find((x) => x.id === id) : undefined;
  return p ? <Editor d={d} p={p} /> : <List d={d} />;
}

/** All your plans, newest first. */
function List({ d }: { d: Data }) {
  const [planning, setPlanning] = useState(false);
  const plans = d.myPlans ?? [];
  return (
    <>
      <div className="head">
        <BackButton href="/saved?tab=mine" />
        <div className="grow"><span className="label">Yours</span><h1 className="title">My plans</h1></div>
      </div>
      <span className="small muted">Put your workouts on the days of a week, name it, and run it as long as you like. Make a copy any time to change it up.</span>
      <button className="btn primary block" onClick={() => setPlanning(true)}>+ New plan</button>
      {planning && <PlanStart d={d} onClose={() => setPlanning(false)} />}
      {plans.length > 0 && <div className="card song-list">{plans.map((p) => <PlanRow key={p.id} p={p} />)}</div>}
    </>
  );
}

function Editor({ d, p }: { d: Data; p: MyPlan }) {
  const router = useRouter();
  const [adding, setAdding] = useState<number | null>(null);
  const [weeks, setWeeks] = useState(p.weeks ?? 4);
  const [msg, setMsg] = useState("");
  const [sure, setSure] = useState(false);
  const running = !!p.startDate && (planEnd(p) ?? "") >= todayKey();
  const n = planWorkouts(p);

  const remove = (day: number, k: number) => editPlan(p.id, (x) => { x.days[day] = x.days[day].filter((_, j) => j !== k); });
  const send = async () => setMsg(await shareLink(p.name, shareUrl(myPlanPayload(p, d.routines, d.profile?.firstName))));

  return (
    <>
      <div className="head">
        <BackButton href="/programs/mine" />
        <div className="grow"><span className="label">My plan</span></div>
        <RowMenu items={[
          { label: "Make a copy to change", go: () => { const nid = copyPlan(p.id); if (nid) router.push(`/programs/mine?id=${nid}`); } },
          { label: "Send to a friend", go: send },
          { label: "Delete", danger: true, go: () => setSure(true) },
        ]} />
      </div>
      {sure && (
        <div className="card" role="alertdialog" style={{ gap: 8 }}>
          <b>Delete {p.name}?</b>
          <span className="small muted">Your workouts stay in My workouts. Days you already did stay on your calendar.</span>
          <div className="row" style={{ gap: 8 }}>
            <button className="btn small grow" onClick={() => setSure(false)}>Keep it</button>
            <button className="btn small danger grow" onClick={() => { deletePlan(p.id); router.replace("/programs/mine"); }}>Delete</button>
          </div>
        </div>
      )}

      {/* A plan in 2 steps (owner, Dec 15 cleanup): Start from was step 1; this page is step 2, Make it yours. */}
      <div className="ps-steps" aria-hidden><i className="on" /><i className="on" /></div>
      <span className="label">Make it yours</span>
      {/* 1. Name it */}
      <input className="input mp-name" value={p.name} aria-label="Plan name" placeholder="Name your plan"
        onChange={(e) => editPlan(p.id, (x) => { x.name = e.target.value; })} />
      {msg && <span className="small accent" role="status">{msg}</span>}

      {/* 2. Your workouts on the days */}
      <section className="card mp-week" aria-label="Your week" style={{ gap: 0 }}>
        {DAY_NAMES.map((day, i) => (
          <div key={day} className="mp-day">
            <b className="mp-day-name">{day.slice(0, 3)}</b>
            <span className="mp-day-items">
              {p.days[i].length === 0 && <span className="muted small">Rest</span>}
              {p.days[i].map((rid, k) => {
                const r = d.routines[rid];
                return r ? (
                  <span key={`${rid}-${k}`} className="mp-chip" style={{ "--c": partColor(r.blocks[0]?.part ?? "Full body") } as CSSProperties}>
                    <Link href={`/workout/new?routine=${rid}&edit=1`}>{r.name}</Link>
                    <button aria-label={`Take ${r.name} off ${day}`} onClick={() => remove(i, k)}>×</button>
                  </span>
                ) : null;
              })}
            </span>
            <button className="icon-btn sm" aria-label={`Add a workout to ${day}`} onClick={() => setAdding(i)}>+</button>
          </div>
        ))}
      </section>
      <span className="small muted">Tap a workout to change it. Two on one day run as one session, one after the other.</span>

      {/* 3. How long, then start */}
      {running ? (
        <section className="card" style={{ gap: 8 }}>
          <b className="accent">Running ✓ {shortDate(p.startDate!)} to {shortDate(planEnd(p)!)}</b>
          <span className="small muted">It&apos;s on your calendar. Changes here show up from the next day on.</span>
          <div className="row" style={{ gap: 8 }}>
            <Link className="btn small grow" href="/workout?tab=scheduled">See the days</Link>
            <button className="btn small grow" onClick={() => stopPlan(p.id)}>Stop it</button>
          </div>
        </section>
      ) : (
        <section className="stack-sm" aria-label="How long">
          <b>How many weeks?</b>
          <div className="chips">
            {PLAN_WEEKS.map((w) => <button key={w} className={`chip ${weeks === w ? "on" : ""}`} aria-pressed={weeks === w} onClick={() => setWeeks(w)}>{w === 52 ? "1 year" : w === 26 ? "6 months" : `${w} weeks`}</button>)}
          </div>
          <button className="btn primary block big" disabled={!n} onClick={() => startPlan(p.id, weeks)}>{n ? "Start my plan" : "Add a workout to start"}</button>
        </section>
      )}

      {adding !== null && <AddSheet d={d} day={adding} onPick={(rid) => { editPlan(p.id, (x) => { x.days[adding].push(rid); }); setAdding(null); }} onClose={() => setAdding(null)} />}
    </>
  );
}

/** Pick a workout for a day: one of yours, or any ready-made one (it's kept in My workouts so you can change it). */
function AddSheet({ d, day, onPick, onClose }: { d: Data; day: number; onPick: (routineId: string) => void; onClose: () => void }) {
  const mine = myRoutines(d).sort((a, b) => (b.lastUsed ?? "").localeCompare(a.lastUsed ?? "") || b.createdAt - a.createdAt);
  const [tab, setTab] = useState<"mine" | "ready">(mine.length ? "mine" : "ready");
  const [q, setQ] = useState("");
  const text = q.trim().toLowerCase();
  // Word starts only, so "core" finds Core and not "Coordination".
  const hit = (words: string) => !text || new RegExp(`\\b${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`).test(words.toLowerCase());
  const ready = LIBRARY.filter((w) => hit([w.name, w.focus, category(w.cat)?.name ?? ""].join(" "))).slice(0, 30);
  const mineHit = mine.filter((r) => hit(`${r.name} ${r.kind} ${routineParts(r)}`));
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={`Add to ${DAY_NAMES[day]}`} onClick={(e) => e.stopPropagation()}>
        <div className="between sheet-top"><h2 className="h2" style={{ margin: 0 }}>Add to {DAY_NAMES[day]}</h2><button className="icon-btn sm" aria-label="Close" onClick={onClose}>✕</button></div>
        <div className="seg search-scope" role="tablist">
          <button role="tab" className={tab === "mine" ? "on" : ""} aria-selected={tab === "mine"} onClick={() => setTab("mine")}>My workouts</button>
          <button role="tab" className={tab === "ready" ? "on" : ""} aria-selected={tab === "ready"} onClick={() => setTab("ready")}>Ready-made</button>
        </div>
        <input className="input" value={q} onChange={(e) => setQ(e.target.value)} placeholder={tab === "mine" ? "Search yours" : "Search: yoga, core, glutes…"} aria-label="Search" />
        <div className="song-list">
          {tab === "mine"
            ? mineHit.length ? mineHit.map((r) => (
              <button key={r.id} className="song-row list pick-btn" onClick={() => onPick(r.id)}>
                <span className="song-thumb tinted" aria-hidden style={{ "--c": partColor(r.blocks[0]?.part ?? "Full body") } as CSSProperties}>{r.name[0]?.toUpperCase()}</span>
                <span className="grow" style={{ minWidth: 0, textAlign: "left" }}><b className="song-title">{r.name}</b><span className="small muted song-sub">{routineParts(r) || r.kind}</span></span>
                <span className="accent" aria-hidden>+</span>
              </button>
            )) : <span className="small muted">None yet. Try Ready-made, or <Link className="link" href="/workout/categories">build one</Link> and keep it.</span>
            : ready.map((w) => (
              <button key={w.key} className="song-row list pick-btn" onClick={() => { const rid = keepReadyMade(w.key); if (rid) onPick(rid); }}>
                <span className="song-thumb tinted" aria-hidden style={{ "--c": category(w.cat)?.color } as CSSProperties}>{w.name[0]}</span>
                <span className="grow" style={{ minWidth: 0, textAlign: "left" }}><b className="song-title">{w.name}</b><span className="small muted song-sub">{category(w.cat)?.name} · {w.focus}</span></span>
                <span className="accent" aria-hidden>+</span>
              </button>
            ))}
        </div>
      </div>
    </div>
  );
}

