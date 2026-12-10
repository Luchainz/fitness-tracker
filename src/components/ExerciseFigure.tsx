"use client";

// Exercise figures (spec 3.3): our own 3D mannequin doing the move, main muscle glowing red, helpers orange.
// No photos of real people. Nothing is downloaded for them: the 3D code loads the first time a figure is needed,
// a list row's still is drawn on the phone only when the row scrolls into view, then kept for the visit.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { helperMuscles, mainMuscle } from "@/lib/muscles";
import { STARTER } from "@/lib/workouts";
import { getData } from "@/lib/store";
import { EXERCISE_MOVES } from "@/lib/figure3d";
import { PauseIcon, PlayIcon } from "./Icons";

type Who = { id: string; equipment?: string; bodyPart?: string };
/** Man or woman, from sign-up (Profile can change it). */
const isFemale = () => { try { return getData().mapBody === "female"; } catch { return false; } };

function muscles(id: string) {
  const e = STARTER.find((x) => x.id === id);
  return e ? { main: mainMuscle(e), helpers: helperMuscles(e) } : { main: null, helpers: [] as string[] };
}

/** True when the exercise has its own move (starter list, HIIT moves); own exercises get a stand-in by body part. */
export function hasFigure(id: string): boolean {
  return id in EXERCISE_MOVES || id.startsWith("move:");
}

// ---------- shared engine, loaded on first use ----------
type Engine = Awaited<ReturnType<typeof loadEngine>>;
let engine: Promise<Engine> | null = null;
async function loadEngine() {
  const [THREE, fig, orbit] = await Promise.all([
    import("three"),
    import("@/lib/figure3d"),
    import("three/addons/controls/OrbitControls.js"),
  ]);
  return { THREE, fig, OrbitControls: orbit.OrbitControls };
}
const getEngine = () => (engine ??= loadEngine());

/** Points the camera at the whole move (sampled over its loop), from a three-quarter view. */
function frame(E: Engine, camera: import("three").PerspectiveCamera, group: import("three").Object3D, update: (t: number) => void, total: number) {
  const box = new E.THREE.Box3();
  for (let i = 0; i < 8; i++) { update((total * i) / 8); box.union(new E.THREE.Box3().setFromObject(group)); }
  const c = box.getCenter(new E.THREE.Vector3());
  const size = box.getSize(new E.THREE.Vector3());
  const fit = Math.max(size.y, size.x / camera.aspect, size.z / camera.aspect);
  const dist = (fit / (2 * Math.tan((camera.fov * Math.PI) / 360))) * 1.25 + size.z / 2;
  const dir = new E.THREE.Vector3(1, 0.32, 0.62).normalize();
  camera.position.copy(c).add(dir.multiplyScalar(dist));
  camera.lookAt(c);
  return c;
}

function makeScene(E: Engine, who: Who) {
  const m = E.fig.moveFor(who.id, who.equipment, who.bodyPart);
  if (!m) return null;
  const { main, helpers } = muscles(who.id);
  const scene = new E.THREE.Scene();
  scene.add(E.fig.buildStage(E.THREE));
  const f = E.fig.buildFigure(E.THREE, m, main, helpers, isFemale());
  scene.add(f.group);
  const total = m.dur.reduce((a, b) => a + b, 0);
  return { m, f, scene, total, update: (t: number) => f.update(E.fig.poseAt(m, t), t) };
}

// One hidden renderer draws every list still, one at a time.
const stills = new Map<string, Promise<string | null>>();
type StillRig = { renderer: import("three").WebGLRenderer; camera: import("three").PerspectiveCamera };
let still: StillRig | null = null;
let heroStill: StillRig | null = null; // bigger, see-through: the figure on a coloured card
let queue: Promise<unknown> = Promise.resolve();
function drawStill(who: Who, hero = false): Promise<string | null> {
  const key = `${who.id}|${who.equipment ?? ""}|${who.bodyPart ?? ""}|${hero ? "hero" : ""}|${isFemale() ? "f" : "m"}`;
  let p = stills.get(key);
  if (p) return p;
  p = new Promise<string | null>((resolve) => {
    queue = queue.then(async () => {
      try {
        const E = await getEngine();
        const make = (w: number, h: number, clear: boolean): StillRig => {
          const renderer = new E.THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: clear });
          renderer.setSize(w, h, false);
          renderer.setClearColor(0xf1f2f1, clear ? 0 : 1);
          renderer.shadowMap.enabled = true;
          renderer.shadowMap.type = E.THREE.PCFSoftShadowMap;
          return { renderer, camera: new E.THREE.PerspectiveCamera(30, w / h, 0.05, 50) };
        };
        const rig = hero ? (heroStill ??= make(360, 360, true)) : (still ??= make(192, 144, false));
        const s = makeScene(E, who);
        if (!s) return resolve(null);
        frame(E, rig.camera, s.f.group, s.update, s.total);
        const pose = E.fig.stillPose(s.m);
        s.f.update(pose, 0);
        rig.renderer.render(s.scene, rig.camera);
        resolve(rig.renderer.domElement.toDataURL(hero ? "image/png" : "image/webp", 0.85));
        s.f.dispose();
      } catch {
        resolve(null);
      }
    });
  });
  stills.set(key, p);
  return p;
}

