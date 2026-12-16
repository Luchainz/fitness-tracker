"use client";

// A row of photos, videos and files with an Add button, and a full-screen viewer (owner, Dec 9).
// Used on an exercise (the machine you used), on a workout (progress pics), in the Journal and on Progress.
import { Em } from "@/components/LineIcons";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { shortDate } from "@/lib/dates";
import { addMedia, mediaWhere, removeMedia, sizeText, useBlobUrl, type MediaOwner } from "@/lib/media";
import type { Data, MediaMeta, Workout } from "@/lib/types";
import { XIcon } from "./Icons";

export function Thumb({ m, size = 64, onOpen }: { m: MediaMeta; size?: number; onOpen: () => void }) {
  const { url, missing } = useBlobUrl(m.id);
  return (
    <button className="m-thumb" style={{ width: size, height: size }} onClick={onOpen} aria-label={`Open ${m.kind}: ${m.name}`}>
      {missing ? <span className="m-ic">?</span>
        : m.kind === "photo" && url ? <img src={url} alt="" />
          : m.kind === "video" && url ? <><video src={`${url}#t=0.1`} muted playsInline preload="metadata" /><span className="m-play" aria-hidden>▶</span></>
            : m.kind === "file" ? <span className="m-ic"><Em e="📄" /><small>{m.name.split(".").pop()?.slice(0, 4).toUpperCase()}</small></span> : null}
    </button>
  );
}

export function Viewer({ m, onClose }: { m: MediaMeta; onClose: () => void }) {
  const { url, missing } = useBlobUrl(m.id);
  const [confirm, setConfirm] = useState(false);
  return (
    <div className="m-viewer" role="dialog" aria-modal="true" aria-label={m.name} onClick={onClose}>
      <div className="m-top" onClick={(e) => e.stopPropagation()}>
        <span className="small"><b>{m.exerciseName ?? (m.where === "journal" ? "Journal" : "Workout")}</b> · {shortDate(m.date)}</span>
        <button className="icon-btn sm" aria-label="Close" onClick={onClose}><XIcon size={18} /></button>
      </div>
      <div className="m-body" onClick={(e) => e.stopPropagation()}>
        {missing ? <span className="muted">This file isn&apos;t on this device. Photos and videos are saved on the phone you added them on.</span>
          : !url ? <span className="muted">Loading…</span>
            : m.kind === "photo" ? <img src={url} alt={m.name} />
              : m.kind === "video" ? <video src={url} controls playsInline autoPlay />
                : <a className="btn primary" href={url} download={m.name}>Open {m.name} ({sizeText(m.size)})</a>}
      </div>
      <div className="m-bottom" onClick={(e) => e.stopPropagation()}>
        {url && m.kind !== "file" && <a className="btn small" href={url} download={m.name}>Save to phone</a>}
        {confirm ? (
          <>
            <span className="small grow">Delete this {m.kind}? You can&apos;t undo this.</span>
            <button className="btn small" onClick={() => setConfirm(false)}>Keep</button>
            <button className="btn small danger" onClick={() => { void removeMedia(m.id); onClose(); }}>Delete</button>
          </>
        ) : <button className="btn small ghost" style={{ marginLeft: "auto", color: "var(--danger-text)" }} onClick={() => setConfirm(true)}>Delete…</button>}
      </div>
    </div>
  );
}

/**
 * Thumbnails plus an Add button. `items` are this place's files; `before` are older ones shown for reference
 * (e.g. your photo of the same machine from another workout). `accept` limits the picker.
 */
