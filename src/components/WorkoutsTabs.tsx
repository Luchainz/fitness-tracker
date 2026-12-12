"use client";

import { TourButton } from "./Tour";

// One header for the Workouts tab (owner, Dec 12; idea from a store-style tab row): the app header (avatar, Saved,
// Giddit). The For you · Browse · Programs row was removed in the restructure (owner, Dec 12): one Workouts page. Saved moved up to the bookmark in the app header, so it's handy everywhere.
import { AppHeader } from "./Brand";
import type { Data } from "@/lib/types";

// Search and + Build left the header (owner, Dec 12: "way too much going on up there"). Giddit builds workouts; "build it
// yourself" sits under the Giddit row on the Workouts page.
export function WorkoutsTabs({ d }: { d: Data; onSearch?: () => void; searching?: boolean }) {
  return (
    <div className="wk-head">
      <AppHeader d={d} />
      <div className="between">
        <h1 className="title page-title">Workouts <TourButton page="workouts" /></h1>
      </div>
    </div>
  );
}
