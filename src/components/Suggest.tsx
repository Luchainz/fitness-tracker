"use client";

// One of Giddit's ready suggestions (lib/suggest): icon, one line, one button, and "Not now" (hidden for a week).
// Owner, Dec 15: "if you notice the person is choosing the recommendations we're on the right path, if not you can
// ask them what they would prefer." Each kind of suggestion keeps a quiet tally of picks and Not nows. After 3 Not
// nows in a row of one kind, Giddit asks once what they'd like more of, saves it, and stops that kind.
import { Em } from "@/components/LineIcons";
import Link from "next/link";
import type { Suggestion } from "@/lib/suggest";
import { dismiss } from "@/lib/suggest";
import { getData, update } from "@/lib/store";
import type { Data } from "@/lib/types";

export const kindOf = (key: string) => key.split(":")[0];
export const PREFER = ["Strength", "Cardio", "Stretch & yoga", "Shorter workouts"];

export function tally(d: Data, key: string, how: "pick" | "skip") {
  const t = ((d.sugTally ??= {})[kindOf(key)] ??= { pick: 0, skip: 0 });
  if (how === "pick") { t.pick++; t.skip = 0; } else t.skip++;
}
/** Ask once after 3 Not nows of one kind in a row; never again for that kind. */
export const shouldAsk = (d: Data, key: string) => { const t = d.sugTally?.[kindOf(key)]; return !!t && t.skip >= 3 && !t.asked; };
export const isOff = (d: Data, key: string) => !!d.sugTally?.[kindOf(key)]?.off;

export function SuggestRow({ s, onOp }: { s: Suggestion | null; onOp?: (op: NonNullable<Suggestion["op"]>) => void }) {
  if (!s) return null;
  const d = getData();
  if (isOff(d, s.key)) return null;
  if (shouldAsk(d, s.key)) return <AskPrefer k={kindOf(s.key)} />;
  const notNow = () => update((x) => { dismiss(x, s.key); tally(x, s.key, "skip"); });
  const picked = () => update((x) => { tally(x, s.key, "pick"); });
  return (
    <div className="gid-suggest" role="note" aria-label="Giddit suggests">
      <span className="gid-suggest-ic" aria-hidden><Em e={s.icon} /></span>
      <span className="grow" style={{ minWidth: 0 }}>
        <b>{s.text}</b>
        {s.sub && <span className="small muted" style={{ display: "block" }}>{s.sub}</span>}
      </span>
      {s.href && s.label && <Link className="btn tiny primary" href={s.href} onClick={picked}>{s.label}</Link>}
      {s.op && s.label && onOp && <button className="btn tiny primary" onClick={() => { picked(); onOp(s.op!); }}>{s.label}</button>}
      <button className="gid-suggest-x" onClick={notNow} aria-label="Not now">×</button>
    </div>
  );
}

function AskPrefer({ k }: { k: string }) {
  const done = (pick: string | null) => update((x) => {
    const t = ((x.sugTally ??= {})[k] ??= { pick: 0, skip: 0 });
    t.asked = true; t.off = true;
    if (pick) x.prefer = [...new Set([...(x.prefer ?? []), pick])];
  });
  return (
    <div className="gid-suggest gid-ask" role="note" aria-label="Giddit asks">
      <span className="gid-suggest-ic" aria-hidden><Em e="💬" /></span>
      <span className="grow" style={{ minWidth: 0 }}>
        <b>Want something different?</b>
        <span className="small muted" style={{ display: "block" }}>What would you like more of?</span>
        <span className="chips" style={{ marginTop: 8 }}>
          {PREFER.map((p) => <button key={p} className="chip" onClick={() => done(p)}>{p}</button>)}
        </span>
      </span>
      <button className="gid-suggest-x" onClick={() => done(null)} aria-label="No suggestions like this">×</button>
    </div>
  );
}
