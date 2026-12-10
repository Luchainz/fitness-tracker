"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { BackButton, Screen } from "@/components/Chrome";
import { NeedAccount } from "@/components/NeedAccount";
import { addDays, duration, shortDate, todayKey } from "@/lib/dates";
import { blankEntry } from "@/lib/journal";
import { LETTER_COLORS, loadOne, setRecipient, type Inbox, type Choice } from "@/lib/social";
import { uid, update } from "@/lib/store";
import type { Block, Data, MealCategory, Workout } from "@/lib/types";
import { copyBlocks, estimateSeconds } from "@/lib/workouts";

// A workout someone sent you: accept a single one (3.13 receiver side), or pick or mix from options (3.14).
export default function SentPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <Screen>
      {(d) => <NeedAccount title="Sent to you" why="Sign in to see workouts friends sent you.">{() => <Load id={id} d={d} />}</NeedAccount>}
    </Screen>
  );
}

function Load({ id, d }: { id: string; d: Data }) {
  const [x, setX] = useState<Inbox | null | undefined>(undefined);
  useEffect(() => {
    void loadOne(id).then(setX);
  }, [id]);
  if (x === undefined) return <div aria-busy="true" />;
  if (x === null)
    return (
      <>
        <div className="head"><BackButton /><h1 className="title grow">Sent to you</h1></div>
        <p className="muted">This workout isn&apos;t here any more. The sender may have taken it back.</p>
      </>
    );
  return <PickOrMix x={x} d={d} />;
}

type Item = { key: string; name: string; kind: string; blocks: Block[]; how: string; day: string; time: string };
type MixPiece = { key: string; opt: number; block: Block };
const TIMES = ["Morning", "Midday", "Evening", "Any time"];
const MEAL_CAT: Record<string, MealCategory> = { breakfast: "breakfast", brunch: "breakfast", lunch: "lunch", snack: "snack", dinner: "dinner", other: "snack" };

