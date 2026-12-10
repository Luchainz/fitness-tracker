"use client";

// The floating tray (owner, Dec 10): "3 moves in your workout · ~21 min · 1 Arms · 1 Legs" with Review & Go. One
// builder: tapping it opens Build a workout with everything you've added (the draft), where you set sets and weights,
// then Start, plan it for a day, or save it as a routine.
import Link from "next/link";
import { queueSummary } from "@/lib/queue";
import type { Data } from "@/lib/types";

export function QueueTray({ d, aboveTabs = true }: { d: Data; aboveTabs?: boolean }) {
  const s = queueSummary(d);
  if (!s.n) return null;
  return (
    <div className={`queue-tray ${aboveTabs ? "above-tabs" : ""}`} role="region" aria-label="Your workout so far">
      <Link className="queue-tray-txt" href="/workout/new" aria-label={`Review your workout: ${s.n} moves`}>
        <b className="num">{s.n} move{s.n === 1 ? "" : "s"} in your workout</b>
        <span className="small muted num">~{s.minutes} min · {s.balance}</span>
      </Link>
      <Link className="queue-go" href="/workout/new">Review &amp; Go →</Link>
    </div>
  );
}
