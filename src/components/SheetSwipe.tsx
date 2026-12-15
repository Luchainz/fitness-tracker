"use client";

// Every sheet closes the same way (owner, Dec 15): the ✕ top right, or swipe it down. One listener for all of them:
// dragging a sheet down from its top (when it isn't scrolled) follows the finger; far enough and it closes the way a
// tap on the dimmed backdrop does.
import { useEffect } from "react";

export function SheetSwipe() {
  useEffect(() => {
    let sheet: HTMLElement | null = null, back: HTMLElement | null = null, y0 = 0, dy = 0;
    const start = (e: TouchEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [role=slider], .no-swipe")) return;
      const s = t.closest<HTMLElement>(".sheet");
      const b = s?.parentElement;
      if (!s || !b?.classList.contains("sheet-back") || s.scrollTop > 0) return;
      sheet = s; back = b; y0 = e.touches[0].clientY; dy = 0;
    };
    const move = (e: TouchEvent) => {
      if (!sheet) return;
      dy = e.touches[0].clientY - y0;
      if (dy < 0 || sheet.scrollTop > 0) { sheet.style.transform = ""; return; }
      sheet.style.transition = "none";
      sheet.style.transform = `translateY(${dy}px)`;
    };
    const end = () => {
      if (!sheet) return;
      const s = sheet, b = back;
      s.style.transition = "transform .18s ease";
      if (dy > 90 && b) { s.style.transform = "translateY(100%)"; setTimeout(() => { b.click(); setTimeout(() => { if (s.isConnected) s.style.transform = ""; }, 250); }, 120); }
      else s.style.transform = "";
      sheet = null; back = null; dy = 0;
    };
    document.addEventListener("touchstart", start, { passive: true });
    document.addEventListener("touchmove", move, { passive: true });
    document.addEventListener("touchend", end);
    document.addEventListener("touchcancel", end);
    return () => {
      document.removeEventListener("touchstart", start); document.removeEventListener("touchmove", move);
      document.removeEventListener("touchend", end); document.removeEventListener("touchcancel", end);
    };
  }, []);
  return null;
}
