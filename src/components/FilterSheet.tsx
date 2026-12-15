"use client";

// One way to filter everywhere (owner, Dec 9): a big "☰ Filter" button instead of rows of small chips you have to
// scroll sideways. It opens a sheet of large checkboxes in groups (each with Select all / Clear), an optional Sort,
// Clear all, and a live "Show N" button. Ticks in a group mean any of them; different groups must all match.
// The choice is remembered per page (Data.filters), so it's there next time.
import { XIcon } from "./Icons";
import { useState, type ReactNode } from "react";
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
export function FilterBar({ pick, groups, sorts, noun, count, onChange, tabs }: {
  pick: Pick; groups: Group[]; sorts?: string[]; noun: [string, string]; count: (p: Pick) => number;
  onChange: (p: Pick) => void;
  /** Workouts | Exercises tabs (owner, Dec 11): side by side, filter shrinks to a small icon button beside them. */
  tabs?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const n = pickCount(pick);
  const chips = groups.flatMap((g) => (pick.sel[g.key] ?? []).map((v) => ({ g: g.key, v, label: g.options.find((o) => o[0] === v)?.[1] ?? v })));
  const sorted = sorts && pick.sort && pick.sort !== sorts[0];
  return (
    <>
      {/* Filter bar (owner, Dec 10): one clear control with the count beside it, bigger text. */}
      <div className="filter-bar">
        {tabs}
        <button className={`filter-btn ${n ? "on" : ""} ${tabs ? "icon-only" : ""}`} onClick={() => setOpen(true)} aria-haspopup="dialog" aria-label={tabs ? `Filter${sorts ? " and sort" : ""}${n ? `, ${n} on` : ""}` : undefined}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
            <path d="M4 7h10M18 7h2M4 17h4M12 17h8" /><circle cx="16" cy="7" r="2.2" /><circle cx="10" cy="17" r="2.2" />
          </svg>
          {!tabs && <span>Filter{sorts ? " & sort" : ""}</span>}
          {n > 0 && <b className="filter-n">{n}</b>}
        </button>
        {/* No count beside it (owner, Dec 12: no numbers while browsing). */}
        {!tabs && sorted && <span className="filter-count muted">{pick.sort}</span>}
        {!tabs && (n > 0 || sorted) && <button className="link" onClick={() => onChange({ sel: {}, sort: sorts?.[0] ?? "" })}>Clear</button>}
      </div>
      {(chips.length > 0 || (tabs && sorted)) && (
        <div className="chips">
          {tabs && sorted && <span className="small muted" style={{ alignSelf: "center" }}>Sorted: {pick.sort}</span>}
          {chips.map((c) => (
            <button key={c.g + c.v} className="chip on" aria-label={`Remove ${c.label}`}
              onClick={() => onChange({ ...pick, sel: { ...pick.sel, [c.g]: (pick.sel[c.g] ?? []).filter((x) => x !== c.v) } })}>{c.label} ✕</button>
          ))}
          {tabs && (n > 0 || sorted) && <button className="link small" onClick={() => onChange({ sel: {}, sort: sorts?.[0] ?? "" })}>Clear</button>}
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
        <div className="between sheet-top">
          <h2 className="title" style={{ fontSize: 22, margin: 0 }}>Filter{sorts ? " & sort" : ""}</h2>
          <span className="row" style={{ gap: 12 }}><button className="link" onClick={() => setP({ sel: {}, sort: sorts?.[0] ?? "" })}>Clear all</button><button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button></span>
        </div>

        {sorts && (
          <section className="stack-sm" aria-label="Sort">
            <b>Sort</b>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {sorts.map((s) => (
                <label key={s} className="row" style={box(p.sort === s)}>
                  <input type="radio" name="sort" checked={p.sort === s} onChange={() => setP((x) => ({ ...x, sort: s }))} style={{ width: 20, height: 20, accentColor: "var(--accent)", flex: "none" }} />
                  <span style={{ fontSize: 16.5, fontWeight: 600 }}>{s}</span>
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
                      <span style={{ fontSize: 16.5, fontWeight: 600 }}>{label}</span>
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

/** A choice as one full-width row ("Kind of day · Leg day ▾") that opens the same sheet of big boxes as Filter
 * (owner, Dec 9): pick one (closes on tap) or several (Select all / Clear / Done), optionally "Type your own". */
export function PickField({ label, value, options, onChange, multi = false, placeholder = "Pick one", own, emptyLabel }: {
  label: string; value: string[]; options: [value: string, label: string][]; onChange: (v: string[]) => void;
  multi?: boolean; placeholder?: string; own?: string; emptyLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const name = (v: string) => options.find((o) => o[0] === v)?.[1] ?? v;
  const shown = value.length ? (value.length > 3 ? `${value.slice(0, 3).map(name).join(", ")} +${value.length - 3}` : value.map(name).join(", ")) : null;
  return (
    <>
      <button className="between" onClick={() => setOpen(true)} aria-haspopup="dialog"
        style={{ width: "100%", minHeight: 54, padding: "8px 16px", borderRadius: 14, border: `1px solid ${value.length ? "var(--accent)" : "var(--border)"}`, background: "var(--tabbar)", color: "inherit", textAlign: "left", gap: 10 }}>
        <span className="grow" style={{ minWidth: 0 }}>
          <span className="label" style={{ display: "block" }}>{label}</span>
          <span style={{ fontSize: 17, fontWeight: 600, color: shown ? "var(--text)" : "var(--text-muted)" }}>{shown ?? emptyLabel ?? placeholder}</span>
        </span>
        <span aria-hidden style={{ fontSize: 19, color: "var(--accent)" }}>▾</span>
      </button>
      {open && <PickSheet title={label} value={value} options={options} multi={multi} own={own} onClose={() => setOpen(false)} onDone={(v) => { onChange(v); setOpen(false); }} />}
    </>
  );
}

function PickSheet({ title, value, options, multi, own, onClose, onDone }: {
  title: string; value: string[]; options: [string, string][]; multi: boolean; own?: string; onClose: () => void; onDone: (v: string[]) => void;
}) {
  const [cur, setCur] = useState<string[]>(value);
  const [text, setText] = useState("");
  const extra = cur.filter((v) => !options.some((o) => o[0] === v));
  const all: [string, string][] = [...options, ...extra.map((v) => [v, v] as [string, string])];
  const box = (on: boolean) => ({ minHeight: 52, padding: "0 12px", borderRadius: 12, border: `1px solid ${on ? "var(--accent)" : "var(--border)"}`, background: on ? "var(--accent-soft-bg)" : "var(--tabbar)", cursor: "pointer", gap: 10 });
  const pick = (v: string) => (multi ? setCur((c) => (c.includes(v) ? c.filter((x) => x !== v) : [...c, v])) : onDone(cur[0] === v ? [] : [v]));
  const addOwn = () => { const t = text.trim(); if (!t) return; if (multi) { setCur((c) => [...new Set([...c, t])]); setText(""); } else onDone([t]); };
  return (
    <div className="sheet-back" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()} style={{ paddingBottom: multi ? 0 : undefined }}>
        <div className="between">
          <h2 className="title" style={{ fontSize: 22, margin: 0 }}>{title}</h2>
          {multi && (
            <span className="row" style={{ gap: 14 }}>
              <button className="link small" onClick={() => setCur(options.map((o) => o[0]))}>Select all</button>
              <button className="link small" style={{ color: "var(--text-muted)" }} onClick={() => setCur([])}>Clear</button>
              <button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button>
            </span>
          )}
          {!multi && <button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button>}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
          {all.map(([v, l]) => {
            const on = cur.includes(v);
            return (
              <label key={v} className="row" style={box(on)}>
                <input type={multi ? "checkbox" : "radio"} name={title} checked={on} onChange={() => pick(v)} onClick={() => { if (!multi && on) pick(v); }} style={{ width: 20, height: 20, accentColor: "var(--accent)", flex: "none" }} />
                <span style={{ fontSize: 16.5, fontWeight: 600 }}>{l}</span>
              </label>
            );
          })}
        </div>
        {own && (
          <form className="row" onSubmit={(e) => { e.preventDefault(); addOwn(); }}>
            <input className="input grow" placeholder={own} value={text} onChange={(e) => setText(e.target.value)} aria-label={`Type your own ${title.toLowerCase()}`} />
            <button className="btn" type="submit" disabled={!text.trim()}>{multi ? "Add" : "Use"}</button>
          </form>
        )}
        {multi && (
          <div style={{ position: "sticky", bottom: 0, background: "var(--surface)", padding: "12px 0 calc(16px + env(safe-area-inset-bottom))", display: "flex", gap: 10 }}>
            <button className="btn grow" onClick={onClose}>Cancel</button>
            <button className="btn primary grow" onClick={() => onDone(cur)}>Done{cur.length ? ` · ${cur.length}` : ""}</button>
          </div>
        )}
      </div>
    </div>
  );
}
