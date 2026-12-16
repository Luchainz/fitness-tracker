"use client";

// A plan in 2 steps (owner, Dec 15 cleanup; same as a meal plan): 1 Start from, 2 Make it yours (the plan page:
// days, how long, Start). One way in, from Workouts' "A plan" chip and My plans' + New plan.
import { Em } from "@/components/LineIcons";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Data } from "@/lib/types";
import { copyPlan, editPlan, keepWorkout, myRoutines, newPlan } from "@/lib/mine";
import { PRESETS } from "@/lib/content/programs";
import { countExercises } from "@/lib/workouts";
import { shortDate } from "@/lib/dates";
import { XIcon } from "./Icons";

// Spread N workouts over the week, Monday first, with rest days between where it fits.
const SPREAD: Record<number, number[]> = { 1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 2, 3, 4], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6] };

type Pick = "mine" | "done" | "plan" | null;

export function PlanStart({ d, onClose }: { d: Data; onClose: () => void }) {
  const router = useRouter();
  const [open, setOpen] = useState<Pick>(null);
  const [sel, setSel] = useState<string[]>([]);
  const mine = myRoutines(d).sort((a, b) => (b.lastUsed ?? "").localeCompare(a.lastUsed ?? "") || b.createdAt - a.createdAt);
  const done = Object.values(d.workouts).filter((w) => w.status === "completed" && w.blocks.some((b) => b.exercises.length))
    .sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
  const plans = d.myPlans ?? [];
  const lv = d.profile?.level ?? 0;
  const rec = PRESETS.map((p, i) => ({ p, i })).filter(({ p }) => p[3] === lv).slice(0, 1)[0] ?? { p: PRESETS[0], i: 0 };
  const toPlan = (rids: string[]) => {
    const id = newPlan();
    const slots = SPREAD[Math.min(7, rids.length)] ?? SPREAD[3];
    editPlan(id, (x) => { rids.slice(0, 7).forEach((r, k) => { x.days[slots[k]].push(r); }); });
    router.push(`/programs/mine?id=${id}`);
  };
  const flip = (k: string) => setSel(sel.includes(k) ? sel.filter((x) => x !== k) : [...sel, k]);
  const next = () => {
    if (open === "mine") toPlan(sel);
    if (open === "done") toPlan(sel.map((wid) => { const w = d.workouts[wid]; return keepWorkout({ name: w.name || "Workout", kind: w.kind, blocks: w.blocks, extras: w.extras }); }));
  };
  const row = (k: Pick, em: string, title: string, sub: string, n: number) => (
    <button className={`ps-row ${open === k ? "on" : ""}`} aria-expanded={open === k} disabled={!n} onClick={() => { setOpen(open === k ? null : k); setSel([]); }}>
      <span className="ps-em" aria-hidden><Em e={em} /></span>
      <span className="grow"><b>{title}</b><small>{n ? sub : "Nothing yet"}</small></span>
      <span className="ps-chev" aria-hidden>{open === k ? "−" : "›"}</span>
    </button>
  );
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet plan-start" role="dialog" aria-modal="true" aria-label="Make a plan" onClick={(e) => e.stopPropagation()}>
        <div className="ps-steps" aria-hidden><i className="on" /><i /></div>
        <div className="between"><h2 className="h2" style={{ margin: 0 }}>Start from</h2><button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button></div>
        {row("mine", "★", "My workouts", mine.slice(0, 2).map((r) => r.name).join(", ") + (mine.length > 2 ? ` +${mine.length - 2}` : ""), mine.length)}
        {open === "mine" && mine.map((r) => (
          <button key={r.id} className={`ps-pick ${sel.includes(r.id) ? "on" : ""}`} aria-pressed={sel.includes(r.id)} onClick={() => flip(r.id)}>
            <span className="ps-tick" aria-hidden>{sel.includes(r.id) ? "✓" : ""}</span><span className="grow">{r.name}</span>
          </button>
        ))}
        {row("done", "🕑", "What I've done", "Your recent workouts, one tap each", done.length)}
        {open === "done" && done.map((w) => (
          <button key={w.id} className={`ps-pick ${sel.includes(w.id) ? "on" : ""}`} aria-pressed={sel.includes(w.id)} onClick={() => flip(w.id)}>
            <span className="ps-tick" aria-hidden>{sel.includes(w.id) ? "✓" : ""}</span><span className="grow">{w.name || "Workout"}<small> · {shortDate(w.date)} · {countExercises(w)} exercises</small></span>
          </button>
        ))}
        {(open === "mine" || open === "done") && <button className="btn primary block" disabled={!sel.length} onClick={next}>{sel.length ? `Next: put ${sel.length} on your week` : "Pick one or more"}</button>}
        {row("plan", "📋", "A plan I have", "Copy it, keep the old one", plans.length)}
        {open === "plan" && plans.map((p) => (
          <button key={p.id} className="ps-pick" onClick={() => { const nid = copyPlan(p.id); if (nid) router.push(`/programs/mine?id=${nid}`); }}>
            <span className="ps-tick" aria-hidden>⧉</span><span className="grow">{p.name}</span>
          </button>
        ))}
        <button className="ps-row ps-gid" onClick={() => router.push(`/programs?p=${rec.i}`)}>
          <span className="ps-em" aria-hidden>✦</span>
          <span className="grow"><b>Giddit recommends · {rec.p[0]}</b><small>{rec.p[2]} days a week, at your level</small></span>
          <span className="ps-chev" aria-hidden>›</span>
        </button>
        <button className="ps-row" onClick={() => router.push(`/programs/mine?id=${newPlan()}`)}>
          <span className="ps-em" aria-hidden>✏️</span>
          <span className="grow"><b>Scratch</b><small>Pick days, then what goes on each</small></span>
          <span className="ps-chev" aria-hidden>›</span>
        </button>
      </div>
    </div>
  );
}
