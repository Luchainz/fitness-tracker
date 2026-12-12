"use client";

// + Add on Home's week, or tapping a day (owner, Dec 10): pick the day, then how — build it yourself, let the app pick
// the moves, pick a ready-made workout, or follow a program.
import { giddOn } from "@/lib/helpWith";
import { getData } from "@/lib/store";
import { openAssistant } from "./Assistant";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { shortDate, todayKey } from "@/lib/dates";
import { setPlanFor } from "@/lib/planFor";
import { XIcon } from "./Icons";
import { Gym, type GymIcon } from "./GymIcons";

export function AddToDay({ date, onClose }: { date: string; onClose: () => void }) {
  const router = useRouter();
  const today = todayKey();
  const [day, setDay] = useState(date >= today ? date : today);
  const ready = () => { setPlanFor(day); router.push("/workout"); };
  const all: { ic: GymIcon; title: string; sub: string; go: () => void }[] = [
    { ic: "dumbbell", title: "Ask Giddit", sub: "Tap the body part and time; Giddit picks the moves.", go: () => { onClose(); openAssistant(`Build me a workout for ${day}: `); } },
    { ic: "kettlebell", title: "Ready-made", sub: "Finished workouts: pick one and plan it for this day.", go: ready },
    { ic: "barbell", title: "Build my own", sub: "Pick every move, set and rep.", go: () => router.push(`/workout/new?date=${day}`) },
    { ic: "chart", title: "Program", sub: "2–4 weeks of workouts that level up.", go: () => router.push("/programs") },
  ];
  const opts = all.filter((o) => o.title !== "Ask Giddit" || giddOn(getData()));
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Add a workout" onClick={(e) => e.stopPropagation()}>
        <div className="between">
          <h2 className="h2" style={{ margin: 0 }}>Add a workout</h2>
          <button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button>
        </div>
        <label className="add-day">
          <span className="label">Day</span>
          <span className="row" style={{ gap: 10, alignItems: "center" }}>
            <b className="grow">{day === today ? "Today" : shortDate(day)}</b>
            <input className="input sm" type="date" value={day} min={today} onChange={(e) => e.target.value && setDay(e.target.value)} aria-label="Pick the day" style={{ width: "auto" }} />
          </span>
        </label>
        <div className="stack-sm">
          {opts.map((o) => (
            <button key={o.title} className="add-opt" onClick={o.go}>
              <span className="add-opt-ic" aria-hidden><Gym name={o.ic} size={20} /></span>
              <span className="grow" style={{ textAlign: "left" }}><b>{o.title}</b><span className="small muted" style={{ display: "block" }}>{o.sub}</span></span>
              <span aria-hidden className="muted">›</span>
            </button>
          ))}
        </div>
        <Link className="link small" href="/progress" style={{ alignSelf: "center" }}>Open the full calendar ›</Link>
      </div>
    </div>
  );
}
