"use client";

// Calendar (owner, Dec 15): its own page, opened from Home's week ⋯ and Activity's ⋯ (one way to each thing).
import { BackButton, Screen } from "@/components/Chrome";
import { CalendarView } from "@/components/CalendarView";

export default function CalendarPage() {
  return (
    <Screen>{(d) => (
      <>
        <div className="head"><BackButton /></div>
        <CalendarView d={d} />
      </>
    )}</Screen>
  );
}
