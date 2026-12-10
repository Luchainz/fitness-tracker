"use client";

// The ways to start a workout (owner, Dec 10: one set of choices everywhere, same names and icons):
// Pick for me, Ready-made, Build my own, and (where there's room) Program. Each opens on the given day.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { todayKey } from "@/lib/dates";
import { setPlanFor } from "@/lib/planFor";
import { Gym } from "./GymIcons";

export function TrainChoices({ date = todayKey(), program = false, subs = false }: { date?: string; program?: boolean; subs?: boolean }) {
  const router = useRouter();
  const forDay = date !== todayKey();
  return (
    <div className={`wk-choices ${program ? "four" : ""}`}>
      <Link href={`/coach?into=draft&date=${date}`} className="wk-choice hot"><Gym name="dumbbell" size={20} /><b>Pick for me</b>{subs && <small>Body part and time; the app picks the moves.</small>}</Link>
      <button className="wk-choice" onClick={() => { setPlanFor(forDay ? date : null); router.push("/workout"); }}><Gym name="kettlebell" size={20} /><b>Ready-made</b>{subs && <small>Finished workouts to start or plan.</small>}</button>
      <Link href={`/workout/new${forDay ? `?date=${date}` : ""}`} className="wk-choice"><Gym name="barbell" size={20} /><b>Build my own</b>{subs && <small>Pick every move, set and rep.</small>}</Link>
      {program && <Link href="/programs" className="wk-choice"><Gym name="chart" size={20} /><b>Program</b>{subs && <small>2–4 weeks that level up.</small>}</Link>}
    </div>
  );
}
