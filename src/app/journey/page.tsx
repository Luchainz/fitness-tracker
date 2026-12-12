"use client";

// Your journey (owner, Dec 12, round 24): a timeline of the moments that matter, newest first. First workout,
// workout #10, #25…, new bests, first run, miles run, best streak. Worked out from what you logged.
import Link from "next/link";
import { BackButton, Screen } from "@/components/Chrome";
import { journey } from "@/lib/alive";
import { shortDate } from "@/lib/dates";
import type { Data } from "@/lib/types";

export default function JourneyPage() {
  return <Screen>{(d) => <Body d={d} />}</Screen>;
}

function Body({ d }: { d: Data }) {
  const all = journey(d);
  const years = new Map<string, typeof all>();
  for (const m of all) { const y = m.date.slice(0, 4); years.set(y, [...(years.get(y) ?? []), m]); }
  return (
    <>
      <div className="head"><BackButton /><div className="grow"><span className="label">Activity</span><h1 className="title page-title">Your journey</h1></div></div>
      {!all.length ? (
        <section className="card" style={{ gap: 8 }}>
          <b>Your story starts with one workout.</b>
          <span className="small muted">Your first workout, new bests and big milestones will show up here.</span>
          <Link className="btn primary small" style={{ alignSelf: "flex-start" }} href="/train">Start one ›</Link>
        </section>
      ) : (
        [...years.entries()].map(([y, list]) => (
          <section key={y} className="stack-sm">
            {years.size > 1 && <h2 className="shelf-title">{y}</h2>}
            <ol className="journey">
              {list.map((m, i) => {
                const inner = (<><span className="j-dot" aria-hidden>{m.icon}</span><span className="j-txt"><b>{m.title}</b>{m.sub && <small>{m.sub}</small>}<small className="j-date">{shortDate(m.date)}</small></span></>);
                return <li key={i}>{m.href ? <Link href={m.href} className="j-row">{inner}</Link> : <div className="j-row">{inner}</div>}</li>;
              })}
            </ol>
          </section>
        ))
      )}
    </>
  );
}
