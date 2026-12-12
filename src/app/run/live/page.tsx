"use client";

// Live run (owner, Dec 12): one dark screen you can read mid-stride. Big stopwatch, miles, pace, Lap / Start-Pause /
// Finish. Outside: the phone's GPS counts the miles (no map, owner Dec 12). Treadmill: set the speed and incline and the miles count from them;
// you can fix the distance to match the treadmill's screen when you finish. The run is kept on the phone the whole
// time, so leaving this page (or a refresh) doesn't lose it.
import { giddOn } from "@/lib/helpWith";
import { Sparkle, openAssistant } from "@/components/Assistant";
import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Screen } from "@/components/Chrome";
import { PauseIcon, PlayIcon, XIcon } from "@/components/Icons";
import { MusicButton } from "@/components/MusicButton";
import { latestLb } from "@/lib/nutrition";
import { acceptFix, clock, elapsed, finishLive, liveMiles, loadLive, newLive, pace, saveLive, treadmillMiles, type LiveRun } from "@/lib/run";
import { uid, update } from "@/lib/store";
import type { Data } from "@/lib/types";

export default function LiveRunPage() {
  return <Suspense><Screen tabs={false}>{(d) => <Body d={d} />}</Screen></Suspense>;
}

function Body({ d }: { d: Data }) {
  const router = useRouter();
  const kindParam = useSearchParams().get("kind") === "treadmill" ? "treadmill" : "outdoor";
  const [run, setRunState] = useState<LiveRun | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [gps, setGps] = useState<{ acc?: number; err?: string }>({});
  const [finishing, setFinishing] = useState(false);
  const runRef = useRef<LiveRun | null>(null);

  const setRun = (r: LiveRun | null) => { runRef.current = r; setRunState(r); saveLive(r); };

  useEffect(() => { const r = loadLive(); runRef.current = r; setRunState(r); setLoaded(true); }, []);

  // Clock tick for the display.
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 250); return () => clearInterval(t); }, []);

  const kind = run?.kind ?? kindParam;
  const running = !!run?.runningSince;

  // GPS while an outdoor run is going (also before Start, so the first fix is ready).
  useEffect(() => {
    if (kind !== "outdoor" || typeof navigator === "undefined" || !navigator.geolocation) {
      if (kind === "outdoor") setGps({ err: "This browser can't use GPS." });
      return;
    }
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude, longitude, accuracy, altitude } = pos.coords;
        setGps({ acc: Math.round(accuracy) });
        const r = runRef.current;
        if (!r || !r.runningSince || r.kind !== "outdoor") return;
        if (!acceptFix(r, latitude, longitude, accuracy)) return;
        const pt: LiveRun["points"][number] = [latitude, longitude, elapsed(r)];
        if (altitude !== null && altitude !== undefined) pt[3] = Math.round(altitude * 10) / 10;
        setRun({ ...r, points: [...r.points, pt] });
      },
      (e) => setGps({ err: e.code === 1 ? "Location is off for GIDDIT. Turn it on in Settings to map your run." : "Looking for GPS…" }),
      { enableHighAccuracy: true, maximumAge: 1000, timeout: 20000 },
    );
    return () => navigator.geolocation.clearWatch(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind]);

  // Keep the screen on while running.
  useEffect(() => {
    if (!running || typeof navigator === "undefined" || !("wakeLock" in navigator)) return;
    let lock: { release: () => Promise<void> } | null = null;
    const ask = () => (navigator as Navigator & { wakeLock: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock.request("screen").then((l) => { lock = l; }).catch(() => {});
    ask();
    const again = () => { if (document.visibilityState === "visible") ask(); };
    document.addEventListener("visibilitychange", again);
    return () => { document.removeEventListener("visibilitychange", again); lock?.release().catch(() => {}); };
  }, [running]);

  if (!loaded) return null;

  const start = () => setRun(newLive(kindParam));
  const toggle = () => {
    if (!run) return start();
    if (run.runningSince) {
      const e = elapsed(run);
      const tm = run.kind === "treadmill" ? { tmMiles: treadmillMiles(run), tmSince: e } : {};
      setRun({ ...run, ...tm, elapsedMs: e, runningSince: undefined });
    } else setRun({ ...run, runningSince: Date.now() });
  };
  const lap = () => { if (run) setRun({ ...run, laps: [...run.laps, { ms: elapsed(run), miles: liveMiles(run) }] }); };
  const setSpeed = (mph: number, incline = run?.incline ?? 1) => {
    if (!run) return;
    const e = elapsed(run);
    setRun({ ...run, tmMiles: treadmillMiles(run), tmSince: e, mph: Math.max(0, Math.min(15, Math.round(mph * 10) / 10)), incline: Math.max(0, Math.min(15, incline)) });
  };

  const ms = run ? elapsed(run, now) : 0;
  const miles = run ? liveMiles(run, now) : 0;
  const last = run?.laps[run.laps.length - 1];
  const lapMs = ms - (last?.ms ?? 0), lapMi = miles - (last?.miles ?? 0);
  const prevLapMs = run && run.laps.length ? run.laps[run.laps.length - 1].ms - (run.laps[run.laps.length - 2]?.ms ?? 0) : 0;
  const fill = prevLapMs ? Math.min(1, lapMs / prevLapMs) : Math.min(1, (lapMs % 60000) / 60000);

  return (
    <div className="run-live">
      <div className="between">
        <button className="icon-btn run-ghost" aria-label="Leave this screen (the run keeps going)" onClick={() => router.push("/run")}><XIcon /></button>
        <span className="run-pill">
          {kind === "outdoor"
            ? gps.err ? gps.err : gps.acc !== undefined ? <><i className={`gps-dot ${gps.acc <= 15 ? "good" : gps.acc <= 35 ? "ok" : "bad"}`} />GPS ±{gps.acc} m</> : "Finding GPS…"
            : `Treadmill · ${run?.mph ?? 6} mph · ${run?.incline ?? 1}%`}
        </span>
        <span className="row" style={{ gap: 8 }}>
          {giddOn(d) && <button className="git-circle" aria-label="Ask Giddit, your trainer" onClick={() => openAssistant()}><Sparkle size={20} /></button>}
          <MusicButton d={d} className="music-btn top run-music" />
        </span>
      </div>

      <div className="run-clock" aria-live="off">{clock(ms)}</div>
      <div className="run-stats">
        <div><b>{miles.toFixed(2)}</b><span>Miles</span></div>
        <div><b>{pace(ms, miles)}</b><span>Avg pace</span></div>
        <div><b>{pace(lapMs, lapMi)}</b><span>Lap pace</span></div>
      </div>

      {kind === "outdoor" ? (
        <div className="mile-card" aria-label="Progress through this mile">
          <div className="between"><b>Mile {Math.floor(miles) + 1}</b><span>{(miles % 1).toFixed(2)} of 1.00 mi</span></div>
          <div className="mile-track"><i style={{ width: `${(miles % 1) * 100}%` }} /></div>
        </div>
      ) : (
        <div className="tm-controls">
          <div className="tm-ctl">
            <span>Speed</span>
            <div className="tm-row">
              <button onClick={() => setSpeed((run?.mph ?? 6) - 0.1)} disabled={!run} aria-label="Slower">−</button>
              <b>{(run?.mph ?? 6).toFixed(1)}<small> mph</small></b>
              <button onClick={() => setSpeed((run?.mph ?? 6) + 0.1)} disabled={!run} aria-label="Faster">+</button>
            </div>
          </div>
          <div className="tm-ctl">
            <span>Incline</span>
            <div className="tm-row">
              <button onClick={() => setSpeed(run?.mph ?? 6, (run?.incline ?? 1) - 0.5)} disabled={!run} aria-label="Less incline">−</button>
              <b>{(run?.incline ?? 1).toFixed(1)}<small> %</small></b>
              <button onClick={() => setSpeed(run?.mph ?? 6, (run?.incline ?? 1) + 0.5)} disabled={!run} aria-label="More incline">+</button>
            </div>
          </div>
        </div>
      )}

      {run && (
        <div className="lap-list">
          <div className="lap-row now">
            <span className="lap-fill" style={{ width: `${fill * 100}%` }} />
            <b className="lap-t">{clock(lapMs)}</b><span className="lap-name">Lap {run.laps.length + 1}</span><span className="lap-mi">{lapMi.toFixed(2)} mi</span>
          </div>
          {[...run.laps].map((l, i) => {
            const prev = run.laps[i - 1];
            const lm = l.ms - (prev?.ms ?? 0), lmi = l.miles - (prev?.miles ?? 0);
            return (
              <div key={i} className="lap-row">
                <b className="lap-t">{clock(lm)}</b><span className="lap-name">Lap {i + 1}</span><span className="lap-mi">{lmi.toFixed(2)} mi · {pace(lm, lmi)}</span>
              </div>
            );
          }).reverse()}
        </div>
      )}

      <div className="run-controls">
        <button className="run-side" onClick={lap} disabled={!run || !running}>Lap</button>
        <button className={`run-main ${running ? "on" : ""}`} onClick={toggle} aria-label={running ? "Pause" : run ? "Resume" : "Start"}>
          {running ? <PauseIcon size={34} /> : <PlayIcon size={34} />}
          <span>{running ? "Pause" : run ? "Resume" : "Start"}</span>
        </button>
        <button className="run-side" onClick={() => { if (run?.runningSince) toggle(); setFinishing(true); }} disabled={!run}>Finish</button>
      </div>

      {finishing && run && <FinishSheet d={d} run={run} onKeep={() => { setFinishing(false); toggle(); }} onDone={(id) => router.push(id ? `/run/${id}` : "/run")} setRun={setRun} />}
    </div>
  );
}

function FinishSheet({ d, run, onKeep, onDone, setRun }: { d: Data; run: LiveRun; onKeep: () => void; onDone: (id: string | null) => void; setRun: (r: LiveRun | null) => void }) {
  const auto = liveMiles(run);
  const [mi, setMi] = useState(auto.toFixed(2));
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const save = () => {
    const id = uid();
    const typed = parseFloat(mi);
    const r = finishLive(run, latestLb(d), id, run.kind === "treadmill" && typed >= 0 ? typed : undefined);
    update((dd) => { dd.runs = [...(dd.runs ?? []), r]; });
    setRun(null);
    onDone(id);
  };
  return (
    <div className="sheet-back" role="dialog" aria-modal="true" aria-label="Finish run">
      <div className="sheet run-sheet">
        <h2 className="title" style={{ fontSize: 22, margin: 0 }}>Finish your run?</h2>
        <span className="muted">{clock(elapsed(run))} · {auto.toFixed(2)} mi</span>
        {run.kind === "treadmill" && (
          <label className="stack-sm" style={{ gap: 4 }}>
            <span className="small muted">Distance on the treadmill's screen (miles)</span>
            <input className="input" inputMode="decimal" value={mi} onChange={(e) => setMi(e.target.value)} />
          </label>
        )}
        {run.kind === "outdoor" && run.points.length < 2 && <span className="small muted">No GPS route was recorded, so this run saves with time only.</span>}
        <button className="btn primary block big" onClick={save}>Save run</button>
        <button className="btn block" onClick={onKeep}>Keep going</button>
        {confirmDiscard
          ? <button className="btn block danger" onClick={() => { setRun(null); onDone(null); }}>Yes, delete this run</button>
          : <button className="link small" style={{ alignSelf: "center" }} onClick={() => setConfirmDiscard(true)}>Discard run</button>}
      </div>
    </div>
  );
}
