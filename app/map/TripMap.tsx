"use client";

// The pixel map of my Bangalore trip. Drag to look around. I ride an auto (or the metro) from
// stop to stop in the order I went; when I arrive somewhere in a new outfit, I spin into it.
// Tap a pin to open its postcards and swipe through them.

import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { drawBase } from "./drawBase";
import { PixelIcon } from "./pixelIcons";
import { AREAS, GRID, PLACES, STOPS, WORLD, outfitSrc, placeById, toWorld, type Outfit } from "./trip";

const INK = "#2b1d5c";
const CREAM = "#fff6e6";
const AV_W = 64;
const AV_H = 96;

type Pt = { x: number; y: number };

// Autos follow the streets: across first, then up or down.
const legPath = (a: Pt, b: Pt): Pt[] => [a, { x: b.x, y: a.y }, b];
const pathLen = (pts: Pt[]) => pts.slice(1).reduce((s, p, i) => s + Math.hypot(p.x - pts[i].x, p.y - pts[i].y), 0);
const pointAt = (pts: Pt[], d: number): Pt & { dx: number } => {
  for (let i = 1; i < pts.length; i++) {
    const seg = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
    if (d <= seg || i === pts.length - 1) {
      const t = seg ? Math.min(1, d / seg) : 1;
      return {
        x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t,
        y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * t,
        dx: pts[i].x - pts[i - 1].x,
      };
    }
    d -= seg;
  }
  return { ...pts[pts.length - 1], dx: 0 };
};
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