export function MediaStrip({ items, before = [], owner, accept = "image/*,video/*", addLabel = "Photo or video", canAdd = true, size = 64, small = false, tools, shoot = 0 }: {
  items: MediaMeta[]; before?: MediaMeta[]; owner: MediaOwner; accept?: string; addLabel?: string; canAdd?: boolean; size?: number; small?: boolean;
  /** Cards to sit beside the Photo card in one even row (an exercise's Swap and Timer). */
  tools?: ReactNode[];
  /** Bump to open the camera / photo picker from outside (the exercise's ⋯ "Photo"). */
  shoot?: number;
}) {
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (shoot) input.current?.click(); }, [shoot]);
  const [open, setOpen] = useState<MediaMeta | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const pick = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true); setMsg("");
    try {
      const r = await addMedia(files, owner);
      if (r.tooBig) setMsg(`${r.tooBig} file${r.tooBig === 1 ? " was" : "s were"} too big (over 250 MB). Try a shorter video.`);
    } catch {
      setMsg("Couldn't save that here. Your phone may be low on space.");
    }
    setBusy(false);
    if (input.current) input.current.value = "";
  };
  if (tools) {
    // Tool-row mode: Photo is a card next to Swap and Timer; saved photos show as thumbnails underneath.
    // Photo joins the exercise's ⋯ cards (before Remove) only while that menu is open.
    const photo = <button key="photo" className="ex-tool" onClick={() => input.current?.click()} disabled={busy} aria-label="Add a photo of this exercise"><span aria-hidden><Em e="📷" size={16} /></span>{busy ? "Saving…" : "Photo"}</button>;
    const cards = tools.length && canAdd ? [...tools.slice(0, -1), photo, ...tools.slice(-1)] : tools;
    if (!cards.length && !items.length && !before.length) return canAdd ? <input ref={input} type="file" accept={accept} multiple hidden onChange={(e) => void pick(e.target.files)} /> : null;
    return (
      <div className="stack-sm" style={{ gap: 8 }}>
        {cards.length > 0 && <div className="ex-tools two">{cards}</div>}
        <input ref={input} type="file" accept={accept} multiple hidden onChange={(e) => void pick(e.target.files)} />
        {items.length > 0 && <div className="m-row">{items.map((m) => <Thumb key={m.id} m={m} size={size} onOpen={() => setOpen(m)} />)}</div>}
        {before.length > 0 && (
          <div className="stack-sm" style={{ gap: 4 }}>
            <span className="small muted">Your photos of this from before</span>
            <div className="m-row">{before.slice(-6).map((m) => <Thumb key={m.id} m={m} size={48} onOpen={() => setOpen(m)} />)}</div>
          </div>
        )}
        {msg && <span className="small" style={{ color: "var(--warn)" }}>{msg}</span>}
        {open && <Viewer m={open} onClose={() => setOpen(null)} />}
      </div>
    );
  }
  if (!canAdd && !items.length && !before.length) return null;
  return (
    <div className="stack-sm" style={{ gap: 6 }}>
      {(items.length > 0 || canAdd) && (
        <div className="m-row">
          {items.map((m) => <Thumb key={m.id} m={m} size={size} onOpen={() => setOpen(m)} />)}
          {canAdd && (
            <button className={`m-add ${items.length ? "" : small ? "wide small" : "wide"}`} style={items.length ? { width: size, height: size } : undefined} onClick={() => input.current?.click()} disabled={busy}>
              {busy ? "Saving…" : items.length ? "+" : addLabel}
            </button>
          )}
          <input ref={input} type="file" accept={accept} multiple hidden onChange={(e) => void pick(e.target.files)} />
        </div>
      )}
      {before.length > 0 && (
        <div className="stack-sm" style={{ gap: 4 }}>
          <span className="small muted">Your photos of this from before</span>
          <div className="m-row">{before.slice(-6).map((m) => <Thumb key={m.id} m={m} size={48} onOpen={() => setOpen(m)} />)}</div>
        </div>
      )}
      {msg && <span className="small" style={{ color: "var(--warn)" }}>{msg}</span>}
      {open && <Viewer m={open} onClose={() => setOpen(null)} />}
    </div>
  );
}

/** Photos for one exercise in a workout (e.g. the machine you used at a new gym), plus your older photos of it. */
export function ExerciseMedia({ d, w, name, canAdd = true, tools, shoot }: { d: Data; w: Pick<Workout, "id" | "date">; name: string; canAdd?: boolean; tools?: ReactNode[]; shoot?: number }) {
  const items = mediaWhere(d, (m) => m.where === "exercise" && m.workoutId === w.id && m.exerciseName === name);
  const before = mediaWhere(d, (m) => m.where === "exercise" && m.exerciseName === name && m.workoutId !== w.id);
  return <MediaStrip items={items} before={before} owner={{ where: "exercise", workoutId: w.id, exerciseName: name, date: w.date }} addLabel="Photo" size={56} canAdd={canAdd} small tools={tools} shoot={shoot} />;
}