function PickOrMix({ x, d }: { x: Inbox; d: Data }) {
  const router = useRouter();
  const a = x.a;
  const many = a.options.length > 1;
  const [items, setItems] = useState<Item[]>([]);
  const [mix, setMix] = useState<MixPiece[]>([]);
  const [mixName, setMixName] = useState("");
  const [done, setDone] = useState("");
  const [busy, setBusy] = useState(false);
  const already = Object.values(d.workouts).some((w) => w.sent?.rid === x.id);
  const firstDay = a.day < todayKey() ? todayKey() : a.day;
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(firstDay, i - (firstDay > todayKey() ? 1 : 0))).filter((k) => k >= todayKey()), [firstDay]);

  const pickedWhole = (i: number) => items.some((it) => it.key === `o${i}`);
  const toggleWhole = (i: number) => {
    const o = a.options[i];
    setItems(pickedWhole(i) ? items.filter((it) => it.key !== `o${i}`) : [...items, { key: `o${i}`, name: o.name, kind: o.kind, blocks: o.blocks, how: `Whole workout ${"ABCD"[i]}`, day: firstDay, time: "Any time" }]);
  };
  const inMix = (i: number, b: Block) => mix.some((p) => p.opt === i && p.block.uid === b.uid);
  const toggleMix = (i: number, b: Block) => setMix(inMix(i, b) ? mix.filter((p) => !(p.opt === i && p.block.uid === b.uid)) : [...mix, { key: `${i}:${b.uid}`, opt: i, block: b }]);
  const move = (k: number, dir: -1 | 1) => {
    const m = [...mix];
    [m[k], m[k + dir]] = [m[k + dir], m[k]];
    setMix(m);
  };
  const dropExercise = (k: number, euid: string) =>
    setMix(mix.map((p, j) => (j === k ? { ...p, block: { ...p.block, exercises: p.block.exercises.filter((e) => e.uid !== euid) } } : p)).filter((p) => p.block.exercises.length > 0));
  const mixFrom = [...new Set(mix.map((p) => p.opt))].sort();
  const addMix = () => {
    setItems([...items, { key: `m${Date.now()}`, name: mixName.trim() || "My mix", kind: a.options[mix[0].opt].kind, blocks: mix.map((p) => p.block), how: `My mix from ${mixFrom.map((i) => "ABCD"[i]).join(" + ")}`, day: firstDay, time: "Any time" }]);
    setMix([]);
    setMixName("");
  };

  const put = async (list: Item[]) => {
    setBusy(true);
    const picks: Choice[] = list.map((it) => ({ name: it.name, day: it.day, time: it.time, from: it.how }));
    const { error } = await setRecipient(x.id, "accepted", picks);
    setBusy(false);
    if (error) return setDone("Couldn't reach your account. Try again.");
    update((dd) => {
      for (const it of list) {
        const w: Workout = {
          id: uid(), name: it.name, kind: it.kind, date: it.day, status: "planned", createdAt: Date.now(), elapsedMs: 0,
          blocks: copyBlocks(it.blocks).map((b) => ({ ...b, from: undefined })), extras: [],
          note: [it.time !== "Any time" ? it.time : "", a.note].filter(Boolean).join(" · "), sent: { rid: x.id, from: a.from_name },
        };
        dd.workouts[w.id] = w;
      }
      if (a.meals.length) {
        const e = dd.journal[a.day] ?? blankEntry(a.day);
        e.meals = e.meals.filter((m) => m.text.trim());
        for (const m of a.meals) e.meals.push({ uid: uid(), cat: MEAL_CAT[m.cat.toLowerCase()] ?? "snack", time: m.time, text: `${m.text} (from ${a.from_name})` });
        e.updatedAt = Date.now();
        dd.journal[a.day] = e;
      }
    });
    setDone(`On your calendar ✓ ${a.from_name} sees what you picked: ${picks.map((p) => `${shortDate(p.day).split(",")[0]} ${p.name}`).join(" · ")}.`);
  };

  const decline = async () => {
    await setRecipient(x.id, "declined");
    router.push("/");
  };

  const byDay = useMemo(() => {
    const m = new Map<string, Item[]>();
    for (const it of [...items].sort((p, q) => (p.day < q.day ? -1 : p.day > q.day ? 1 : TIMES.indexOf(p.time) - TIMES.indexOf(q.time)))) m.set(it.day, [...(m.get(it.day) ?? []), it]);
    return m;
  }, [items]);
  const mins = (blocks: Block[]) => duration(estimateSeconds(blocks));

  if (done || already)
    return (
      <>
        <div className="head"><BackButton href="/" /><h1 className="title grow">{a.options.length > 1 ? "Pick or mix" : a.options[0].name}</h1></div>
        <div className="card featured"><b>{done || `You already put this on your calendar. ${a.from_name} sees what you picked.`}</b></div>
        <Link className="btn primary block" href="/progress">Open my calendar</Link>
      </>
    );

  return (
    <>
      <div className="head">
        <BackButton />
        <span className="grow">
          <span className="label" style={{ color: "var(--friend-text)" }}>From {a.from_name}{many ? ` · ${a.options.length} options` : ""}</span>
          <h1 className="title">{many ? "Pick or mix your workout" : a.options[0].name}</h1>
          <span className="small muted">For {shortDate(a.day)}</span>
        </span>
      </div>
      {a.note && <div className="card friend"><span className="small">{a.note}</span></div>}
      {a.meals.length > 0 && (
        <div className="card">
          <span className="label">Meals for the day</span>
          {a.meals.map((m, i) => <span key={i} className="small"><b>{m.cat}</b>{m.time ? ` · ${m.time}` : ""}: {m.text}</span>)}
          <span className="small faint">These go in your journal for that day when you accept.</span>
        </div>
      )}
      {many && (
        <p className="small muted" style={{ margin: 0 }}>
          <b>Whole workout</b>: &ldquo;Do this one&rdquo; adds it to your days (add two or three if you want).
          {a.mixing && <> <b>Mix</b>: tap &ldquo;+ Take this piece&rdquo; on any block to drop it into My mix, then put the pieces in order.</>}
        </p>
      )}

      {a.options.map((o, i) => {
        const c = LETTER_COLORS[i];
        const on = pickedWhole(i);
        const n = o.blocks.reduce((t, b) => t + b.exercises.length, 0);
        return (
          <section key={i} className="stack-sm">
            <div className="row" style={{ gap: 10 }}>
              {many && <span aria-hidden style={{ width: 32, height: 32, borderRadius: 9, background: c, color: "#0a0c0a", fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center", flex: "none" }}>{"ABCD"[i]}</span>}
              <span className="grow"><b>{o.name}</b><span className="small muted" style={{ display: "block" }}>{o.blocks.length} piece{o.blocks.length === 1 ? "" : "s"} · {n} exercises · about {mins(o.blocks)}</span></span>
              {many && <button className="btn tiny" style={on ? { background: c, color: "#0a0c0a" } : { background: "transparent", border: `1.5px solid ${c}`, color: c }} aria-pressed={on} onClick={() => toggleWhole(i)}>{on ? "✓ Picked" : "Do this one"}</button>}
            </div>
            {o.blocks.map((b) => (
              <div key={b.uid} className="piece" style={{ ["--c" as string]: c }}>
                <span className="piece-top" />
                <span className="label">{b.part}</span>
                {b.exercises.map((e) => <span key={e.uid} className="small">{e.name} <span className="faint">· {e.sets.length} × {e.sets[0]?.target ?? ""}{e.kind === "timed" ? " s" : ""}</span></span>)}
                {many && a.mixing && (
                  <button className="btn tiny" style={inMix(i, b) ? { background: "var(--accent-soft-bg)", color: "var(--accent)" } : { background: "transparent", border: "2px dashed var(--surface-3)" }} onClick={() => toggleMix(i, b)}>
                    {inMix(i, b) ? "✓ In my mix" : "+ Take this piece"}
                  </button>
                )}
              </div>
            ))}
          </section>
        );
      })}

      {many && a.mixing && (
        <section className="card" style={{ border: "2px dashed var(--surface-3)", background: "transparent" }}>
          <span className="label">My mix</span>
          {mix.length === 0 ? <span className="small muted">Pieces from different workouts snap together here.</span> : (
            <>
              <span className="small muted">{mix.length} piece{mix.length === 1 ? "" : "s"} from {mixFrom.length} workout{mixFrom.length === 1 ? "" : "s"} · about {mins(mix.map((p) => p.block))}</span>
              <input className="input" placeholder="Push + legs mix" value={mixName} onChange={(e) => setMixName(e.target.value)} />
              {mix.map((p, k) => (
                <div key={p.key} className="piece" style={{ ["--c" as string]: LETTER_COLORS[p.opt] }}>
                  <span className="piece-top" />
                  <div className="between">
                    <span className="small faint">From {"ABCD"[p.opt]} · {a.options[p.opt].name}</span>
                    <span className="row" style={{ gap: 4 }}>
                      <button className="icon-btn sm plain" aria-label="Move up" disabled={k === 0} onClick={() => move(k, -1)}>↑</button>
                      <button className="icon-btn sm plain" aria-label="Move down" disabled={k === mix.length - 1} onClick={() => move(k, 1)}>↓</button>
                      <button className="icon-btn sm plain" aria-label="Remove piece" onClick={() => setMix(mix.filter((_, j) => j !== k))}>×</button>
                    </span>
                  </div>
                  {p.block.exercises.map((e) => (
                    <span key={e.uid} className="between small">{e.name}<button className="link" aria-label={`Remove ${e.name}`} onClick={() => dropExercise(k, e.uid)}>×</button></span>
                  ))}
                </div>
              ))}
              <button className="btn primary block" onClick={addMix}>Add my mix to my days</button>
            </>
          )}
        </section>
      )}

      {many && (
        <section className="stack-sm">
          <span className="label">My days</span>
          {items.length === 0 ? <span className="small muted">Pick a workout or make a mix.</span> : (
            <span className="small muted">{items.length} workout{items.length === 1 ? "" : "s"} over {byDay.size} day{byDay.size === 1 ? "" : "s"}</span>
          )}
          {[...byDay].map(([day, its]) => (
            <div key={day} className="stack-sm">
              <span className="label accent">{shortDate(day).toUpperCase()} · {its.length} workout{its.length === 1 ? "" : "s"} · {mins(its.flatMap((it) => it.blocks))}</span>
              {its.map((it) => (
                <div key={it.key} className="card">
                  <div className="between"><b>{it.name}</b><button className="link" aria-label={`Remove ${it.name}`} onClick={() => setItems(items.filter((y) => y.key !== it.key))}>×</button></div>
                  <span className="small muted">{it.how} · about {mins(it.blocks)}</span>
                  <div className="row" style={{ gap: 8 }}>
                    <select className="select input sm grow" aria-label="Day" value={it.day} onChange={(e) => setItems(items.map((y) => (y.key === it.key ? { ...y, day: e.target.value } : y)))}>
                      {days.map((k) => <option key={k} value={k}>{shortDate(k)}</option>)}
                    </select>
                    <select className="select input sm grow" aria-label="Time of day" value={it.time} onChange={(e) => setItems(items.map((y) => (y.key === it.key ? { ...y, time: e.target.value } : y)))}>
                      {TIMES.map((t) => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          ))}
        </section>
      )}

      {many ? (
        <button className="btn primary block" disabled={!items.length || busy} onClick={() => void put(items)}>{items.length ? "Put them on my calendar" : "Pick a workout or a mix first"}</button>
      ) : (
        <div className="row" style={{ gap: 8 }}>
          <button className="btn ghost grow" onClick={() => void decline()}>Not this time</button>
          <button className="btn primary grow" disabled={busy} onClick={() => void put([{ key: "o0", name: a.options[0].name, kind: a.options[0].kind, blocks: a.options[0].blocks, how: "Whole workout", day: firstDay, time: "Any time" }])}>Accept</button>
        </div>
      )}
      {many && <button className="link" style={{ alignSelf: "center", color: "var(--text-muted)" }} onClick={() => void decline()}>Not this time</button>}
    </>
  );
}
