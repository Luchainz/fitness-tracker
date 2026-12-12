"use client";

// Photos, videos and files (owner, Dec 9). Too big for the app's saved data, so each file goes into the browser's
// IndexedDB on this device, and only a small record (MediaMeta) goes into the data that syncs. Photos are shrunk to
// about 1600 px on the long side before saving, so a phone full of progress pics doesn't fill up.
import { useEffect, useState } from "react";
import { uid, update } from "./store";
import type { Data, MediaMeta } from "./types";

const DB = "giddit-media";
const STORE = "files";
export const MAX_BYTES = 250 * 1024 * 1024; // 250 MB per file (about 2–4 minutes of phone video)

let dbp: Promise<IDBDatabase> | null = null;
function db(): Promise<IDBDatabase> {
  dbp ??= new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => { dbp = null; rej(r.error); };
  });
  return dbp;
}
async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const d = await db();
  return new Promise((res, rej) => {
    const r = fn(d.transaction(STORE, mode).objectStore(STORE));
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
export const getBlob = (id: string) => tx<Blob | undefined>("readonly", (s) => s.get(id) as IDBRequest<Blob | undefined>);
const putBlob = (id: string, b: Blob) => tx("readwrite", (s) => s.put(b, id));
const delBlob = (id: string) => tx("readwrite", (s) => s.delete(id));

/** Shrink a photo to 1600 px on the long side as a JPEG. Anything it can't read (e.g. some HEIC) is kept as is. */
async function shrink(file: File): Promise<Blob> {
  if (!file.type.startsWith("image/") || file.type === "image/gif") return file;
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement("canvas");
    c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
    const out = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", 0.82));
    return out && out.size < file.size ? out : file;
  } catch {
    return file;
  }
}

export type MediaOwner = Pick<MediaMeta, "where" | "workoutId" | "exerciseName" | "date" | "mealUid">;

/** Save files and return how many were too big to keep. */
export async function addMedia(files: FileList | File[], owner: MediaOwner): Promise<{ added: number; tooBig: number }> {
  let added = 0, tooBig = 0;
  // Ask the browser to keep these even when the phone is low on space (best effort; some browsers ignore it).
  void navigator.storage?.persist?.().catch(() => {});
  for (const f of Array.from(files)) {
    if (f.size > MAX_BYTES) { tooBig++; continue; }
    const blob = await shrink(f);
    const id = uid();
    await putBlob(id, blob);
    const kind: MediaMeta["kind"] = f.type.startsWith("image/") ? "photo" : f.type.startsWith("video/") ? "video" : "file";
    const meta: MediaMeta = { id, kind, type: blob.type || f.type, name: f.name, size: blob.size, createdAt: Date.now(), ...owner };
    update((d) => { d.media ??= {}; d.media[id] = meta; });
    added++;
  }
  return { added, tooBig };
}

export async function removeMedia(id: string) {
  await delBlob(id).catch(() => {});
  update((d) => { if (d.media) delete d.media[id]; });
}

export function mediaWhere(d: Data, f: (m: MediaMeta) => boolean): MediaMeta[] {
  return Object.values(d.media ?? {}).filter(f).sort((a, b) => a.createdAt - b.createdAt);
}

/** An object URL for a stored file, or null while loading / if it isn't on this device. */
export function useBlobUrl(id: string): { url: string | null; missing: boolean } {
  const [st, setSt] = useState<{ url: string | null; missing: boolean }>({ url: null, missing: false });
  useEffect(() => {
    let url: string | null = null, live = true;
    getBlob(id).then((b) => {
      if (!live) return;
      if (!b) return setSt({ url: null, missing: true });
      url = URL.createObjectURL(b);
      setSt({ url, missing: false });
    }).catch(() => live && setSt({ url: null, missing: true }));
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [id]);
  return st;
}

export function sizeText(n: number) {
  return n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
}
