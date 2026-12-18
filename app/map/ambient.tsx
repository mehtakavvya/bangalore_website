"use client";

// The living bits of the island map: drifting clouds with soft shadows, birds flying
// over, street lamps, and the night-time lights. Everything here is decoration; none
// of it takes clicks.

import type { CSSProperties, ReactNode } from "react";
import { Person, PeopleStyles, lookFor } from "./people";
import { ALL_LAMPS as LAMPS, CUBBON_LOOP, HUBS, LANES, ROADS, STAGE, WORLD } from "./islandLayout";

const billboard: CSSProperties = { transformOrigin: "50% 100%", transform: `rotateX(${-WORLD.tilt}deg)` };

/** The tilted island plane, for layers drawn in island pixels. */
export function World3D({ children, style }: { children: ReactNode; style?: CSSProperties }) {
  return (
    <div className="pointer-events-none absolute inset-0" style={{ perspective: STAGE.perspective, ...style }}>
      <div
        className="absolute"
        style={{
          left: WORLD.x,
          top: WORLD.y,
          width: WORLD.w,
          height: WORLD.h,
          transformStyle: "preserve-3d",
          transform: `translateZ(${WORLD.z}px) rotateX(${WORLD.tilt}deg)`,
        }}
      >
        {children}
      </div>
    </div>
  );
}

