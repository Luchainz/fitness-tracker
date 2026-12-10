"use client";

import { useEffect } from "react";
import { useData } from "@/lib/store";
import { applyTheme } from "@/lib/theme";

/** Keeps the page's accent colour in step with the saved theme (and with other devices, through sync). */
export function ThemeApplier() {
  const d = useData();
  const t = d?.theme;
  const mode = d?.mode ?? "light";
  const key = `${t ? `${t.h}/${t.s}/${t.l}` : ""}/${mode}`;
  useEffect(() => {
    if (d) applyTheme(t, document.documentElement, mode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, !!d]);
  return null;
}
