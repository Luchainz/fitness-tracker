"use client";

import { Screen } from "./Chrome";

/** A tab that is planned for a later build stage (handoff section 0, build order). */
export function ComingSoon({ title, stage, lines }: { title: string; stage: number; lines: string[] }) {
  return (
    <Screen>
      {() => (
        <>
          <h1 className="title">{title}</h1>
          <section className="card">
            <span className="tag green" style={{ alignSelf: "flex-start" }}>Coming in stage {stage}</span>
            <ul style={{ margin: 0, paddingLeft: 18, color: "var(--text-2)", display: "grid", gap: 6 }}>
              {lines.map((l) => <li key={l}>{l}</li>)}
            </ul>
            <span className="small muted">Everything you log now is kept, so these fill in from your history when they arrive.</span>
          </section>
        </>
      )}
    </Screen>
  );
}