export default function TripMap() {
  const viewRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const vehicleRef = useRef<HTMLDivElement>(null);
  const avatarRef = useRef<HTMLDivElement>(null);
  const cam = useRef({ x: 0, y: 0, z: 1 });

  const [at, setAt] = useState(0); // the stop I'm at
  const [riding, setRiding] = useState<null | { to: number; by: "auto" | "metro" }>(null);
  const [outfit, setOutfit] = useState<Outfit>(STOPS[0].outfit);
  const [sparkle, setSparkle] = useState(0);
  const [cardPlace, setCardPlace] = useState<string | null>(null);
  const [nudge, setNudge] = useState<string | null>(null);

  const here = placeById(STOPS[at].place);
  const next = at + 1 < STOPS.length ? STOPS[at + 1] : null;
  const visited = useMemo(() => new Set(STOPS.slice(0, at + 1).map((s) => s.place)), [at]);

  // ── Camera ──────────────────────────────────────────────────────────────
  const applyCam = useCallback(() => {
    const v = viewRef.current;
    const w = worldRef.current;
    if (!v || !w) return;
    const { z } = cam.current;
    const vw = v.clientWidth;
    const vh = v.clientHeight;
    const size = WORLD * z;
    let tx = vw / 2 - cam.current.x * z;
    let ty = vh / 2 - cam.current.y * z;
    tx = size > vw ? Math.min(0, Math.max(vw - size, tx)) : (vw - size) / 2;
    ty = size > vh ? Math.min(0, Math.max(vh - size, ty)) : (vh - size) / 2;
    // Store the clamped centre, so later moves start from where the camera really is.
    cam.current.x = (vw / 2 - tx) / z;
    cam.current.y = (vh / 2 - ty) / z;
    w.style.transform = `translate(${tx}px, ${ty}px) scale(${z})`;
  }, []);
  const lookAt = useCallback(
    (x: number, y: number) => {
      cam.current.x = x;
      cam.current.y = y;
      applyCam();
    },
    [applyCam],
  );

  // Paint the map once, and start the camera at home.
  useLayoutEffect(() => {
    const c = canvasRef.current;
    const ctx = c?.getContext("2d", { willReadFrequently: true });
    if (ctx) drawBase(ctx);
    const v = viewRef.current;
    cam.current.z = v && v.clientWidth < 900 ? 0.7 : 1;
    lookAt(here.x + 120, here.y - 40);
    const onResize = () => applyCam();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Drag to look around; scroll to zoom.
  useEffect(() => {
    const v = viewRef.current;
    if (!v) return;
    let drag: { x: number; y: number; cx: number; cy: number } | null = null;
    const down = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest("button, a, [data-ui]")) return;
      drag = { x: e.clientX, y: e.clientY, cx: cam.current.x, cy: cam.current.y };
      v.setPointerCapture(e.pointerId);
      v.style.cursor = "grabbing";
    };
    const move = (e: PointerEvent) => {
      if (!drag) return;
      const z = cam.current.z;
      lookAt(drag.cx - (e.clientX - drag.x) / z, drag.cy - (e.clientY - drag.y) / z);
    };
    const up = () => {
      drag = null;
      v.style.cursor = "";
    };
    const wheel = (e: WheelEvent) => {
      if ((e.target as HTMLElement).closest("[data-ui]")) return;
      e.preventDefault();
      const r = v.getBoundingClientRect();
      const z0 = cam.current.z;
      const z1 = Math.min(1.8, Math.max(0.45, z0 * (e.deltaY < 0 ? 1.1 : 1 / 1.1)));
      // Keep the point under the cursor in place while zooming.
      const mx = e.clientX - r.left - r.width / 2;
      const my = e.clientY - r.top - r.height / 2;
      cam.current.x += mx / z0 - mx / z1;
      cam.current.y += my / z0 - my / z1;
      cam.current.z = z1;
      applyCam();
    };
    v.addEventListener("pointerdown", down);
    v.addEventListener("pointermove", move);
    v.addEventListener("pointerup", up);
    v.addEventListener("pointercancel", up);
    v.addEventListener("wheel", wheel, { passive: false });
    return () => {
      v.removeEventListener("pointerdown", down);
      v.removeEventListener("pointermove", move);
      v.removeEventListener("pointerup", up);
      v.removeEventListener("pointercancel", up);
      v.removeEventListener("wheel", wheel);
    };
  }, [applyCam, lookAt]);

  // ── Arriving: a little hop, and a spin into the new outfit ──────────────
  const arrive = useCallback(
    (i: number) => {
      const stop = STOPS[i];
      const el = avatarRef.current;
      setSparkle((n) => n + 1);
      if (!el || stop.outfit === outfit || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        setOutfit(stop.outfit);
        el?.animate(
          [{ transform: "translateY(0)" }, { transform: "translateY(-18px)" }, { transform: "translateY(0)" }],
          { duration: 420, easing: "cubic-bezier(.34,1.56,.64,1)" },
        );
        return;
      }
      // Two full turns. The new outfit swaps in while I'm edge-on (at 450°), so it's seamless.
      el.animate(
        [
          { transform: "translateY(0) rotateY(0deg) scale(1)" },
          { transform: "translateY(-34px) rotateY(360deg) scale(1.08)", offset: 0.5 },
          { transform: "translateY(0) rotateY(720deg) scale(1)" },
        ],
        { duration: 950, easing: "linear" },
      );
      setTimeout(() => setOutfit(stop.outfit), 950 * (450 / 720));
    },
    [outfit],
  );

  // ── Riding to a stop ────────────────────────────────────────────────────
  const rideTo = useCallback(
    (i: number) => {
      if (riding || i === at || i < 0 || i >= STOPS.length) return;
      setCardPlace(null);
      const from = placeById(STOPS[at].place);
      const to = placeById(STOPS[i].place);
      const by = i > at ? STOPS[i].by : "auto";
      const pts = legPath({ x: from.x + 4, y: from.y + 30 }, { x: to.x + 4, y: to.y + 30 });
      const len = pathLen(pts);
      const dur = Math.min(4200, Math.max(1300, len * 1.6));
      setRiding({ to: i, by });
      const t0 = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / dur);
        const p = pointAt(pts, easeInOut(t) * len);
        const v = vehicleRef.current;
        if (v) {
          v.style.transform = `translate(${p.x - 32}px, ${p.y - 40}px)`;
          const sprite = v.firstElementChild as HTMLElement | null;
          if (sprite && p.dx !== 0) sprite.style.transform = `scaleX(${p.dx < 0 ? -1 : 1})`;
        }
        // The camera follows, a little behind.
        cam.current.x += (p.x + 60 - cam.current.x) * 0.12;
        cam.current.y += (p.y - 40 - cam.current.y) * 0.12;
        applyCam();
        if (t < 1) requestAnimationFrame(step);
        else {
          setAt(i);
          setRiding(null);
          requestAnimationFrame(() => arrive(i));
        }
      };
      requestAnimationFrame(step);
    },
    [riding, at, applyCam, arrive],
  );

  const tapPlace = (id: string) => {
    if (riding) return;
    if (next && id === next.place) return rideTo(at + 1);
    if (visited.has(id)) return setCardPlace(id);
    setNudge(id);
    setTimeout(() => setNudge(null), 700);
  };

  // The route so far, stop to stop, along the streets.
  const routeLegs = useMemo(() => {
    const legs: { pts: Pt[]; by: "auto" | "metro" }[] = [];
    for (let i = 1; i <= at; i++) {
      const a = placeById(STOPS[i - 1].place);
      const b = placeById(STOPS[i].place);
      legs.push({ pts: legPath({ x: a.x + 4, y: a.y + 30 }, { x: b.x + 4, y: b.y + 30 }), by: STOPS[i].by });
    }
    return legs;
  }, [at]);

  const stop = STOPS[at];
  const done = at === STOPS.length - 1;
  const showAvatar = !riding;

  return (
    // overflow: clip (not hidden), so focusing a pin can't scroll the page sideways.
    <main className="fixed inset-0 select-none" style={{ background: "#f8e7c6", overflow: "clip" }}>
      <style>{`
        @keyframes mapPulse { 0% { transform: translate(-50%, -50%) scale(.6); opacity: .9; } 100% { transform: translate(-50%, -50%) scale(1.8); opacity: 0; } }
        @keyframes mapBob { 0%, 100% { transform: translate(-50%, -100%) translateY(0); } 50% { transform: translate(-50%, -100%) translateY(-6px); } }
        @keyframes mapPin { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
        @keyframes mapShake { 0%, 100% { rotate: 0deg; } 25% { rotate: -10deg; } 75% { rotate: 10deg; } }
        @keyframes mapSpark { from { transform: translate(0, 0) scale(1); opacity: 1; } to { transform: translate(var(--sx), var(--sy)) scale(.4); opacity: 0; } }
        @keyframes mapRumble { 0%, 100% { translate: 0 0; } 50% { translate: 0 -2px; } }
        @keyframes mapIn { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: none; } }
        @keyframes cardIn { from { opacity: 0; transform: translateY(40px) rotate(-3deg) scale(.92); } to { opacity: 1; transform: none; } }
        .map-pin { cursor: pointer; transition: transform .2s cubic-bezier(.34,1.56,.64,1); }
        .map-pin:hover { transform: translateY(-4px) scale(1.08); }
        .map-pin.is-next .map-pin-icon { animation: mapPin 1.2s ease-in-out infinite; }
        .map-pin.is-future { opacity: .55; filter: saturate(.5); }
        .map-pin.nudge { animation: mapShake .35s ease 2; }
        .map-pulse { animation: mapPulse 1.4s ease-out infinite; }
        .map-tapme { animation: mapBob 1.4s ease-in-out infinite; }
        .map-vehicle > * { transition: transform .15s; }
        .map-vehicle svg { animation: mapRumble .25s steps(2) infinite; }
        .map-spark { animation: mapSpark .8s cubic-bezier(.2,.8,.4,1) both; }
        .map-panel { animation: mapIn .6s cubic-bezier(.22,1,.36,1) both; }
        .map-btn { font-family: var(--font-pixel); border: 3px solid ${INK}; background: ${CREAM}; color: ${INK}; box-shadow: 0 4px 0 ${INK}; transition: transform .15s, box-shadow .15s; }
        .map-btn:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 6px 0 ${INK}; }
        .map-btn:active:not(:disabled) { transform: translateY(3px); box-shadow: 0 1px 0 ${INK}; }
        .map-btn:disabled { opacity: .45; cursor: default; }
        .map-btn.primary { background: #f5c242; }
        @media (prefers-reduced-motion: reduce) {
          .map-pulse, .map-tapme, .map-pin.is-next .map-pin-icon, .map-vehicle svg { animation: none; }
        }
      `}</style>

      <div ref={viewRef} className="absolute inset-0 cursor-grab touch-none" style={{ overflow: "clip" }}>
        <div ref={worldRef} className="absolute left-0 top-0 origin-top-left" style={{ width: WORLD, height: WORLD }}>
          {/* The base map, scaled up with crisp pixels. */}
          <canvas
            ref={canvasRef}
            width={GRID}
            height={GRID}
            className="absolute inset-0 h-full w-full"
            style={{ imageRendering: "pixelated" }}
          />

          {/* Neighbourhood names. */}
          {AREAS.map((a) => {
            const p = toWorld(a.lat, a.lon);
            return (
              <span
                key={a.name}
                className="pointer-events-none absolute -translate-x-1/2 whitespace-nowrap"
                style={{ left: p.x, top: p.y, fontFamily: "var(--font-pixel)", fontSize: 18, color: "#9a3b4a", letterSpacing: 2, opacity: 0.75 }}
              >
                {a.name}
              </span>
            );
          })}
          <span
            className="pointer-events-none absolute whitespace-nowrap"
            style={{ left: 247 * 8, top: 41 * 8, fontFamily: "var(--font-pixel)", fontSize: 14, color: INK }}
          >
            ↑ 36 km north · not to scale
          </span>

          {/* The route so far: dashes for the auto, a thicker line for the metro. */}
          <svg className="pointer-events-none absolute inset-0" width={WORLD} height={WORLD}>
            {routeLegs.map((l, i) => (
              <polyline
                key={i}
                points={l.pts.map((p) => `${p.x},${p.y}`).join(" ")}
                fill="none"
                stroke={l.by === "metro" ? "#7b3fb8" : INK}
                strokeWidth={l.by === "metro" ? 6 : 4}
                strokeDasharray={l.by === "metro" ? "2 6" : "10 8"}
                strokeLinecap="square"
                opacity={0.8}
              />
            ))}
          </svg>

          {/* The places. */}
          {PLACES.map((p) => {
            const isNext = !riding && next?.place === p.id;
            const isVisited = visited.has(p.id);
            const isFuture = !isVisited && !isNext;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => tapPlace(p.id)}
                aria-label={isNext ? `Ride to ${p.name}` : isVisited ? `Open postcards from ${p.name}` : `${p.name}, later in the trip`}
                className={`map-pin absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center ${isNext ? "is-next" : ""} ${isFuture ? "is-future" : ""} ${nudge === p.id ? "nudge" : ""}`}
                style={{ left: p.x, top: p.y, zIndex: isNext ? 6 : 4 }}
              >
                {isNext && (
                  <>
                    <span
                      aria-hidden
                      className="map-pulse absolute left-1/2 top-[24px] h-16 w-16 rounded-full"
                      style={{ border: `4px solid #f5c242` }}
                    />
                    <span
                      aria-hidden
                      className="map-tapme absolute left-1/2 top-[-6px] whitespace-nowrap rounded-md px-2 py-1"
                      style={{ fontFamily: "var(--font-pixel)", fontSize: 13, background: "#f5c242", color: INK, border: `3px solid ${INK}` }}
                    >
                      tap me ↓
                    </span>
                  </>
                )}
                <span className="map-pin-icon block rounded-lg p-1" style={{ background: "rgba(255,246,230,.85)", border: `3px solid ${INK}` }}>
                  <PixelIcon name={p.icon} px={4} />
                </span>
                <span
                  className="mt-1 whitespace-nowrap rounded px-1.5"
                  style={{ fontFamily: "var(--font-pixel)", fontSize: 12, background: INK, color: CREAM, lineHeight: "18px" }}
                >
                  {p.name}
                </span>
              </button>
            );
          })}

          {/* Me, standing at the stop I'm at. */}
          <div
            className="pointer-events-none absolute"
            style={{
              // Standing right on top of the pin, so I never cover a neighbouring place.
              left: here.x - AV_W / 2,
              top: here.y - 30 - AV_H + 6,
              width: AV_W,
              height: AV_H,
              zIndex: 8,
              perspective: 400,
              opacity: showAvatar ? 1 : 0,
              transition: "opacity .25s",
            }}
          >
            {/* Shadow */}
            <span
              className="absolute bottom-[-4px] left-1/2 h-3 w-12 -translate-x-1/2 rounded-[50%]"
              style={{ background: "rgba(43,29,92,.25)" }}
            />
            <div ref={avatarRef} className="h-full w-full" style={{ transformStyle: "preserve-3d" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={outfitSrc(outfit)} alt={`Me in my ${stop.date} outfit`} draggable={false} className="h-full w-full" />
            </div>
            {/* Pixel sparkles when I arrive. */}
            {sparkle > 0 &&
              Array.from({ length: 12 }, (_, k) => {
                const a = (k / 12) * Math.PI * 2;
                return (
                  <span
                    key={`${sparkle}-${k}`}
                    className="map-spark absolute left-1/2 top-1/2 h-2 w-2"
                    style={
                      {
                        background: ["#f5c242", "#f4a6bd", "#9cc3ff", "#fff"][k % 4],
                        "--sx": `${Math.cos(a) * 60}px`,
                        "--sy": `${Math.sin(a) * 70}px`,
                        animationDelay: `${0.35 + (k % 3) * 0.05}s`,
                      } as CSSProperties
                    }
                  />
                );
              })}
          </div>

          {/* The auto (or metro) while riding. */}
          {riding && (
            <div
              ref={vehicleRef}
              className="map-vehicle pointer-events-none absolute left-0 top-0"
              style={{ zIndex: 9, transform: `translate(${here.x - 28}px, ${here.y - 10}px)` }}
            >
              <div>
                <PixelIcon name={riding.by === "metro" ? "metro" : "auto"} px={4} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Title, like the corner of a printed map. */}
      <div
        data-ui
        className="map-panel pointer-events-auto absolute left-6 top-6 z-20 rounded-xl px-5 py-3"
        style={{ background: CREAM, border: `3px solid ${INK}`, boxShadow: `0 5px 0 ${INK}` }}
      >
        <h1 style={{ fontFamily: "var(--font-cal)", fontSize: 34, color: INK, lineHeight: 1 }}>Namma Bengaluru</h1>
        <p style={{ fontFamily: "var(--font-pixel)", fontSize: 12, color: "#9a3b4a", marginTop: 6 }}>
          my 10 days · 4–13 Dec 2026
        </p>
        <p style={{ fontFamily: "var(--font-pixel)", fontSize: 11, color: INK, opacity: 0.6, marginTop: 4 }}>
          drag to look around · scroll to zoom
        </p>
      </div>

      {/* Where I am, and the way on. */}
      <div
        data-ui
        className="map-panel absolute bottom-6 left-1/2 z-20 w-[min(560px,calc(100vw-32px))] -translate-x-1/2 rounded-xl px-5 py-4"
        style={{ background: CREAM, border: `3px solid ${INK}`, boxShadow: `0 6px 0 ${INK}`, animationDelay: ".2s" }}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p style={{ fontFamily: "var(--font-pixel)", fontSize: 12, color: "#9a3b4a" }}>
              DAY {stop.day} · {stop.date.toUpperCase()}
            </p>
            <p className="truncate" style={{ fontFamily: "var(--font-cal)", fontSize: 26, color: INK, lineHeight: 1.15 }}>
              {riding ? (riding.by === "metro" ? "On the metro…" : "In an auto…") : here.name}
            </p>
            <p style={{ fontFamily: "var(--font-gaegu)", fontWeight: 700, fontSize: 18, color: INK, opacity: 0.8 }}>
              {riding
                ? `to ${placeById(STOPS[riding.to].place).name}`
                : at === 0
                  ? "home for ten days. tap the glowing pin to ride along!"
                  : done
                    ? "that's my Bangalore ✦"
                    : stop.notes[0]}
            </p>
          </div>
          {!riding && (
            <button
              type="button"
              onClick={() => setCardPlace(here.id)}
              className="map-btn shrink-0 rounded-lg px-3 py-2 text-xs"
              aria-label={`Open postcards from ${here.name}`}
            >
              ✉ postcards
            </button>
          )}
        </div>
        <div className="mt-3 flex items-center justify-between gap-3">
          <button type="button" className="map-btn rounded-lg px-3 py-2 text-xs" disabled={!!riding || at === 0} onClick={() => rideTo(at - 1)}>
            ← back
          </button>
          <span style={{ fontFamily: "var(--font-pixel)", fontSize: 11, color: INK, opacity: 0.6 }}>
            stop {at + 1} of {STOPS.length}
          </span>
          {done ? (
            <button type="button" className="map-btn primary rounded-lg px-3 py-2 text-xs" onClick={() => rideTo(0)} disabled={!!riding}>
              ride again ↺
            </button>
          ) : (
            <button type="button" className="map-btn primary rounded-lg px-3 py-2 text-xs" disabled={!!riding} onClick={() => rideTo(at + 1)}>
              next: {next ? placeById(next.place).name : ""} →
            </button>
          )}
        </div>
      </div>

      <Link
        data-ui
        href="/bangalore"
        className="absolute right-6 top-6 z-20 rounded-lg px-3 py-2 text-xs map-btn"
      >
        ← the meal
      </Link>

      {cardPlace && <Postcards placeId={cardPlace} upTo={at} onClose={() => setCardPlace(null)} />}
    </main>
  );
}

// ── Postcards: one for each memory at a place, swipe through them ─────────
function Postcards({ placeId, upTo, onClose }: { placeId: string; upTo: number; onClose: () => void }) {
  const place = placeById(placeId);
  const cards = STOPS.slice(0, upTo + 1)
    .filter((s) => s.place === placeId)
    .flatMap((s) => s.notes.map((note) => ({ note, date: s.date, day: s.day })));
  const [i, setI] = useState(0);
  const [dx, setDx] = useState(0);
  const drag = useRef<number | null>(null);
  const go = (d: number) => setI((n) => Math.max(0, Math.min(cards.length - 1, n + d)));

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [onClose, cards.length]);

  return (
    <div
      data-ui
      role="dialog"
      aria-modal
      aria-label={`Postcards from ${place.name}`}
      className="absolute inset-0 z-30 flex items-center justify-center"
      style={{ background: "rgba(43,29,92,.45)" }}
      onClick={onClose}
    >
      <div className="relative" style={{ width: "min(620px, calc(100vw - 32px))" }} onClick={(e) => e.stopPropagation()}>
        {/* The cards behind, peeking out. */}
        {cards.slice(i + 1, i + 3).map((_, k) => (
          <div
            key={k}
            aria-hidden
            className="absolute inset-0 rounded-md"
            style={{ background: CREAM, border: `3px solid ${INK}`, transform: `rotate(${(k + 1) * 3}deg) translate(${(k + 1) * 8}px, ${(k + 1) * 6}px)`, zIndex: -k - 1 }}
          />
        ))}
        <div
          key={i}
          className="relative flex touch-none gap-4 rounded-md p-4"
          style={{
            background: CREAM,
            border: `3px solid ${INK}`,
            boxShadow: "0 18px 30px rgba(20,10,60,.35)",
            transform: `translateX(${dx}px) rotate(${dx / 40}deg)`,
            transition: drag.current === null ? "transform .3s cubic-bezier(.34,1.56,.64,1)" : "none",
            animation: "cardIn .45s cubic-bezier(.22,1,.36,1) both",
            minHeight: 260,
          }}
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest("button")) return;
            drag.current = e.clientX;
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => drag.current !== null && setDx(e.clientX - drag.current)}
          onPointerUp={() => {
            if (dx < -80) go(1);
            else if (dx > 80) go(-1);
            drag.current = null;
            setDx(0);
          }}
        >
          {/* Photo side (the photos come later). */}
          <div
            className="flex w-1/2 shrink-0 flex-col items-center justify-center gap-3 rounded"
            style={{ background: "#f3e2c0", border: `2px dashed ${INK}`, minHeight: 220 }}
          >
            <PixelIcon name={place.icon} px={7} />
            <span style={{ fontFamily: "var(--font-pixel)", fontSize: 11, color: INK, opacity: 0.6 }}>photo coming soon</span>
          </div>
          {/* Writing side. */}
          <div className="relative flex min-w-0 flex-1 flex-col">
            <div className="absolute right-0 top-0 rotate-6 rounded-sm p-1" style={{ border: `2px dashed #9a3b4a`, background: "#fff" }}>
              <PixelIcon name={place.icon} px={3} />
            </div>
            <p style={{ fontFamily: "var(--font-pixel)", fontSize: 11, color: "#9a3b4a" }}>
              DAY {cards[i]?.day} · {cards[i]?.date.toUpperCase()}
            </p>
            <h2 className="pr-14" style={{ fontFamily: "var(--font-cal)", fontSize: 28, color: INK, lineHeight: 1.1, marginTop: 4 }}>
              {place.name}
            </h2>
            <p style={{ fontFamily: "var(--font-pixel)", fontSize: 10, color: INK, opacity: 0.55 }}>{place.area}</p>
            <p className="mt-4 flex-1" style={{ fontFamily: "var(--font-gaegu)", fontWeight: 700, fontSize: 26, color: INK, lineHeight: 1.15 }}>
              {cards[i]?.note}
            </p>
            <div className="mt-3 flex items-center justify-between">
              <button type="button" className="map-btn rounded px-2 py-1 text-xs" disabled={i === 0} onClick={() => go(-1)} aria-label="Previous postcard">
                ←
              </button>
              <span className="flex gap-1.5">
                {cards.map((_, k) => (
                  <span key={k} className="h-2 w-2" style={{ background: k === i ? INK : "rgba(43,29,92,.25)" }} />
                ))}
              </span>
              <button
                type="button"
                className="map-btn rounded px-2 py-1 text-xs"
                disabled={i === cards.length - 1}
                onClick={() => go(1)}
                aria-label="Next postcard"
              >
                →
              </button>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="map-btn absolute -right-3 -top-3 h-9 w-9 rounded-full text-sm"
            aria-label="Close postcards"
          >
            ✕
          </button>
        </div>
        <p className="mt-4 text-center" style={{ fontFamily: "var(--font-pixel)", fontSize: 11, color: CREAM }}>
          swipe or use ← → to flip through
        </p>
      </div>
    </div>
  );
}
