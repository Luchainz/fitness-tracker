"use client";

// "More nutrients" (owner, Dec 15): calories and macros stay up front; fiber, sugar, sodium and vitamins sit behind
// one tap, each with its share of the daily value. Only what the food database gave; nothing is guessed.
import { useState } from "react";
import { MICROS } from "@/lib/micros";
import type { Micros } from "@/lib/types";

export function MicrosFold({ m, note, label = "More nutrients" }: { m?: Micros; note?: string; label?: string }) {
  const [open, setOpen] = useState(false);
  const rows = MICROS.filter((d) => typeof m?.[d.k] === "number");
  if (!rows.length) return null;
  return (
    <div className="micros">
      <button className="micros-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span>{label}</span><span className="muted small">{open ? "−" : "+"}</span>
      </button>
      {open && (
        <div className="micros-list">
          {rows.map((d) => {
            const v = m![d.k]!;
            const pct = Math.round((v / d.dv) * 100);
            return (
              <div key={d.k} className="micro-row">
                <span className="grow">{d.label}</span>
                <b className="num">{v.toLocaleString()} {d.unit}</b>
                <span className="micro-dv num muted">{pct}%</span>
              </div>
            );
          })}
          <span className="small faint">% of the daily value on food labels.{note ? ` ${note}` : ""}</span>
        </div>
      )}
    </div>
  );
}