/** A still of the figure mid-move, for list rows. Drawn when the row is on screen. */
export function ExerciseThumb({ id, size = 56, equipment, bodyPart }: { id: string; size?: number; equipment?: string; bodyPart?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const h = Math.round(size * 0.75);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let alive = true;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        drawStill({ id, equipment, bodyPart }).then((s) => alive && setSrc(s));
      }
    }, { rootMargin: "120px" });
    io.observe(el);
    return () => { alive = false; io.disconnect(); };
  }, [id, equipment, bodyPart]);
  return (
    <span ref={ref} aria-hidden style={{ width: size, height: h, borderRadius: 8, flex: "none", background: "#f1f2f1", border: "1px solid var(--border)", overflow: "hidden", display: "inline-block" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt="" width={size} height={h} style={{ width: size, height: h, display: "block", objectFit: "cover" }} />}
    </span>
  );
}

/** The figure mid-move with no background, for the big coloured category and workout cards. */
export function HeroFigure({ id, size, style }: { id: string; size: number; style?: CSSProperties }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let alive = true;
    const io = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        io.disconnect();
        drawStill({ id }, true).then((s) => alive && setSrc(s));
      }
    }, { rootMargin: "160px" });
    io.observe(el);
    return () => { alive = false; io.disconnect(); };
  }, [id]);
  return (
    <span ref={ref} aria-hidden style={{ width: size, height: size, display: "block", pointerEvents: "none", ...style }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && <img src={src} alt="" width={size} height={size} style={{ width: size, height: size, display: "block" }} />}
    </span>
  );
}

/** The live 3D demo: loops the move, drag to turn it, pause. Still for people who ask for less motion. */
export function ExerciseDemo({ id, name, equipment, bodyPart }: { id: string; name: string; equipment?: string; bodyPart?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [playing, setPlaying] = useState(true);
  const playRef = useRef(true);
  playRef.current = playing;
  const [ready, setReady] = useState<"loading" | "ok" | "none">("loading");
  const { main, helpers } = muscles(id);

  useEffect(() => {
    let stop = false;
    let cleanup = () => {};
    getEngine().then((E) => {
      const el = canvas.current;
      if (stop || !el) return;
      const s = makeScene(E, { id, equipment, bodyPart });
      if (!s) { setReady("none"); return; }
      const w = el.clientWidth || 340, h = el.clientHeight || 230;
      const renderer = new E.THREE.WebGLRenderer({ canvas: el, antialias: true });
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
      renderer.setSize(w, h, false);
      renderer.setClearColor(0xf1f2f1);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = E.THREE.PCFSoftShadowMap;
      const camera = new E.THREE.PerspectiveCamera(30, w / h, 0.05, 50);
      const target = frame(E, camera, s.f.group, s.update, s.total);
      const controls = new E.OrbitControls(camera, el);
      controls.target.copy(target);
      controls.enableDamping = true;
      controls.enablePan = false;
      controls.autoRotate = true;
      controls.autoRotateSpeed = 0.5;
      controls.minDistance = camera.position.distanceTo(target) * 0.5;
      controls.maxDistance = camera.position.distanceTo(target) * 1.8;
      const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      if (reduce) { setPlaying(false); controls.autoRotate = false; }
      let t = 0, last = performance.now(), raf = 0;
      const still = E.fig.stillPose(s.m);
      const loop = (now: number) => {
        raf = requestAnimationFrame(loop);
        const dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        if (playRef.current) { t += dt; s.update(t); } else if (t === 0) s.f.update(still, 0);
        controls.autoRotate = playRef.current && !reduce;
        controls.update();
        renderer.render(s.scene, camera);
      };
      raf = requestAnimationFrame(loop);
      setReady("ok");
      cleanup = () => {
        cancelAnimationFrame(raf);
        controls.dispose();
        s.f.dispose();
        renderer.dispose();
      };
    }).catch(() => setReady("none"));
    return () => { stop = true; cleanup(); };
  }, [id, equipment, bodyPart]);

  if (ready === "none") return null;
  return (
    <figure style={{ margin: 0, display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ position: "relative", aspectRatio: "3 / 2", borderRadius: 18, overflow: "hidden", background: "#f1f2f1" }}>
        <canvas ref={canvas} role="img" aria-label={`3D figure doing ${name}${main ? `; main muscle ${main.toLowerCase()} in red` : ""}${helpers.length ? `, helpers ${helpers.join(", ").toLowerCase()} in orange` : ""}`}
          style={{ width: "100%", height: "100%", display: "block", touchAction: "none" }} />
        {ready === "loading" && <span className="small" style={{ color: "#5c625e", position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>Loading 3D…</span>}
        <div style={{ position: "absolute", left: 10, bottom: 10, display: "flex", gap: 6 }}>
          <button className="btn tiny" style={{ background: "rgba(44,46,45,.85)", color: "#fff" }} onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause" : "Play"}>
            {playing ? <PauseIcon size={14} /> : <PlayIcon size={12} />}
          </button>
        </div>
        {main && (
          <div className="small" style={{ position: "absolute", right: 10, top: 8, textAlign: "right", lineHeight: 1.5, color: "#2c2e2d", fontWeight: 600 }}>
            <span><span style={{ color: "#e0442a" }}>●</span> {main}</span>
            {helpers.slice(0, 3).map((h) => <span key={h}><br /><span style={{ color: "#f4a06e" }}>●</span> {h}</span>)}
          </div>
        )}
      </div>
      <figcaption className="small faint">Drag to turn it. Our own 3D figure.</figcaption>
    </figure>
  );
}
