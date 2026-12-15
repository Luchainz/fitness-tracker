"use client";

// One muscle area's history (one layout, Dec 15): the body with it lit, sets a week, then each move you did for it
// with your last sessions side by side (Week 1 | Week 2), like the reference app's Deadlift page.
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { BackButton, Screen } from "@/components/Chrome";
import { BodyPair } from "@/components/BodyPair";
import { MoveRow, StatCard, WeekCompare } from "@/components/Blocks";
import { TONES } from "@/components/BodyFigure";
import { AREA_GROUPS, AREA_LIT, bigOf, lastSessions, mainMoves, weeklyByArea } from "@/lib/activity";
import { shortDate } from "@/lib/dates";
import type { Data } from "@/lib/types";

export default function MusclePage() {
  return <Suspense><Screen>{(d) => <Body d={d} />}</Screen></Suspense>;
}

function Body({ d }: { d: Data }) {
  const a = useSearchParams().get("a") ?? "Chest";
  const g = AREA_GROUPS.find((x) => x.areas.includes(a)) ?? AREA_GROUPS[0];
  const name = a === "Core" ? "Abs & core" : a;
  const weeks = weeklyByArea(d, 7);
  const moves = mainMoves(d, 6, a);
  return (
    <>
      <div className="head">
        <BackButton href="/progress" />
        <div className="grow"><span className="label">Activity</span><h1 className="title">{name}</h1></div>
      </div>
      <BodyPair lit={Object.fromEntries((AREA_LIT[a] ?? []).map((x) => [x, 1]))} tone={g.tone} size="md" />
      <StatCard name={name} sub="Sets per week, last 7 weeks" color={TONES[g.tone].lo} bars={weeks.map((w) => w.sets.get(a) ?? 0)}
        {...bigOf(weeks, a)} />
      <h2 className="h2">Your exercises</h2>
      {moves.length === 0 && <span className="small muted">No {name.toLowerCase()} exercises logged yet.</span>}
      {moves.map((m) => (
        <section key={m.id} className="card" style={{ gap: 8 }}>
          <MoveRow id={m.id} name={m.name} bodyPart={m.ex?.body_part} href={`/exercises/${m.id}`} line={`${m.times} time${m.times === 1 ? "" : "s"} · last ${shortDate(m.last)}`} />
          <WeekCompare sessions={lastSessions(d, m.id, 4)} />
        </section>
      ))}
    </>
  );
}
