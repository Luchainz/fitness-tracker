"use client";

import { useState } from "react";
import { GROUPS_FOR } from "@/lib/bodymap";
import { BodyPair, toneOfGroup } from "./BodyPair";
import { TONES } from "./BodyFigure";

// Muscles worked card (3.3): front and back figures, main muscle red with a glow, helpers orange, the rest grey.
// Male / Female swaps the shape and is remembered. Tap a legend chip to light up only that muscle.

export function MuscleMap({
  main, helpers, equipment, body,
}: {
  main: string | null; // tidy muscle names (src/lib/muscles.ts)
  helpers: string[];
  equipment: string;
  body: "male" | "female";
}) {
  const [focus, setFocus] = useState<string | null>(null);
  const fem = body === "female";
  const mainShown = main && (!focus || focus === main) ? GROUPS_FOR[main] ?? [] : [];
  const helpShown = helpers.filter((h) => !focus || focus === h).flatMap((h) => GROUPS_FOR[h] ?? []);
  const legend = [...(main ? [{ name: main, isMain: true }] : []), ...helpers.map((h) => ({ name: h, isMain: false }))]
    .filter((l) => GROUPS_FOR[l.name]);

  return (
    <section className="card">
      <div className="between">
        <span className="card-title">Muscles worked</span>
      </div>
      {/* BodyPair (one layout, Dec 15): front and back on a pale panel, main muscle full colour, helpers lighter. */}
      <BodyPair female={fem} size="lg" label={`${fem ? "Female" : "Male"} body, front and back`}
        lit={Object.fromEntries([...helpShown.map((g) => [g, 0.45] as const), ...mainShown.map((g) => [g, 1] as const)])} />
      {legend.length > 0 && (
        <div className="chips" style={{ gap: 6 }}>
          {legend.map((l) => (
            <button key={l.name} className="chip" style={{ height: 32, padding: "0 10px", borderColor: focus === l.name ? "var(--text)" : undefined, background: focus === l.name ? "var(--border)" : "transparent", color: "var(--text)" }}
              aria-pressed={focus === l.name} onClick={() => setFocus(focus === l.name ? null : l.name)}>
              <span style={{ width: 10, height: 10, borderRadius: 3, background: TONES[toneOfGroup((GROUPS_FOR[l.name] ?? ["chest"])[0])].lo, opacity: l.isMain ? 1 : 0.5 }} />
              {l.name}{l.isMain ? " (main)" : ""}
            </button>
          ))}
        </div>
      )}
      <span className="small muted">
        {focus ? `Showing only ${focus.toLowerCase()}. Tap it again to see all.` : "Strong colour = main muscle, light = helpers. Tap a name to see just that one."} Equipment: {equipment.toLowerCase()}.
      </span>
    </section>
  );
}
