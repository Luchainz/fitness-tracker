"use client";

import { BackButton, Screen } from "@/components/Chrome";
import { CalendarView } from "@/components/CalendarView";

// Calendar / History (3.5). Also at the top of Progress (Dec 10); this page stays for links to it.
export default function Calendar() {
  return <Screen>{(d) => <><BackButton href="/progress" label="Progress" /><CalendarView d={d} /></>}</Screen>;
}
