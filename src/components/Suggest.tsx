"use client";

// One of Giddit's ready suggestions (lib/suggest): icon, one line, one button, and "Not now" (hidden for a week).
import Link from "next/link";
import type { Suggestion } from "@/lib/suggest";
import { dismiss } from "@/lib/suggest";
import { update } from "@/lib/store";

export function SuggestRow({ s, onOp }: { s: Suggestion | null; onOp?: (op: NonNullable<Suggestion["op"]>) => void }) {
  if (!s) return null;
  const notNow = () => update((x) => { dismiss(x, s.key); });
  return (
    <div className="gid-suggest" role="note" aria-label="Giddit suggests">
      <span className="gid-suggest-ic" aria-hidden>{s.icon}</span>
      <span className="grow" style={{ minWidth: 0 }}>
        <b>{s.text}</b>
        {s.sub && <span className="small muted" style={{ display: "block" }}>{s.sub}</span>}
      </span>
      {s.href && s.label && <Link className="btn tiny primary" href={s.href}>{s.label}</Link>}
      {s.op && s.label && onOp && <button className="btn tiny primary" onClick={() => onOp(s.op!)}>{s.label}</button>}
      <button className="gid-suggest-x" onClick={notNow} aria-label="Not now">×</button>
    </div>
  );
}
