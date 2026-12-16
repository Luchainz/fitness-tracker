"use client";

// Nutrition (owner, Dec 16: "Are we being redundant? Can we make this section maybe 1 thing that matters and we can build
// it and around it easily"). One thing: the day's food card, the same one Home shows, with ‹ › to move between days.
// Inside it: calories and macros (micros behind one tap), each meal ✓ eaten / ○ planned, a water line, and two buttons:
// + Log food (type, say, scan or pick, in one sheet) and ⚒ Plan (a meal plan in 2 steps). Goals, the water goal and
// What to eat & why live in its ⋯. /food?plan=1 opens ⚒ Plan straight away (Home's "make a meal plan" suggestion); /food?scan=1 opens Log food with the
// scanner up (Giddit's + list).
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { TourButton } from "@/components/Tour";
import { Screen } from "@/components/Chrome";
import { AppHeader } from "@/components/Brand";
import { DateBar } from "@/components/JournalFuel";
import { TodayFood } from "@/components/food/TodayFood";
import { WaterCard } from "@/components/Water";
import { wants } from "@/lib/helpWith";
import { todayKey } from "@/lib/dates";
import type { Data } from "@/lib/types";

export default function NutritionPage() {
  return <Suspense><Screen>{(d) => <Body d={d} />}</Screen></Suspense>;
}

function Body({ d }: { d: Data }) {
  const params = useSearchParams();
  const date = params.get("date") || todayKey();
  return (
    <>
      <AppHeader d={d} />
      <h1 className="title">Nutrition <TourButton page="nutrition" /></h1>
      <DateBar date={date} base="/food" ahead={14} />
      <TodayFood key={date} d={d} date={date} full startPlan={!!params.get("plan")} startScan={!!params.get("scan")} />
      {/* Water under the food card (owner's mockup, Dec 16), the same one-line card as Home. */}
      {wants(d, "water") && date === todayKey() && <WaterCard d={d} />}
    </>
  );
}
