"use client";

import Link from "next/link";
import { useState } from "react";
import { useAccount } from "@/lib/account";
import { clock } from "@/lib/dates";
import { buddies, partnerSets, type Buddy } from "@/lib/together";
import type { Partner, SetEntry, WorkoutExercise } from "@/lib/types";
import { Avatar } from "../NeedAccount";
import { CheckIcon } from "../Icons";

/** Under a block: "+ A friend joined this block", or who joined with a way to take them off. */
export function JoinBlock({ partner, suggest, onAdd, onRemove, locked }: {
  partner?: Partner;
  suggest?: Buddy;
  onAdd: (b: Buddy) => void;
  onRemove: () => void;
  locked?: boolean; // a copy a friend sent you: who did it with you is fixed
}) {
  const a = useAccount();
  const [list, setList] = useState<Buddy[] | null>(null);
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);

  if (partner)
    return (
      <div className="row" style={{ gap: 8 }}>
        <span className="row" style={{ gap: 0 }}>
          <span className="avatar" style={{ width: 26, height: 26, fontSize: 13.5 }} aria-hidden>Y</span>
          <span style={{ marginLeft: -8, boxShadow: "0 0 0 2px var(--bg)", borderRadius: "50%", display: "inline-flex" }}><Avatar name={partner.name} color={partner.color || "var(--friend)"} size={26} /></span>
        </span>
        <span className="small grow" style={{ color: "var(--friend-text)" }}>{locked ? `Logged by ${partner.name}, with you` : `${partner.name} is doing this block with you`}</span>
        {!locked && (confirm ? (
          <>
            <button className="btn tiny" onClick={() => setConfirm(false)}>Keep</button>
            <button className="btn tiny danger" onClick={onRemove}>Take off</button>
          </>
        ) : <button className="link" style={{ color: "var(--text-muted)" }} onClick={() => setConfirm(true)}>Remove…</button>)}
      </div>
    );

  if (locked || !a.backend) return null;
  if (!open)
    return (
      <button className="link" style={{ alignSelf: "flex-start", color: "var(--friend-text)" }} onClick={() => {
        setOpen(true);
        if (a.user) void buddies().then(setList).catch(() => setList([]));
      }}>+ A friend joined this block</button>
    );
  return (
    <div className="panel" style={{ border: "1px solid var(--friend-border)", background: "var(--friend-bg)" }}>
      <span className="small">Who trained with you? Their weight and reps are saved next to yours, and go to their calendar when you finish.</span>
      {!a.user ? (
        <Link className="btn small" href="/account">Sign in to train with friends</Link>
      ) : list === null ? <span className="small faint">Loading friends…</span> : list.length === 0 ? (
        <span className="small muted">No friends yet. <Link className="link" href="/friends">Add a friend ›</Link></span>
      ) : (
        <div className="chips">
          {[...(suggest ? [suggest] : []), ...list.filter((f) => f.id !== suggest?.id)].map((f) => (
            <button key={f.id} className="chip" onClick={() => { onAdd(f); setOpen(false); }}><Avatar name={f.name} color={f.color} size={22} />{f.name}</button>
          ))}
        </div>
      )}
      <button className="btn tiny ghost" style={{ alignSelf: "flex-start" }} onClick={() => setOpen(false)}>Cancel</button>
    </div>
  );
}

/** The friend's sets for one exercise, side by side with yours (friend-blue). */
export function PartnerSets({ p, e, editable, onChange }: { p: Partner; e: WorkoutExercise; editable: boolean; onChange: (sets: SetEntry[]) => void }) {
  const sets = partnerSets(p, e.uid, e.sets);
  const timed = e.kind === "timed";
  const set = (i: number, patch: Partial<SetEntry>) => onChange(sets.map((s, k) => (k === i ? { ...s, ...patch } : s)));
  return (
    <div className="stack-sm" style={{ gap: 4, borderTop: "1px dashed var(--friend-border)", paddingTop: 8 }}>
      <span className="label" style={{ color: "var(--friend-text)" }}>{p.name.toUpperCase()}</span>
      {sets.map((s, i) => (
        <div key={i} className="set-row" style={{ minHeight: 40 }}>
          <span className="small muted" style={{ width: 44 }}>Set {i + 1}</span>
          {editable ? (
            <>
              <input className="input sm" style={{ width: 64, borderColor: "var(--friend-border)" }} inputMode="numeric" aria-label={`${p.name} set ${i + 1} ${timed ? "seconds" : "reps"}`}
                value={s.target || ""} onChange={(ev) => set(i, { target: Math.max(0, Math.min(999, Number(ev.target.value.replace(/\D/g, "")) || 0)) })} />
              <span className="small faint">{timed ? "s" : "reps"}</span>
              <input className="input sm grow" style={{ borderColor: "var(--friend-border)" }} placeholder="body" aria-label={`${p.name} set ${i + 1} weight`}
                value={s.weight} onChange={(ev) => set(i, { weight: ev.target.value.slice(0, 20) })} />
              {/^\d+(\.\d+)?$/.test(s.weight.trim()) && <span className="small faint">lb</span>}
            </>
          ) : (
            <span className={`grow small ${s.done ? "" : "strike"}`}>{timed ? clock(s.target) : `${s.target} reps`} · {s.weight ? (/^\d/.test(s.weight) ? `${s.weight} lb` : s.weight) : "body"}</span>
          )}
          <button className={`check sm ${s.done ? "on" : ""}`} style={s.done ? { background: "var(--friend)", borderColor: "var(--friend)", color: "#0a0c0a" } : { borderColor: "var(--friend-border)" }}
            disabled={!editable} aria-pressed={s.done} aria-label={`${p.name} set ${i + 1} done`} onClick={() => set(i, { done: !s.done })}>
            {s.done && <CheckIcon size={14} />}
          </button>
        </div>
      ))}
    </div>
  );
}
