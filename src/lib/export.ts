"use client";

import type { Data } from "./types";

// Download my data (3.22 step 7). A spreadsheet (CSV) of every set, and a full copy of everything as JSON.
const cell = (v: unknown) => {
  const s = v === undefined || v === null ? "" : String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function workoutsCsv(d: Data): string {
  const rows = [["Date", "Workout", "Kind of day", "Status", "Block", "Exercise", "Set", "Reps or seconds", "Weight (lb)", "Done", "With"]];
  const ws = Object.values(d.workouts).sort((a, b) => a.date.localeCompare(b.date));
  for (const w of ws)
    for (const b of w.blocks)
      for (const e of b.exercises)
        e.sets.forEach((s, i) => rows.push([w.date, w.name, w.kind, w.status, b.part, e.name, String(i + 1), `${s.target}${e.kind === "timed" ? " s" : ""}`, s.weight, s.done ? "yes" : "no", b.partner?.name ?? ""]));
  return rows.map((r) => r.map(cell).join(",")).join("\n");
}

export function journalCsv(d: Data): string {
  const rows = [["Date", "Sleep (min)", "Body weight (lb)", "Woke up (1-5)", "Meals", "Notes"]];
  for (const e of Object.values(d.journal).sort((a, b) => a.date.localeCompare(b.date)))
    rows.push([e.date, String(e.sleepMin ?? ""), String(e.weight ?? ""), String(e.wake ?? ""), e.meals.map((m) => `${m.cat}${m.time ? ` ${m.time}` : ""}: ${m.text}`).join("; "), e.notes]);
  return rows.map((r) => r.map(cell).join(",")).join("\n");
}

export function download(name: string, text: string, type = "text/csv") {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
