"use client";

// Workouts tab pieces (Master UI, Dec 12): song-list routine rows (48px thumb, two lines, Start pill, ⋯: Send to
// Friend, Co-Train, Delete) and Sent & Shared plans (Preview Guided View, Co-Train).
import { copyWorkout, deleteWorkout, planColor, planEnd, planWorkouts } from "@/lib/mine";
import { partColor } from "@/lib/parts";
import type { CSSProperties } from "react";
import { shortDate, todayKey } from "@/lib/dates";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { routineParts, startRoutine } from "@/lib/routines";
import { shareLink, shareUrl, workoutPayload } from "@/lib/share";
import { update } from "@/lib/store";
import type { Data, MyPlan, Routine, SentPlan } from "@/lib/types";
import Link from "next/link";
import { guidedUrl } from "./Assistant";
import { DotsIcon } from "./Icons";

export function RowMenu({ items }: { items: { label: string; danger?: boolean; go: () => void }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="row-menu">
      <button className="song-more" aria-label="More actions" aria-expanded={open} onClick={() => setOpen(!open)}><DotsIcon size={18} /></button>
      {open && (
        <span className="row-menu-pop" role="menu">
          {items.map((it) => <button key={it.label} role="menuitem" className={it.danger ? "danger" : ""} onClick={() => { setOpen(false); it.go(); }}>{it.label}</button>)}
        </span>
      )}
    </span>
  );
}

/** A routine as a song-list row: thumb, name + parts, Start, ⋯. */
export function RoutineSongRow({ d, r, onShared }: { d: Data; r: Routine; onShared: (msg: string) => void }) {
  const router = useRouter();
  const [sure, setSure] = useState(false);
  const n = r.blocks.reduce((t, b) => t + b.exercises.length, 0);
  return (
    <div className="song-row list">
      <span className="song-thumb tinted" aria-hidden style={{ "--c": partColor(r.blocks[0]?.part ?? "Full body") } as CSSProperties}>{r.name[0]?.toUpperCase()}</span>
      <span className="grow" style={{ minWidth: 0 }}>
        <b className="song-title">{r.name}</b>
        <span className="small muted song-sub">{routineParts(r) || r.kind} · {n} exercises</span>
      </span>
      {sure ? (
        <span className="row" style={{ gap: 6 }}>
          <button className="btn tiny" onClick={() => setSure(false)}>Keep</button>
          <button className="btn tiny danger" onClick={() => deleteWorkout(r.id)}>Delete</button>
        </span>
      ) : (
        <>
          <button className="start-pill" onClick={() => router.push(`/workout/${startRoutine(r.id)}`)}>Start</button>
          <RowMenu items={[
            { label: "Edit", go: () => router.push(`/workout/new?routine=${r.id}&edit=1`) },
            { label: "Make a copy to change", go: () => { const id = copyWorkout(r.id); if (id) router.push(`/workout/new?routine=${id}&edit=1`); } },
            { label: "Send to Friend", go: async () => onShared(await shareLink(r.name, shareUrl(workoutPayload(r, d.profile?.firstName)))) },
            { label: "Delete", danger: true, go: () => setSure(true) },
          ]} />
        </>
      )}
    </div>
  );
}

/** A plan made for someone else: preview what they see or share it again. */
export function SentPlanRow({ p, d, onShared }: { p: SentPlan; d: Data; onShared: (msg: string) => void }) {
  return (
    <div className="song-row list">
      <span className="song-thumb shared" aria-hidden>{p.name[0]?.toUpperCase()}</span>
      <span className="grow" style={{ minWidth: 0 }}>
        <b className="song-title">{p.name}&apos;s {p.summary.split(" ").slice(0, 4).join(" ")}</b>
        <span className="small muted song-sub">{[p.workout ? `${p.workout.blocks.reduce((t, b) => t + b.exercises.length, 0)} exercises` : "", p.meals?.length ? `${p.meals.length} meals` : ""].filter(Boolean).join(" · ") || p.summary}</span>
      </span>
      <a className="start-pill ghost" href={guidedUrl(p, d.profile?.firstName)} target="_blank" rel="noreferrer">Preview</a>
      <RowMenu items={[
        { label: "Share link again", go: async () => onShared(await shareLink(`${p.name}'s plan`, guidedUrl(p, d.profile?.firstName))) },
        { label: "Delete", danger: true, go: () => update((x) => { x.sentPlans = (x.sentPlans ?? []).filter((y) => y.id !== p.id); }) },
      ]} />
    </div>
  );
}

/** One of your plans (owner, Dec 12): name, days a week, and whether it is running. */
export function PlanRow({ p }: { p: MyPlan }) {
  const n = planWorkouts(p);
  const running = !!p.startDate && (planEnd(p) ?? "") >= todayKey();
  return (
    <Link className="song-row list" href={`/programs/mine?id=${p.id}`}>
      <span className="song-thumb tinted" aria-hidden style={{ "--c": planColor(p) } as CSSProperties}>{p.name[0]?.toUpperCase()}</span>
      <span className="grow" style={{ minWidth: 0 }}>
        <b className="song-title">{p.name}</b>
        <span className="small muted song-sub">{n} day{n === 1 ? "" : "s"} a week{running ? ` · running to ${shortDate(planEnd(p)!)}` : p.from ? ` · from ${p.from}` : ""}</span>
      </span>
      <span aria-hidden className="muted">›</span>
    </Link>
  );
}
