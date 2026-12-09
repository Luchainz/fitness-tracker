"use client";

// Where I train (owner, Dec 9): Home, Gym and Outdoors, and what each one has. Tick what's there, or type it
// ("weight bench", "kettlebell", "ropes"); typed things that match the list tick it, so workouts can use them.
// Workouts fit themselves to the place you pick (Fits my place, Help me build it, swaps on a ready-made workout).
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { GEAR, GEAR_GROUPS, matchGear, placeSummary, placesFrom, withEquipment, type Place } from "@/lib/places";
import { update } from "@/lib/store";
import type { Data } from "@/lib/types";

export default function PlacesPage() {
  return (
    <Suspense>
      <Screen tabs={false}>{(d) => <Body d={d} />}</Screen>
    </Suspense>
  );
}

const ORDER: Record<string, string[]> = {
  home: ["Free weights", "Bands, ropes & small gear", "Cardio", "Machines", "Outdoors"],
  gym: ["Machines", "Free weights", "Cardio", "Bands, ropes & small gear", "Outdoors"],
  outdoors: ["Outdoors", "Bands, ropes & small gear", "Free weights", "Cardio", "Machines"],
};
const LINE: Record<string, string> = {
  home: "Some homes have a bench and weights, some have nothing at all. Tick what yours has.",
  gym: "Tick the machines and weights your gym has. Machines are by what they train, so leg day only uses leg machines.",
  outdoors: "Running, jogging, walking and sprints all count here. Add anything you bring along.",
};

function Body({ d }: { d: Data }) {
  const params = useSearchParams();
  const places = placesFrom(d);
  const [id, setId] = useState(params.get("edit") ?? "home");
  const [text, setText] = useState("");
  const [msg, setMsg] = useState("");
  const place = places.find((p) => p.id === id) ?? places[0];
  const items = new Set(place.items ?? []);

  const save = (fn: (p: Place) => Place) =>
    update((dd) => { dd.places = placesFrom(dd).map((p) => (p.id === place.id ? withEquipment(fn(p)) : p)); });
  const toggle = (gid: string) => save((p) => ({ ...p, items: (p.items ?? []).includes(gid) ? (p.items ?? []).filter((x) => x !== gid) : [...(p.items ?? []), gid] }));
  const setGroup = (group: string, on: boolean) => {
    const ids = GEAR.filter((g) => g.group === group).map((g) => g.id);
    save((p) => ({ ...p, items: on ? [...new Set([...(p.items ?? []), ...ids])] : (p.items ?? []).filter((x) => !ids.includes(x)) }));
  };
  const add = () => {
    const t = text.trim();
    if (!t) return;
    const g = matchGear(t);
    if (g) { if (!items.has(g.id)) toggle(g.id); setMsg(`“${t}” → ${g.name} ✓ Workouts can use it now.`); }
    else { save((p) => ({ ...p, custom: [...new Set([...(p.custom ?? []), t])] })); setMsg(`Added “${t}” to your list.`); }
    setText("");
  };
  const box = (on: boolean) => ({ minHeight: 48, padding: "0 12px", borderRadius: 12, border: `1px solid ${on ? "var(--accent)" : "var(--border)"}`, background: on ? "var(--accent-soft-bg)" : "var(--tabbar)", cursor: "pointer", gap: 10 });

  return (
    <>
      <div className="head">
        <BackButton />
        <div className="grow">
          <h1 className="title">Where I train</h1>
          <span className="small muted">Workouts fit themselves to what&apos;s there.</span>
        </div>
      </div>

      <div className="seg full" role="tablist" aria-label="Place">
        {places.map((p) => <button key={p.id} role="tab" aria-selected={p.id === place.id} className={p.id === place.id ? "on" : ""} onClick={() => { setId(p.id); setMsg(""); }}>{p.name}</button>)}
      </div>
      <span className="small muted">{LINE[place.id]}</span>

      <section className="card" style={{ gap: 8 }}>
        <b>Add something {place.id === "outdoors" ? "you bring" : "it has"}</b>
        <form className="row" onSubmit={(e) => { e.preventDefault(); add(); }}>
          <input className="input grow" placeholder={place.id === "gym" ? "e.g. leg press, cable machine" : place.id === "outdoors" ? "e.g. kettlebell, jump rope" : "e.g. weight bench, ropes"} value={text} onChange={(e) => setText(e.target.value)} aria-label="Add equipment" />
          <button className="btn" type="submit" disabled={!text.trim()}>Add</button>
        </form>
        {msg && <span className="small accent" role="status">{msg}</span>}
        <span className="small muted">Has now: {placeSummary(place)}</span>
        {(place.custom ?? []).length > 0 && (
          <div className="chips">
            {(place.custom ?? []).map((c) => (
              <button key={c} className="chip" aria-label={`Remove ${c}`} onClick={() => save((p) => ({ ...p, custom: (p.custom ?? []).filter((x) => x !== c) }))}>{c} ✕</button>
            ))}
          </div>
        )}
      </section>

      {(ORDER[place.id] ?? GEAR_GROUPS).map((group) => {
        const list = GEAR.filter((g) => g.group === group);
        return (
          <section key={group} className="stack-sm" aria-label={group}>
            <div className="between">
              <b>{group}</b>
              <span className="row" style={{ gap: 14 }}>
                <button className="link small" onClick={() => setGroup(group, true)}>Select all</button>
                <button className="link small" style={{ color: "var(--text-muted)" }} onClick={() => setGroup(group, false)}>Clear</button>
              </span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {list.map((g) => (
                <label key={g.id} className="row" style={box(items.has(g.id))}>
                  <input type="checkbox" checked={items.has(g.id)} onChange={() => toggle(g.id)} style={{ width: 20, height: 20, accentColor: "var(--accent)", flex: "none" }} />
                  <span style={{ fontSize: 14.5, fontWeight: 600 }}>{g.name}</span>
                </label>
              ))}
            </div>
          </section>
        );
      })}
      <span className="small faint">Bodyweight moves always count. Saved on this phone as you tick.</span>
    </>
  );
}
