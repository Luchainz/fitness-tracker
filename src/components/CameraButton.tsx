"use client";

// 📷 as a small icon (owner, Dec 12): never in the way. Photos and videos taken here belong to this workout and also
// show in You › Photos, labelled with the workout, date and time. They stay on this phone.
import { useRef, useState } from "react";
import { addMedia, type MediaOwner } from "@/lib/media";

export function CameraButton({ owner, className = "icon-btn sm", label = "Add a photo or video" }: { owner: MediaOwner; className?: string; label?: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const pick = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true); setMsg("");
    try { const r = await addMedia(files, owner); setMsg(r.tooBig ? "Too big (over 250 MB)" : `Saved ✓`); }
    catch { setMsg("Couldn't save"); }
    setBusy(false);
    if (input.current) input.current.value = "";
    setTimeout(() => setMsg(""), 2500);
  };
  return (
    <span className="cam-wrap">
      <button className={className} aria-label={label} disabled={busy} onClick={() => input.current?.click()}>
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></svg>
      </button>
      <input ref={input} type="file" accept="image/*,video/*" multiple hidden onChange={(e) => void pick(e.target.files)} />
      {msg && <span className="cam-msg small" role="status">{msg}</span>}
    </span>
  );
}
