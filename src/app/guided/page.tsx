"use client";

// Guided Answers (Master UI, Dec 12): what a friend sees when you send them a plan from the assistant. No guessing:
// every move says the exact weight, sets and reps ("Use 15 lb dumbbells · 3 sets × 10 reps"), every meal says the
// portions. Accept puts the workout on their calendar for the day they pick; nothing is added until they tap.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { shortDate, todayKey } from "@/lib/dates";
import { decodeLink } from "@/lib/share";
import { uid, update } from "@/lib/store";
import type { Block, BodyPart, Data, Exercise, Workout } from "@/lib/types";
import { allExercises } from "@/lib/workouts";

type Move = readonly [name: string, sets: number, target: number, weight: string | number, timed: 0 | 1];
type Guided = { v: 1; t: "g"; n: string; s?: string; f?: string; w?: string; x: Move[]; m: [string, string, number, number][] };

function readGuided(hash: string): Guided | null {
  try {
    const o = decodeLink(hash.replace(/^#/, "")) as Guided;
    if (!o || o.v !== 1 || o.t !== "g" || !Array.isArray(o.x)) return null;
    return { ...o, m: Array.isArray(o.m) ? o.m : [] };
  } catch {
    return null;
  }
}

/** "Use 15 lb dumbbells · 3 sets × 10 reps", "Bodyweight · 3 × 30 s". */
function moveLine(mv: Move, equipment?: string) {
  const [, sets, target, weight, timed] = mv;
  const w = String(weight ?? "").trim();
  const kit: Record<string, string> = { dumbbells: " dumbbells", kettlebell: " kettlebell", barbell: " on the bar", machine: " on the machine", cable: " on the cable" };
  const load = w && w !== "0" ? `Use ${w} lb${kit[(equipment ?? "").toLowerCase()] ?? ""}` : "Bodyweight";
  const reps = timed ? `${sets} sets × ${target} s` : `${sets} sets × ${target} reps`;
  return `${load} · ${reps}`;
}

function toBlocks(g: Guided, lib: Exercise[]): Block[] {
  const byName = new Map(lib.map((e) => [e.name.toLowerCase(), e]));
  const blocks = new Map<BodyPart, Block>();
  for (const mv of g.x) {
    const [name, sets, target, weight, timed] = mv;
    const ex = byName.get(name.toLowerCase());
    const part: BodyPart = ex?.body_part ?? "Full body";
    const b = blocks.get(part) ?? { uid: uid(), part, exercises: [] };
    b.exercises.push({
      uid: uid(), exerciseId: ex?.id ?? `guided-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, name,
      equipment: ex?.equipment ?? "Other", kind: timed ? "timed" : "reps", rest: timed ? 30 : 75,
      sets: Array.from({ length: Math.max(1, Number(sets) || 1) }, () => ({ done: false, target: Number(target) || 10, weight: String(weight ?? "") })),
    });
    blocks.set(part, b);
  }
  return [...blocks.values()];
}

export default function GuidedPage() {
  return <Screen>{(d) => <Body d={d} />}</Screen>;
}

function Body({ d }: { d: Data }) {
  const router = useRouter();
  const [g, setG] = useState<Guided | null | undefined>(undefined);
  const [date, setDate] = useState(todayKey());
  const [done, setDone] = useState("");
  useEffect(() => { setG(readGuided(window.location.hash)); }, []);

  if (g === undefined) return null;
  if (!g) {
    return (
      <div className="stack" style={{ paddingTop: 40 }}>
        <h1 className="title">This link didn&apos;t open</h1>
        <span className="muted">It may have been cut short when it was copied. Ask for it again.</span>
        <Link className="btn primary" href="/">Go to Home</Link>
      </div>
    );
  }

  const lib = allExercises(d);
  const byName = new Map(lib.map((e) => [e.name.toLowerCase(), e]));
  const name = g.w || "Your workout";
  const make = (status: Workout["status"], day: string): Workout => ({
    id: uid(), name, kind: "Full body", date: day, status, createdAt: Date.now(), elapsedMs: 0,
    startedAt: status === "in_progress" ? Date.now() : undefined, runningSince: status === "in_progress" ? Date.now() : undefined,
    blocks: toBlocks(g, lib), extras: [], note: g.f ? `Guided plan from ${g.f}` : "Guided plan",
  });
  const accept = () => {
    const w = make("planned", date);
    update((x) => { x.workouts[w.id] = w; });
    setDone(`Added ✓ to your calendar on ${date === todayKey() ? "today" : shortDate(date)}`);
  };
  const startNow = () => {
    const w = make("in_progress", todayKey());
    update((x) => { x.workouts[w.id] = w; });
    router.push(`/workout/${w.id}`);
  };
  const kcal = g.m.reduce((a, m) => a + (Number(m[2]) || 0), 0);
  const protein = g.m.reduce((a, m) => a + (Number(m[3]) || 0), 0);

  return (
    <>
      <div className="head">
        <BackButton href="/" />
        <div className="grow">
          <span className="label">Guided plan{g.f ? ` from ${g.f}` : ""}</span>
          <h1 className="title">For {g.n}</h1>
        </div>
      </div>
      {g.s && <span className="muted">{g.s}</span>}

      {g.x.length > 0 && (
        <section className="card guided-card">
          <span className="sec-label">{name} · {g.x.length} exercises</span>
          {g.x.map((mv, i) => (
            <div key={i} className="guided-row">
              <span className="guided-n num">{i + 1}</span>
              <span className="grow stack-tight">
                <b>{mv[0]}</b>
                <span className="small muted">{moveLine(mv, byName.get(mv[0].toLowerCase())?.equipment)}</span>
              </span>
            </div>
          ))}
          <span className="small faint">Rest about a minute between sets. If the last two reps feel easy, go up 5 lb next time.</span>
        </section>
      )}

      {g.m.length > 0 && (
        <section className="card guided-card">
          <span className="sec-label">Meals · {kcal.toLocaleString()} cal · {protein}g protein</span>
          {g.m.map(([label, items, k, p], i) => (
            <div key={i} className="guided-row">
              <span className="grow stack-tight">
                <b>{label}</b>
                <span className="small">{items}</span>
              </span>
              <span className="small muted num" style={{ textAlign: "right", flex: "none" }}>{k} kcal<br />{p}g P</span>
            </div>
          ))}
        </section>
      )}

      {g.x.length > 0 && (done
        ? <><span className="accent" role="status">{done}</span><Link className="btn primary block" href="/">Go to Home</Link></>
        : (
          <>
            <div className="row" style={{ gap: 8 }}>
              <input className="input grow" type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Day to do it" />
              <button className="btn primary" onClick={accept}>Accept</button>
            </div>
            <button className="btn block" onClick={startNow}>Start it now</button>
          </>
        ))}
    </>
  );
}