// ── Street lamps (stand on the island, inside the scene) ───────────────────
export function Lamps({ night }: { night: boolean }) {
  // The lantern lamp designed in Figma ("Street lamp · lantern"): unlit by day, lit at night.
  return LAMPS.map(([x, y], i) => (
    <div key={i} className="pointer-events-none absolute" style={{ left: x - 12, top: y - 80, width: 24, height: 80, ...billboard }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/map/lamp.svg" alt="" className="absolute inset-0 h-full w-full max-w-none" />
      {/* the lit lamp is drawn on a wider canvas so its own glow can spread round it */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/images/map/lamp-night.svg"
        alt=""
        className="absolute max-w-none"
        style={{ left: -14, top: -5, width: 52, height: 85, opacity: night ? 1 : 0, transition: "opacity 1.2s" }}
      />
    </div>
  ));
}

// ── Clouds, drifting across with soft shadows on the ground below ──────────
// Spread over the whole sky: each starts at a different point of its drift, so the
// map is never empty or crowded.
const CLOUDS = [
  { y: 40, s: 0.9, dur: 150, at: 0.05 },
  { y: 150, s: 1.15, dur: 175, at: 0.55 },
  { y: 250, s: 0.6, dur: 120, at: 0.3 },
  { y: 330, s: 0.85, dur: 140, at: 0.8 },
  { y: 430, s: 1.25, dur: 190, at: 0.15 },
  { y: 520, s: 0.7, dur: 130, at: 0.65 },
  { y: 600, s: 1.0, dur: 160, at: 0.4 },
  { y: 700, s: 0.55, dur: 115, at: 0.9 },
  { y: 780, s: 1.1, dur: 180, at: 0.25 },
  { y: 870, s: 0.75, dur: 145, at: 0.7 },
  { y: 950, s: 0.95, dur: 170, at: 0.48 },
  { y: 1010, s: 0.6, dur: 125, at: 0.02 },
].map((c) => ({ ...c, delay: -c.dur * c.at }));

function CloudShape({ fill }: { fill: string }) {
  return (
    <svg width="240" height="96" viewBox="0 0 240 96" fill={fill} aria-hidden>
      <circle cx="62" cy="60" r="34" />
      <circle cx="112" cy="44" r="42" />
      <circle cx="166" cy="56" r="34" />
      <circle cx="200" cy="70" r="24" />
      <rect x="40" y="60" width="176" height="34" rx="17" />
    </svg>
  );
}

export function Clouds({ night }: { night: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0">
      <style>{`
        @keyframes cloudDrift { from { transform: translateX(-1100px) } to { transform: translateX(${STAGE.w + 900}px) } }
        @keyframes cloudBob { 0%, 100% { translate: 0 0 } 50% { translate: 0 -6px } }
      `}</style>
      {CLOUDS.map((c, i) => (
        <div key={i} className="absolute left-0" style={{ top: c.y, animation: `cloudDrift ${c.dur}s linear ${c.delay}s infinite` }}>
          <div style={{ transform: `scale(${c.s})`, transformOrigin: "0 0" }}>
            {/* shadow: lower down, squashed and soft, as if cast on the ground */}
            <div
              className="absolute"
              style={{ left: 30, top: 150, transform: "scaleY(.45)", filter: "blur(10px)", opacity: night ? 0 : 0.16, transition: "opacity 1.4s" }}
            >
              <CloudShape fill="#1f4d22" />
            </div>
            <div style={{ animation: `cloudBob ${6 + i}s ease-in-out infinite`, opacity: night ? 0.45 : 0.82, transition: "opacity 1.4s" }}>
              <CloudShape fill={night ? "#8e9bc4" : "#ffffff"} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Birds: a small flock now and then, flapping across the sky ─────────────
// Each flock crosses, then the sky stays clear for a while before it comes back.
// `fly` is the share of the cycle spent crossing; flocks of different sizes and timings.
const FLOCKS = [
  { from: [-800, 560], to: [STAGE.w + 800, 160], dur: 46, fly: 0.6, delay: 3, n: 4 },
  { from: [STAGE.w + 800, 380], to: [-800, 120], dur: 58, fly: 0.55, delay: 21, n: 3 },
  { from: [-800, 900], to: [STAGE.w + 800, 620], dur: 70, fly: 0.4, delay: 38, n: 5 },
  { from: [400, -80], to: [STAGE.w + 800, 700], dur: 64, fly: 0.35, delay: 12, n: 2 },
  { from: [STAGE.w + 800, 1000], to: [600, -80], dur: 80, fly: 0.3, delay: 52, n: 3 },
];
const BIRDS = [
  [0, 0, 1],
  [34, 18, 0.8],
  [-26, 22, 0.75],
  [60, 40, 0.65],
  [-50, 46, 0.6],
];

export function Birds({ night }: { night: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0" style={{ opacity: night ? 0 : 1, transition: "opacity 1.2s" }}>
      <style>{`
        @keyframes flap { 0%, 100% { transform: scaleY(1) } 50% { transform: scaleY(-.35) } }
        ${FLOCKS.map(
          (f, i) => `@keyframes flock${i} {
            0% { transform: translate(${f.from[0]}px, ${f.from[1]}px) }
            ${f.fly * 100}% { transform: translate(${f.to[0]}px, ${f.to[1]}px) }
            100% { transform: translate(${f.to[0]}px, ${f.to[1]}px) }
          }`,
        ).join("\n")}
      `}</style>
      {FLOCKS.map((f, i) => (
        <div
          key={i}
          className="absolute left-0 top-0"
          style={{ animation: `flock${i} ${f.dur}s linear ${f.delay}s infinite both`, scale: f.to[0] < f.from[0] ? "-1 1" : undefined }}
        >
          {BIRDS.slice(0, f.n).map(([dx, dy, s], k) => (
            <svg
              key={k}
              className="absolute"
              width={26 * s}
              height={12 * s}
              viewBox="0 0 26 12"
              style={{ left: dx, top: dy, animation: `flap ${0.5 + k * 0.07}s ease-in-out ${k * 0.13}s infinite`, overflow: "visible" }}
              aria-hidden
            >
              <path d="M1 9 Q7 1 13 8 Q19 1 25 9" fill="none" stroke="#2b3a2f" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ))}
        </div>
      ))}
    </div>
  );
}

// ── Stars in the night sky around the island ───────────────────────────────
// A starry sky behind everything at night: lots of tiny soft dots, and a few
// four-point sparkles that twinkle.
const STARS = Array.from({ length: 110 }, (_, i) => ({
  x: ((i * 977) % 1000) / 10,
  y: ((i * 613) % 1000) / 10,
  s: i % 9 === 0 ? 2.6 : 1 + (i % 3) * 0.5,
  d: (i % 7) * 0.6,
  dur: 2.4 + (i % 5) * 0.5,
}));
const SPARKLES = Array.from({ length: 12 }, (_, i) => ({
  x: ((i * 419 + 70) % 1000) / 10,
  y: ((i * 271 + 40) % 700) / 10,
  s: 10 + (i % 3) * 5,
  d: (i % 4) * 0.9,
}));

export function Stars({ night }: { night: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0" style={{ opacity: night ? 1 : 0, transition: "opacity 1.4s" }}>
      <style>{`
        @keyframes twinkle { 0%, 100% { opacity: .9 } 50% { opacity: .3 } }
        @keyframes sparkle { 0%, 100% { opacity: .95; scale: 1 } 50% { opacity: .35; scale: .7 } }
      `}</style>
      {STARS.map((s, i) => (
        <span
          key={i}
          className="absolute rounded-full"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: s.s,
            height: s.s,
            background: "#fff6dc",
            boxShadow: s.s > 2 ? "0 0 4px 1px rgba(255,246,220,.6)" : undefined,
            animation: `twinkle ${s.dur}s ease-in-out ${s.d}s infinite`,
          }}
        />
      ))}
      {SPARKLES.map((s, i) => (
        <svg
          key={i}
          width={s.s}
          height={s.s}
          viewBox="0 0 20 20"
          aria-hidden
          className="absolute"
          style={{ left: `${s.x}%`, top: `${s.y}%`, animation: `sparkle 3.2s ease-in-out ${s.d}s infinite` }}
        >
          <path d="M10 0 C11 7 13 9 20 10 C13 11 11 13 10 20 C9 13 7 11 0 10 C7 9 9 7 10 0 Z" fill="#dfe4ff" />
        </svg>
      ))}
    </div>
  );
}

// ── Walkers: people strolling the roads, busier near the common spots ─────
// Everyone keeps to the right-hand side of the way they're walking, so people going
// opposite ways pass side by side. People going the same way on a road share one
// speed and are spaced out, so nobody walks into anyone. They fade in and out at the
// ends of a road instead of walking into the buildings.

type Walker = { path: string; dur: number; delay: number; look: number };

const WALKERS: Walker[] = (() => {
  let seed = 7;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const out: Walker[] = [];
  let id = 0;
  const lane = (path: string, len: number, count: number) => {
    if (!count) return;
    const dur = len / (15 + rnd() * 7);
    const phase = rnd();
    for (let i = 0; i < count; i++) out.push({ path, dur, delay: -dur * ((phase + i / count) % 1), look: id++ });
  };
  // A curve nudged to the right of its direction of travel.
  const keepRight = (p: number[], by: number) => {
    const [x0, y0, cx, cy, x1, y1] = p;
    const L = Math.hypot(x1 - x0, y1 - y0) || 1;
    const nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
    const m = (v: number, k: number) => Math.round(v + k * by);
    return `M ${m(x0, nx)} ${m(y0, ny)} Q ${m(cx, nx)} ${m(cy, ny)} ${m(x1, nx)} ${m(y1, ny)}`;
  };
  for (const r of ROADS) {
    const [x0, y0, cx, cy, x1, y1] = r;
    const len = Math.hypot(x1 - x0, y1 - y0) * 1.05;
    const mx = (x0 + 2 * cx + x1) / 4, my = (y0 + 2 * cy + y1) / 4;
    const busy = HUBS.some(([hx, hy]) => Math.hypot(hx - mx, hy - my) < 330);
    lane(keepRight(r, 6), len, busy ? 2 : rnd() < 0.55 ? 1 : 0);
    lane(keepRight([x1, y1, cx, cy, x0, y0], 6), len, busy ? 1 + (rnd() < 0.5 ? 1 : 0) : rnd() < 0.35 ? 1 : 0);
  }
  for (const [x0, y0, x1, y1] of LANES) {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const mid = (a: number, b: number) => (a + b) / 2;
    lane(keepRight([x0, y0, mid(x0, x1), mid(y0, y1), x1, y1], 5), len, 2);
    lane(keepRight([x1, y1, mid(x0, x1), mid(y0, y1), x0, y0], 5), len, 1);
  }
  const [cx, cy, rx, ry] = CUBBON_LOOP;
  lane(`M ${cx - rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx + rx} ${cy} A ${rx} ${ry} 0 1 1 ${cx - rx} ${cy}`, Math.PI * (rx + ry), 5);
  return out;
})();

export function Walkers({ night }: { night: boolean }) {
  return (
    <>
      <PeopleStyles />
      <style>{`
        @keyframes stroll { from { offset-distance: 0% } to { offset-distance: 100% } }
        @keyframes comego { 0% { opacity: 0 } 7%, 93% { opacity: 1 } 100% { opacity: 0 } }
      `}</style>
      {WALKERS.map((w, i) => {
        const timing = `${w.dur.toFixed(1)}s linear ${w.delay.toFixed(1)}s infinite`;
        return (
          <div
            key={i}
            className="pointer-events-none absolute left-0 top-0"
            style={{
              width: 16,
              height: 34,
              offsetPath: `path("${w.path}")`,
              offsetRotate: "0deg",
              offsetAnchor: "50% 100%",
              transformStyle: "preserve-3d",
              animation: `stroll ${timing}`,
            }}
          >
            <div className="absolute inset-0" style={billboard}>
              <div className="absolute inset-0" style={{ animation: `comego ${timing}` }}>
                <div className="absolute inset-0" style={{ opacity: night && i % 2 ? 0 : 1, transition: "opacity 1.2s" }}>
                  <Person x={8} y={34} look={lookFor(w.look + 40)} pose="walk" t={i * 0.13} />
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}
