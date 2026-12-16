"use client";

// Run (owner, Dec 12): start a run outside (GPS) or on a treadmill, pick up one that's going, and see your runs.
import { Em } from "@/components/LineIcons";
import Link from "next/link";
import { useEffect, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { clock, elapsed, liveMiles, loadLive, pace, runsOf, weekMiles, type LiveRun } from "@/lib/run";
import type { Data } from "@/lib/types";

export default function RunHub() {
  return <Screen>{(d) => <Body d={d} />}</Screen>;
}

function Body({ d }: { d: Data }) {
  const [live, setLive] = useState<LiveRun | null>(null);
  useEffect(() => setLive(loadLive()), []);
  const runs = runsOf(d);
  const total = runs.reduce((s, r) => s + r.miles, 0);
  return (
    <>
      <div className="head">
        <BackButton />
        <div className="grow stack-sm" style={{ gap: 2 }}>
          <h1 className="title">Run</h1>
          <span className="small muted">{weekMiles(d).toFixed(1)} mi this week · {total.toFixed(1)} mi in all</span>
        </div>
      </div>

      {live && (
        <Link href="/run/live" className="run-resume">
          <span className="gps-dot good" />
          <span className="grow"><b>Run in progress</b><br /><span className="small">{clock(elapsed(live))} · {liveMiles(live).toFixed(2)} mi {live.runningSince ? "" : "· paused"}</span></span>
          <span className="btn primary small">Open</span>
        </Link>
      )}

      {!live && (
        <div className="run-starts">
          <Link href="/run/live?kind=outdoor" className="run-start out">
            <span className="rs-ic" aria-hidden><Em e="📍" /></span>
            <b>Outdoor run</b>
            <span>GPS tracks your miles and pace</span>
          </Link>
          <Link href="/run/live?kind=treadmill" className="run-start tm">
            <span className="rs-ic" aria-hidden>⏱️</span>
            <b>Treadmill</b>
            <span>Stopwatch, laps, speed and incline</span>
          </Link>
        </div>
      )}

      <section className="stack-sm">
        <span className="label">Your runs</span>
        {runs.length === 0 && <span className="small muted">Your runs show up here with their route and splits.</span>}
        <div className="card" style={{ padding: 0, display: runs.length ? undefined : "none" }}>
          {runs.slice(0, 30).map((r) => (
            <Link key={r.id} href={`/run/${r.id}`} className="run-row">
              <span className="run-row-ic" aria-hidden><Em e={r.kind === "outdoor" ? "📍" : "⏱️"} /></span>
              <span className="grow">
                <b>{r.name}</b>
                <span className="small muted" style={{ display: "block" }}>
                  {new Date(r.startedAt).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })} · {clock(r.ms)} · {pace(r.ms, r.miles)} /mi
                </span>
              </span>
              <b className="run-row-mi">{r.miles.toFixed(2)}<small> mi</small></b>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
