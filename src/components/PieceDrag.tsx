"use client";

// Puzzle pieces you can drag (Builder 3.9, owner Dec 9): drag a new piece from the tray into the workout, drag a
// section by its grip to reorder it, or drag it out onto "Drop here to remove". Pointer events, so it works with a
// finger as well as a mouse. A tap (no movement) is left to the element's own onClick.
import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";

export type DragItem = { kind: "new"; part: string; label: string } | { kind: "move"; uid: string; label: string };
export type DropResult = { item: DragItem; index: number } | { item: DragItem; remove: true };

type Live = { item: DragItem; x: number; y: number; index: number; overTrash: boolean };

/** Where a drop at height y lands among the sections (by their middles). */
function indexAt(y: number, listSel: string, ignoreUid?: string) {
  const els = [...document.querySelectorAll<HTMLElement>(listSel)].filter((el) => el.dataset.uid !== ignoreUid);
  let i = 0;
  for (const el of els) {
    const r = el.getBoundingClientRect();
    if (y > r.top + r.height / 2) i++;
  }
  return i;
}

export function usePieceDrag(onDrop: (r: DropResult) => void, listSel = "[data-piece]") {
  const [live, setLive] = useState<Live | null>(null);
  const pending = useRef<{ item: DragItem; x: number; y: number; axis: "any" | "y" } | null>(null);
  const trash = useRef<HTMLDivElement | null>(null);
  const liveRef = useRef<Live | null>(null);
  liveRef.current = live;

  const begin = useCallback((e: RPointerEvent, item: DragItem, axis: "any" | "y" = "any") => {
    if (e.button !== 0) return;
    pending.current = { item, x: e.clientX, y: e.clientY, axis };
  }, []);

  useEffect(() => {
    const move = (e: PointerEvent) => {
      const p = pending.current;
      if (!p && !liveRef.current) return;
      if (p && !liveRef.current) {
        const dx = e.clientX - p.x, dy = e.clientY - p.y;
        // Tray chips scroll sideways; only a mostly-vertical pull starts a drag there.
        if (Math.hypot(dx, dy) < 8 || (p.axis === "y" && Math.abs(dy) < Math.abs(dx))) {
          if (p.axis === "y" && Math.abs(dx) > 12) pending.current = null;
          return;
        }
      }
      const item = (liveRef.current?.item ?? p!.item);
      e.preventDefault();
      const tr = trash.current?.getBoundingClientRect();
      const overTrash = !!tr && item.kind === "move" && e.clientY >= tr.top && e.clientY <= tr.bottom;
      const index = indexAt(e.clientY, listSel, item.kind === "move" ? item.uid : undefined);
      setLive({ item, x: e.clientX, y: e.clientY, index, overTrash });
    };
    const up = () => {
      const l = liveRef.current;
      pending.current = null;
      if (!l) return;
      setLive(null);
      onDrop(l.overTrash ? { item: l.item, remove: true } : { item: l.item, index: l.index });
    };
    window.addEventListener("pointermove", move, { passive: false });
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [onDrop, listSel]);

  // Holding a piece near the top or bottom keeps the page scrolling (faster the closer you get), like the home screen.
  const dragOn = !!live;
  useEffect(() => {
    if (!dragOn) return;
    const tick = setInterval(() => {
      const l = liveRef.current;
      if (!l) return;
      const top = 120, bottom = window.innerHeight - 190;
      const v = l.y < top ? -Math.ceil((top - l.y) / 6) : l.y > bottom && !l.overTrash ? Math.ceil((l.y - bottom) / 8) : 0;
      if (!v) return;
      window.scrollBy(0, v);
      const index = indexAt(l.y, listSel, l.item.kind === "move" ? l.item.uid : undefined);
      if (index !== l.index) setLive({ ...l, index });
    }, 16);
    return () => clearInterval(tick);
  }, [dragOn, listSel]);

  // While dragging, stop the page from also scrolling under the finger.
  useEffect(() => {
    if (!live) return;
    const stop = (e: TouchEvent) => e.preventDefault();
    document.addEventListener("touchmove", stop, { passive: false });
    document.body.classList.add("dragging");
    return () => { document.removeEventListener("touchmove", stop); document.body.classList.remove("dragging"); };
  }, [live]);

  const overlay = live ? (
    <>
      <div className="drag-ghost" style={{ left: live.x, top: live.y }} aria-hidden>{live.item.label}</div>
      {live.item.kind === "move" && (
        <div ref={trash} className={`drag-trash ${live.overTrash ? "over" : ""}`} aria-hidden>
          {live.overTrash ? "Let go to remove it" : "Drop here to remove"}
        </div>
      )}
    </>
  ) : null;

  return { begin, dragging: live, overlay, dropIndex: live && !live.overTrash ? live.index : null };
}
