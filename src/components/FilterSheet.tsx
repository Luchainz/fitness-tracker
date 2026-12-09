"use client";

// One way to filter everywhere (owner, Dec 9): a big "☰ Filter" button instead of rows of small chips you have to
// scroll sideways. It opens a sheet of large checkboxes in groups (each with Select all / Clear), an optional Sort,
// Clear all, and a live "Show N" button. Ticks in a group mean any of them; different groups must all match.
// The choice is remembered per page (Data.filters), so it's there next time.
import { useState } from "react";
import { update } from "@/lib/store";
import type { Data } from "@/lib/types";

export type Group = { key: string; title: string; options: [value: string, label: string][]; note?: string };
export type Pick = { sel: Record<string, string[]>; sort: string };
export const has = (p: Pick, k: string) => (p.sel[k] ?? []);
export const pickCount = (p: Pick) => Object.values(p.sel).reduce((n, v) => n + v.length, 0);

/** The page's last filter, remembered on this device. */
export function useSavedPick(d: Data, key: string, initial: Pick): [Pick, (p: Pick) => void] {
  const [p, setP] = useState<Pick>(() => d.filters?.[key] ?? initial);
  const set = (x: Pick) => { setP(x); update((dd) => { dd.filters = { ...(dd.filters ?? {}), [key]: x }; }); };
  return [p, set];
}

/** The Filter button, the count, and what's ticked as chips you tap to remove. */
export function FilterBar({ pick, groups, sorts, noun, count, onChange }: {
  pick: Pick; groups: Group[]; sorts?: string[]; noun: [string, string]; count: (p: Pick) => number;
  onChange: (p: Pick) => void;
}) {
  const [open, setOpen] = useState(false);
  const n = pickCount(pick);
  const shown = count(pick);
  const chips = groups.flatMap((g) => (pick.sel[g.key] ?? []).map((v) => ({ g: g.key, v, label: g.options.find((o) => o[0] === v)?.[1] ?? v })));
  const sorted = sorts && pick.sort && pick.sort !== sorts[0];
  return (
    <>
      <div className="row" style={{ gap: 8, flexWrap: "wrap" }}>
        <button className={`btn ${n ? "primary" : ""}`} style={{ height: 46, padding: "0 18px", fontSize: 16 }} onClick={() => setOpen(true)} aria-haspopup="dialog">
          ☰ Filter{sorts ? " & sort" : ""}{n ? ` · ${n}` : ""}
        </button>
        <span className="small muted grow">{shown} {shown === 1 ? noun[0] : noun[1]}{sorted ? ` · ${pick.sort}` : ""}</span>
        {(n > 0 || sorted) && <button className="link" onClick={() => onChange({ sel: {}, sort: sorts?.[0] ?? "" })}>Clear all</button>}
      </div>
      {chips.length > 0 && (
        <div className="chips">
          {chips.map((c) => (
            <button key={c.g + c.v} className="chip on" aria-label={`Remove ${c.label}`}
              onClick={() => onChange({ ...pick, sel: { ...pick.sel, [c.g]: (pick.sel[c.g] ?? []).filter((x) => x !== c.v) } })}>{c.label} ✕</button>
          ))}
        </div>
      )}
      {open && <CheckSheet pick={pick} groups={groups} sorts={sorts} noun={noun} count={count} onClose={() => setOpen(false)} onApply={(p) => { onChange(p); setOpen(false); }} />}
    </>
  );
}

function CheckSheet({ pick, groups, sorts, noun, count, onApply, onClose }: {
  pick: Pick; groups: Group[]; sorts?: string[]; noun: [string, string]; count: (p: Pick) => number;
  onApply: (p: Pick) => void; onClose: () => void;
}) {
  const [p, setP] = useState<Pick>({ sel: { ...pick.sel }, sort: pick.sort || sorts?.[0] || "" });
  const n = count(p);
  const setGroup = (k: string, v: string[]) => setP((x) => ({ ...x, sel: { ...x.sel, [k]: v } }));
  const box = (on: boolean) => ({ minHeight: 48, padding: "0 12px", borderRadius: 12, border: `1px solid ${on ? "var(--accent)" : "var(--border)"}`, background: on ? "var(--accent-soft-bg)" : "var(--tabbar)", cursor: "pointer", gap: 10 });

  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Filter" onClick={(e) => e.stopPropagation()} style={{ paddingBottom: 0 }}>
        <div className="between">
          <h2 className="title" style={{ fontSize: 22, margin: 0 }}>Filter{sorts ? " & sort" : ""}</h2>
          <button className="link" onClick={() => setP({ sel: {}, sort: sorts?.[0] ?? "" })}>Clear all</button>
        </div>

        {sorts && (
          <section className="stack-sm" aria-label="Sort">
            <b>Sort</b>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {sorts.map((s) => (
                <label key={s} className="row" style={box(p.sort === s)}>
                  <input type="radio" name="sort" checked={p.sort === s} onChange={() => setP((x) => ({ ...x, sort: s }))} style={{ width: 20, height: 20, accentColor: "var(--accent)", flex: "none" }} />
                  <span style={{ fontSize: 15, fontWeight: 600 }}>{s}</span>
                </label>
              ))}
            </div>
          </section>
        )}

        {groups.filter((g) => g.options.length).map((g) => {
          const cur = p.sel[g.key] ?? [];
          return (
            <section key={g.key} className="stack-sm" aria-label={g.title}>
              <div className="between">
                <b>{g.title}</b>
                {g.options.length > 1 && (
                  <span className="row" style={{ gap: 14 }}>
                    <button className="link small" onClick={() => setGroup(g.key, g.options.map((o) => o[0]))}>Select all</button>
                    <button className="link small" style={{ color: "var(--text-muted)" }} onClick={() => setGroup(g.key, [])}>Clear</button>
                  </span>
                )}
              </div>
              {g.note && <span className="small muted" style={{ marginTop: -2 }}>{g.note}</span>}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {g.options.map(([v, label]) => {
                  const on = cur.includes(v);
                  return (
                    <label key={v} className="row" style={box(on)}>
                      <input type="checkbox" checked={on} onChange={() => setGroup(g.key, on ? cur.filter((x) => x !== v) : [...cur, v])} style={{ width: 20, height: 20, accentColor: "var(--accent)", flex: "none" }} />
                      <span style={{ fontSize: 15, fontWeight: 600 }}>{label}</span>
                    </label>
                  );
                })}
              </div>
            </section>
          );
        })}

        <div style={{ position: "sticky", bottom: 0, background: "var(--surface)", padding: "12px 0 calc(16px + env(safe-area-inset-bottom))", display: "flex", gap: 10 }}>
          <button className="btn grow" onClick={onClose}>Cancel</button>
          <button className="btn primary grow" onClick={() => onApply(p)} disabled={n === 0}>{n === 0 ? `No ${noun[1]} match` : `Show ${n} ${n === 1 ? noun[0] : noun[1]}`}</button>
        </div>
      </div>
    </div>
  );
}
