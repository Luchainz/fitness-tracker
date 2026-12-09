// "Just looking?" sample data: three months of made-up training so every screen has something to show.
// Only used when someone asks for it on Welcome; "Start fresh" erases it.
import { addDays, todayKey } from "./dates";
import { uid } from "./store";
import type { Block, Data, JournalEntry, Workout, WorkoutExercise } from "./types";

const ex = (id: string, name: string, equipment: string, sets: number, target: number, weight: string, timed = false): WorkoutExercise => ({
  uid: uid(), exerciseId: id, name, equipment, kind: timed ? "timed" : "reps", rest: timed ? 30 : 90,
  sets: Array.from({ length: sets }, () => ({ done: true, target, weight })),
});
const r5 = (n: number) => String(Math.round(n / 5) * 5);

export function sampleData(firstName: string): Data {
  const today = todayKey();
  const workouts: Record<string, Workout> = {};
  const journal: Record<string, JournalEntry> = {};
  const notes = ["Squats felt strong. Depth was good.", "Tired today but finished everything.", "New bench PR!", "", "", "Short on time, kept rests tight."];
  for (let i = 0; i < 28; i++) {
    const date = addDays(today, -(96 - Math.round(i * 3.4)));
    if (date >= today) continue;
    const kind = ["Leg day", "Push day", "Pull day"][i % 3];
    const blocks: Block[] =
      kind === "Leg day" ? [
        { uid: uid(), part: "Legs", exercises: [ex("0043", "Barbell back squat", "Barbell", 3, 5, r5(135 + i * 3)), ex("0085", "Barbell romanian deadlift", "Barbell", 3, 8, r5(115 + i * 2)), ex("1460", "Walking lunge", "Bodyweight", 2, 12, "")] },
        { uid: uid(), part: "Core", exercises: [ex("custom-plank", "Plank", "Bodyweight", 3, 30 + i, "", true)] },
      ] : kind === "Push day" ? [
        { uid: uid(), part: "Chest", exercises: [ex("0025", "Barbell bench press", "Barbell", 3, 8, r5(95 + i * 2)), ex("0662", "Push-up", "Bodyweight", 2, 12 + Math.round(i / 2), "")] },
        { uid: uid(), part: "Shoulders", exercises: [ex("0405", "Dumbbell seated shoulder press", "Dumbbells", 3, 10, r5(20 + i * 0.6)), ex("0334", "Dumbbell lateral raise", "Dumbbells", 3, 12, "12")] },
      ] : [
        { uid: uid(), part: "Back", exercises: [ex("0150", "Lat pulldown (cable)", "Cable", 3, 10, r5(80 + i * 1.5)), ex("0292", "One-arm dumbbell row", "Dumbbells", 3, 10, r5(35 + i))] },
        { uid: uid(), part: "Arms", exercises: [ex("0294", "Dumbbell biceps curl", "Dumbbells", 3, 12, r5(20 + i * 0.4))] },
      ];
    const id = uid();
    const start = new Date(`${date}T18:10:00`).getTime();
    workouts[id] = {
      id, name: kind === "Leg day" ? "Legs + Core" : kind === "Push day" ? "Chest + Shoulders" : "Back + Arms", kind, date, status: "completed",
      createdAt: start, startedAt: start, finishedAt: start + (45 + (i % 4) * 5) * 60e3, elapsedMs: (45 + (i % 4) * 5) * 60e3,
      blocks, extras: [{ uid: uid(), name: "Treadmill", details: "10 min · running", where: "warmup", done: true }],
      note: notes[i % notes.length], feeling: notes[i % notes.length] ? 3 + (i % 3) : undefined,
    };
  }
  for (let i = 0; i <= 13; i++) {
    const date = addDays(today, -91 + i * 7);
    journal[date] = {
      date, weight: Math.round((196 - i * 0.8 + (i % 3 === 0 ? 0.5 : 0)) * 10) / 10, sleepMin: 400 + (i % 4) * 20, wake: 3 + (i % 3),
      meals: [{ uid: uid(), cat: "breakfast", time: "07:30", text: "Eggs and oatmeal" }, { uid: uid(), cat: "lunch", time: "12:30", text: "Chicken, rice, greens" }],
      notes: i % 2 ? "Good energy." : "", updatedAt: Date.now(),
    };
  }
  const routineId = uid();
  const lastPush = Object.values(workouts).filter((w) => w.kind === "Push day").pop()!;
  return {
    version: 1,
    profile: { firstName, lastName: "", birthday: "", tips: false, workoutsAWeek: "2-4", level: 1, goals: ["Build muscle"], enjoys: ["Lifting"], createdAt: Date.now() },
    workouts,
    customExercises: [],
    favourites: ["0043", "0025"],
    picks: [],
    routines: { [routineId]: { id: routineId, name: "Push day A", kind: "Push day", blocks: lastPush.blocks.map((b) => ({ ...b, exercises: b.exercises.map((e) => ({ ...e, sets: e.sets.map((s) => ({ ...s, done: false })) })) })), createdAt: Date.now(), timesUsed: 6, lastUsed: lastPush.date } },
    schedules: [{ id: uid(), routineId, date: addDays(today, 2), repeat: "weekly", skip: [] }],
    saved: [`r:${routineId}`],
    journal,
    goals: [{ id: uid(), type: "strength", title: "Barbell bench press", exerciseId: "0025", start: 135, goal: 185, now: 135, unit: "lb", step: 10, startDate: addDays(today, -21), endDate: addDays(today, 160), createdAt: Date.now() }],
    weightGoal: { startLb: 196, startDate: addDays(today, -91), targetLb: 180, months: 6 },
    programs: [],
    learn: { read: ["sets", "warm"], saved: ["protein"], requests: [] },
    ownGoals: [{ id: uid(), text: "Run a mile without stopping" }, { id: uid(), text: "10 push-ups in a row", done: addDays(today, -20) }],
  };
}
