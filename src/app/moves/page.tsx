"use client";

// How to do a named move (owner, Dec 9): the moves in workouts that aren't in the exercise library (yoga, Pilates,
// stretches, drills, cardio). Steps, where to feel it, a mistake to avoid, a 3D figure when one fits, and a video.
// /moves?name=Tree%20pose%2C%20toe%20down
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { ExerciseDemo } from "@/components/ExerciseFigure";
import { howtoFor, videoUrl } from "@/lib/content/howto";
import { figureKind } from "@/lib/figure3d";
import { matchExercise } from "@/lib/moves";

export default function MovePage() {
  return (
    <Suspense>
      <Screen tabs={false}>{() => <Body />}</Screen>
    </Suspense>
  );
}

function Body() {
  const name = useSearchParams().get("name") ?? "";
  const h = howtoFor(name);
  const id = matchExercise(h?.name ?? name).id;
  const ownId = matchExercise(name).id;
  const figId = figureKind(ownId) ? ownId : figureKind(id) ? id : null;
  const kind = figId ? figureKind(figId) : null;

  return (
    <>
      <div className="head">
        <BackButton />
        <div className="grow stack-sm" style={{ gap: 4 }}>
          <span className="label">How to do it{h ? ` · ${h.part}` : ""}</span>
          <h1 className="title" style={{ fontSize: 24 }}>{name || "Move"}</h1>
          {h && h.name.toLowerCase() !== name.toLowerCase() && <span className="small muted">A version of {h.name}</span>}
        </div>
      </div>

      {figId && (
        <>
          <ExerciseDemo id={figId} name={name} />
          {kind === "close" && <span className="small faint" style={{ marginTop: -6 }}>Closest movement shown; the steps and video show the exact move.</span>}
        </>
      )}

      <a className="btn primary block big" href={videoUrl(name, h)} target="_blank" rel="noopener noreferrer">▶ Watch a video on YouTube</a>

      {h ? (
        <>
          <section className="card">
            <span className="card-title">How to do it</span>
            {h.steps.map((s, i) => (
              <div key={i} className="row" style={{ alignItems: "flex-start" }}>
                <span style={{ flex: "none", width: 24, height: 24, borderRadius: "50%", background: "var(--accent-fill)", color: "var(--on-accent)", fontWeight: 700, fontSize: 13.5, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{i + 1}</span>
                <span style={{ color: "var(--text-2)" }}>{s}</span>
              </div>
            ))}
          </section>
          <section className="card" style={{ gap: 8 }}>
            <div className="stack-sm"><span className="label accent">You should feel it in</span><span>{h.feel}</span></div>
            <div className="stack-sm"><span className="label" style={{ color: "var(--warn)" }}>Avoid</span><span>{h.avoid}</span></div>
          </section>
        </>
      ) : (
        <div className="panel small muted">No written steps for this one yet. The video above shows how it&apos;s done.</div>
      )}
      <span className="small faint">Videos open YouTube in a new tab; they&apos;re made by other people, so pick one from a coach you trust.</span>
    </>
  );
}
