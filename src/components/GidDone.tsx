"use client";

import type { Data } from "@/lib/types";
import { openAssistant } from "./Assistant";

/** What Giddit has done for you (owner, Dec 12: "people's profile to reflect how valuable he is"). */
export function GidDoneCard({ d }: { d: Data }) {
  const g = d.gid;
  const n = g ? g.workouts + g.plans + g.changes + g.logs : 0;
  // Nothing yet: no card (the Giddit Trainer row under More already explains him).
  if (!n) return null;
  const stat = (v: number, k: string) => <span className="gid-stat"><b className="num">{v}</b><small>{k}</small></span>;
  return (
    <button className="card gid-done" onClick={() => openAssistant()}>
      <span className="gid-top"><span className="gid-av" aria-hidden>✦</span><span className="grow"><b>With Giddit</b> <small>· your trainer</small></span></span>
      {n ? (
        <span className="gid-stats">{stat(g!.workouts, "workouts built")}{stat(g!.plans, "plans")}{stat(g!.changes, "changes made")}{stat(g!.logs, "logs")}</span>
      ) : <span className="small muted">Ask Giddit for a workout, a plan or a change. What he does for you shows up here.</span>}
    </button>
  );
}
