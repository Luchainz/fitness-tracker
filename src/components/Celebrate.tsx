"use client";

// Finished! (owner, Dec 10): a ring fills, the numbers roll up, the streak flame flickers, plates fall. Under 2 s.
import Link from "next/link";
import { Gym } from "./GymIcons";
import { Tick } from "./Tick";

export function Celebrate({ fresh, minutes, sets, total, reps, volume, exercises, top, streak, onShare }: {
  fresh: boolean; minutes: number; sets: number; total: number; reps: number; volume: number; exercises: number; top?: string; streak: number; onShare: () => void;
}) {
  const pct = total ? sets / total : 1;
  const C = 2 * Math.PI * 52;
  return (
    <section className={`celebrate ${fresh ? "fresh" : ""}`} aria-label="Workout done">
      {fresh && <div className="plates" aria-hidden>{Array.from({ length: 10 }, (_, i) => <i key={i} style={{ left: `${6 + i * 9.5}%`, animationDelay: `${(i % 5) * 90}ms` }} />)}</div>}
      <div className="cel-ring">
        <svg viewBox="0 0 120 120" aria-hidden>
          <circle cx="60" cy="60" r="52" fill="none" stroke="var(--surface-3)" strokeWidth="12" />
          <circle className="cel-fill" cx="60" cy="60" r="52" fill="none" stroke="var(--accent-fill)" strokeWidth="12" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} style={{ "--c": C } as React.CSSProperties} />
        </svg>
        <span><b><Tick value={sets} from={fresh ? 0 : undefined} /></b><small>of {total} sets</small></span>
      </div>
      <h2 className="cel-title">{pct >= 1 ? "Workout done!" : "Saved. Good work."}</h2>
      <div className="cel-stats">
        <span><b><Tick value={minutes} from={fresh ? 0 : undefined} /></b><small>minutes</small></span>
        <span><b><Tick value={reps} from={fresh ? 0 : undefined} /></b><small>reps</small></span>
        {volume > 0
          ? <span><b><Tick value={volume} from={fresh ? 0 : undefined} /></b><small>lb lifted</small></span>
          : <span><b><Tick value={exercises} from={fresh ? 0 : undefined} /></b><small>exercises</small></span>}
      </div>
      {top && <span className="small muted">Heaviest set: <b style={{ color: "var(--text)" }}>{top}</b></span>}
      {streak > 0 && <span className={`cel-streak ${streak >= 7 ? "big" : ""}`}><Gym name="flame" size={18} /> {streak}-day streak</span>}
      <div className="row" style={{ gap: 8, width: "100%" }}>
        <button className="btn grow" onClick={onShare}>↗ Share</button>
        <Link className="btn primary grow" href="/">Back to Home</Link>
      </div>
    </section>
  );
}
