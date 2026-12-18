"use client";

// Christmas at night: when the bulb is pulled and the island goes dark, the town lights up
// for the holidays. String lights along every roof and sign, baubles and a star on every
// tree, one big town Christmas tree with presents round it, Santa on a rooftop by the
// chimney, and his sleigh flying across the sky now and then. By day none of it shows.

import type { CSSProperties } from "react";
import { WORLD, type Spot } from "./islandLayout";
import { XMAS_SHAPES } from "./xmasShapes";

const BULBS = ["#ff4d4d", "#ffd23f", "#4de37a", "#5ab8ff", "#ff7ad9", "#ff9f3f"];
const fade = (night: boolean): CSSProperties => ({ opacity: night ? 1 : 0, transition: "opacity 1.2s ease" });
const billboard: CSSProperties = { transformOrigin: "50% 100%", transform: `rotateX(${-WORLD.tilt}deg)` };

/** The keyframes all the Christmas bits share. Rendered once. */
export function XmasStyles() {
  return (
    <style>{`
      @keyframes xmasA { 0%, 100% { opacity: 1 } 50% { opacity: .25 } }
      @keyframes xmasB { 0%, 100% { opacity: .25 } 50% { opacity: 1 } }
      @keyframes xmasStar { 0%, 100% { transform: scale(1); opacity: 1 } 50% { transform: scale(.82); opacity: .8 } }
      @keyframes xmasBob { 0%, 100% { transform: translateY(0) } 50% { transform: translateY(-2px) } }
      @keyframes xmasWave { 0%, 100% { transform: rotate(-10deg) } 50% { transform: rotate(28deg) } }
      @keyframes xmasSleigh {
        0% { transform: translate(-260px, 120px) }
        18% { transform: translate(2000px, -40px) }
        100% { transform: translate(2000px, -40px) }
      }
      @keyframes xmasLegs { 0%, 100% { transform: rotate(-12deg) } 50% { transform: rotate(14deg) } }
      @media (prefers-reduced-motion: reduce) {
        .xmas-anim, .xmas-anim * { animation: none !important; }
      }
    `}</style>
  );
}

/** A sagging string of lights through the given points, drawn as little swags between them. */
function LightString({ pts, sag = 5, per = 3, size = 3.2 }: { pts: [number, number][]; sag?: number; per?: number; size?: number }) {
  let wire = "";
  const bulbs: { x: number; y: number; c: string; g: number }[] = [];
  let n = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2 + sag * 2;
    wire += `${i === 0 ? `M${x0} ${y0}` : ""} Q${cx} ${cy} ${x1} ${y1} `;
    for (let k = 0; k < per; k++) {
      const t = (k + 0.5) / per;
      const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
      const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
      bulbs.push({ x, y: y + size * 0.7, c: BULBS[n % BULBS.length], g: n % 2 });
      n++;
    }
  }
  return (
    <>
      <path d={wire} fill="none" stroke="#1d2a1d" strokeWidth={0.9} strokeOpacity={0.85} />
      {[0, 1].map((g) => (
        <g key={g} className="xmas-anim" style={{ animation: `${g ? "xmasB" : "xmasA"} 1.6s ease-in-out infinite` }}>
          {bulbs
            .filter((b) => b.g === g)
            .map((b, i) => (
              <g key={i}>
                <circle cx={b.x} cy={b.y} r={size * 2} fill={b.c} opacity={0.28} />
                <ellipse cx={b.x} cy={b.y} rx={size * 0.75} ry={size} fill={b.c} />
                <circle cx={b.x - size * 0.25} cy={b.y - size * 0.35} r={size * 0.3} fill="#fff" opacity={0.75} />
              </g>
            ))}
        </g>
      ))}
    </>
  );
}

/** The top edge of a building's picture, smoothed so thin bits (water tanks, chimneys) don't count. */
function roofline(art: string): [number, number][] {
  const edge = XMAS_SHAPES[art]?.edge;
  if (!edge) return [];
  const pts = edge.filter((p): p is [number, number] => !!p).slice(1, -1);
  return pts.map(([x], i) => {
    const near = pts.slice(Math.max(0, i - 2), i + 3).map((p) => p[1]).sort((a, b) => a - b);
    return [x, near[Math.floor(near.length / 2)]];
  });
}

/** Christmas decorations on one place: lights along the roofs, or baubles if it's a tree. */
export function SpotLights({ spot, night }: { spot: Spot; night: boolean }) {
  const { ix, iy, iw, ih } = spot;
  if (spot.art === "tree") return <TreeLights x={ix} y={iy} w={iw} h={ih} night={night} />;
  const line = roofline(spot.art);
  if (!line.length) return null;
  // Every few points of the outline becomes a hook; the string sags between hooks.
  const hooks = line.filter((_, i) => i % 3 === 0 || i === line.length - 1).map(([x, y]): [number, number] => [ix + x * iw, iy + y * ih + 3]);
  return (
    <svg
      className="pointer-events-none absolute left-0 top-0 overflow-visible"
      width={spot.w}
      height={spot.h}
      aria-hidden
      style={fade(night)}
    >
      <LightString pts={hooks} sag={3} per={4} size={4.2} />
    </svg>
  );
}

/** Baubles, a twinkling string and a gold star on a tree picture. */
export function TreeLights({ x, y, w, h, night }: { x: number; y: number; w: number; h: number; night: boolean }) {
  const shape = XMAS_SHAPES.tree;
  const pts = shape.pts ?? [];
  const [tx, ty] = shape.top ?? [0.5, 0];
  const r = Math.max(2, w * 0.045);
  const star = Math.max(7, w * 0.2);
  return (
    <svg className="pointer-events-none absolute left-0 top-0 overflow-visible" width={1} height={1} aria-hidden style={fade(night)}>
      {[0, 1].map((g) => (
        <g key={g} className="xmas-anim" style={{ animation: `${g ? "xmasB" : "xmasA"} 2s ease-in-out infinite` }}>
          {pts
            .filter((_, i) => i % 2 === g)
            .map(([px, py], i) => {
              const c = BULBS[(i * 2 + g) % BULBS.length];
              return (
                <g key={i}>
                  <circle cx={x + px * w} cy={y + py * h} r={r * 2.2} fill={c} opacity={0.3} />
                  <circle cx={x + px * w} cy={y + py * h} r={r} fill={c} />
                </g>
              );
            })}
        </g>
      ))}
      <g
        className="xmas-anim"
        style={{ transformOrigin: `${x + tx * w}px ${y + ty * h}px`, transformBox: "view-box", animation: "xmasStar 2.4s ease-in-out infinite" }}
      >
        <circle cx={x + tx * w} cy={y + ty * h} r={star * 0.9} fill="#ffe58a" opacity={0.3} />
        <path d={starPath(x + tx * w, y + ty * h, star / 2, star / 4.6)} fill="#ffd23f" stroke="#e0a400" strokeWidth={0.6} />
      </g>
    </svg>
  );
}

function starPath(cx: number, cy: number, R: number, r: number) {
  let d = "";
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r : R;
    d += `${i ? "L" : "M"}${(cx + Math.cos(a) * rr).toFixed(2)} ${(cy + Math.sin(a) * rr).toFixed(2)} `;
  }
  return d + "Z";
}

// ── The big town Christmas tree, with presents round it ────────────────────
/** Where the town tree stands: the open square between the lake and Mesa (world pixels). */
const TOWN_TREE = { x: 1010, y: 1075, w: 170, h: 250 };

export function TownTree({ night }: { night: boolean }) {
  const { x, y, w, h } = TOWN_TREE;
  // Tiers of the tree, top to bottom: [half width at the bottom, top y, bottom y] in a 170×250 box.
  const tiers: [number, number, number][] = [
    [34, 26, 82],
    [50, 58, 126],
    [66, 100, 172],
    [80, 142, 212],
  ];
  const baubles: [number, number, string][] = [
    [70, 70, "#ff4d4d"], [98, 76, "#5ab8ff"], [62, 112, "#ffd23f"], [108, 118, "#ff7ad9"], [84, 100, "#4de37a"],
    [48, 156, "#5ab8ff"], [80, 150, "#ff4d4d"], [120, 160, "#ffd23f"], [40, 198, "#ff9f3f"], [70, 194, "#ff7ad9"],
    [104, 200, "#5ab8ff"], [134, 196, "#ff4d4d"],
  ];
  // Presents: [x, width, height, box colour, ribbon colour]
  const gifts: [number, number, number, string, string][] = [
    [6, 30, 24, "#e8433a", "#ffd23f"],
    [34, 22, 30, "#3f8cff", "#ffffff"],
    [118, 26, 28, "#ffd23f", "#e8433a"],
    [142, 24, 20, "#3fbf6a", "#ffffff"],
    [56, 26, 18, "#c25bff", "#ffd23f"],
    [92, 30, 20, "#ff8fb1", "#3f8cff"],
  ];
  return (
    <div className="pointer-events-none absolute" style={{ left: x - w / 2, top: y - h, width: w, height: h, ...billboard, ...fade(night) }}>
      <svg viewBox="0 0 170 250" width={w} height={h} aria-hidden className="xmas-anim absolute inset-0 overflow-visible">
        {/* a warm glow on the ground */}
        <ellipse cx={85} cy={236} rx={95} ry={16} fill="#ffd98a" opacity={0.22} />
        {/* trunk */}
        <rect x={76} y={206} width={18} height={28} rx={3} fill="#6b3f22" />
        {/* tiers, back to front, with a lighter edge on the left */}
        {tiers.map(([hw, t, b], i) => (
          <g key={i}>
            <path d={`M85 ${t} Q${85 - hw * 0.5} ${(t + b) / 2} ${85 - hw} ${b} Q85 ${b + 9} ${85 + hw} ${b} Q${85 + hw * 0.5} ${(t + b) / 2} 85 ${t} Z`} fill="#1e6b3c" />
            <path d={`M85 ${t} Q${85 - hw * 0.5} ${(t + b) / 2} ${85 - hw} ${b} Q${85 - hw * 0.4} ${b + 6} 85 ${b + 6} Q80 ${(t + b) / 2} 85 ${t} Z`} fill="#2f8f52" />
          </g>
        ))}
        {/* golden garlands swooping round */}
        {[
          "M58 92 Q85 108 112 88",
          "M44 136 Q85 158 128 130",
          "M30 180 Q85 206 142 174",
        ].map((d, i) => (
          <path key={i} d={d} fill="none" stroke="#ffd23f" strokeWidth={2.4} strokeLinecap="round" opacity={0.9} />
        ))}
        {/* baubles, twinkling in two groups */}
        {[0, 1].map((g) => (
          <g key={g} style={{ animation: `${g ? "xmasB" : "xmasA"} 1.8s ease-in-out infinite` }}>
            {baubles
              .filter((_, i) => i % 2 === g)
              .map(([bx, by, c], i) => (
                <g key={i}>
                  <circle cx={bx} cy={by} r={9} fill={c} opacity={0.3} />
                  <circle cx={bx} cy={by} r={4.6} fill={c} />
                  <circle cx={bx - 1.5} cy={by - 1.6} r={1.4} fill="#fff" opacity={0.8} />
                </g>
              ))}
          </g>
        ))}
        {/* the star on top */}
        <g style={{ transformOrigin: "85px 22px", animation: "xmasStar 2.4s ease-in-out infinite" }}>
          <circle cx={85} cy={22} r={22} fill="#ffe58a" opacity={0.3} />
          <path d={starPath(85, 22, 16, 7)} fill="#ffd23f" stroke="#e0a400" strokeWidth={1.2} strokeLinejoin="round" />
        </g>
        {/* presents round the trunk */}
        {gifts.map(([gx, gw, gh, box, rib], i) => (
          <g key={i}>
            <rect x={gx} y={240 - gh} width={gw} height={gh} rx={2} fill={box} />
            <rect x={gx + gw * 0.62} y={240 - gh} width={gw * 0.38} height={gh} rx={2} fill="#000" opacity={0.13} />
            <rect x={gx + gw / 2 - 2} y={240 - gh} width={4} height={gh} fill={rib} />
            <rect x={gx} y={240 - gh * 0.62} width={gw} height={3.5} fill={rib} />
            <path d={`M${gx + gw / 2} ${240 - gh} q-7 -8 -9 -1 q3 4 9 1 q7 -8 9 -1 q-3 4 -9 1`} fill={rib} />
          </g>
        ))}
      </svg>
    </div>
  );
}

// ── Santa, on the roof of the little house by the chimney ──────────────────
function SantaFigure() {
  return (
    <svg viewBox="0 0 40 52" width="100%" height="100%" aria-hidden className="overflow-visible">
      {/* sack */}
      <path d="M27 30 Q38 26 38 40 Q38 48 30 48 Q24 48 24 40 Z" fill="#9a6a3a" />
      <path d="M28 30 Q30 27 33 29" stroke="#6b4423" strokeWidth={1.5} fill="none" />
      {/* boots */}
      <rect x={9} y={45} width={8} height={6} rx={2} fill="#1c1c1c" />
      <rect x={19} y={45} width={8} height={6} rx={2} fill="#1c1c1c" />
      {/* body */}
      <path d="M8 24 Q8 18 18 18 Q28 18 28 24 L29 45 L7 45 Z" fill="#d7262b" />
      <rect x={7} y={35} width={22} height={4} fill="#1c1c1c" />
      <rect x={15.5} y={34.5} width={5} height={5} rx={0.8} fill="none" stroke="#ffd23f" strokeWidth={1.3} />
      <rect x={16.5} y={18} width={3} height={27} fill="#fff" opacity={0.95} />
      <rect x={6} y={43} width={24} height={3} rx={1.5} fill="#fff" />
      {/* arm holding the sack */}
      <path d="M26 22 Q31 25 29 31" stroke="#d7262b" strokeWidth={4.5} strokeLinecap="round" fill="none" />
      <circle cx={29} cy={31} r={2.4} fill="#1c1c1c" />
      {/* waving arm */}
      <g style={{ transformOrigin: "9px 22px", animation: "xmasWave 1.2s ease-in-out infinite" }}>
        <path d="M9 22 Q3 18 3 11" stroke="#d7262b" strokeWidth={4.5} strokeLinecap="round" fill="none" />
        <circle cx={3} cy={10} r={2.6} fill="#1c1c1c" />
      </g>
      {/* head */}
      <circle cx={18} cy={12} r={6.5} fill="#f4c7a1" />
      <path d="M11 13 Q11 23 18 24 Q25 23 25 13 Q22 16 18 16 Q14 16 11 13 Z" fill="#fff" />
      <ellipse cx={18} cy={15} rx={3.4} ry={1.4} fill="#fff" />
      <circle cx={18} cy={13.4} r={1.4} fill="#e88c78" />
      <circle cx={15.6} cy={11} r={0.9} fill="#1c1c1c" />
      <circle cx={20.4} cy={11} r={0.9} fill="#1c1c1c" />
      {/* hat */}
      <path d="M11 8 Q14 0 22 1 Q28 2 30 8 L26 6 Q24 5 25 8 Z" fill="#d7262b" />
      <rect x={10.5} y={6.6} width={15} height={3.4} rx={1.7} fill="#fff" />
      <circle cx={30} cy={8.5} r={2.3} fill="#fff" />
    </svg>
  );
}

/** Santa standing on the ridge of a house with his sack, waving. */
export function RoofSanta({ spot, night }: { spot: Spot; night: boolean }) {
  const { ix, iy, iw, ih } = spot;
  const w = 36;
  const h = 47;
  // On the left end of the ridge, clear of the place's number badge in the middle.
  const fx = ix + iw * 0.25;
  const fy = iy + ih * 0.095;
  return (
    <div className="xmas-anim pointer-events-none absolute" style={{ left: fx - w / 2, top: fy - h, width: w, height: h, ...fade(night) }}>
      <div style={{ width: "100%", height: "100%", animation: "xmasBob 1.6s ease-in-out infinite" }}>
        <SantaFigure />
      </div>
    </div>
  );
}

// ── Santa's sleigh, flying across the night sky now and then ───────────────
export function SantaSleigh({ night }: { night: boolean }) {
  if (!night) return null;
  const deer = (dx: number, delay: number) => (
    <g key={dx} transform={`translate(${dx} 0)`}>
      <ellipse cx={0} cy={0} rx={9} ry={4.2} fill="#8a5a33" />
      <path d="M7 -2 L11 -8 L14 -7 L11 -1 Z" fill="#8a5a33" />
      <path d="M11 -8 L9 -14 M11 -8 L14 -13 M10 -11 L7 -13" stroke="#5a3a1c" strokeWidth={1.2} />
      <g style={{ transformOrigin: `${dx}px 2px`, transformBox: "view-box", animation: `xmasLegs .35s ease-in-out ${delay}s infinite` }}>
        <path d="M-6 3 L-9 9 M-3 3 L-4 9 M4 3 L6 9 M6 3 L9 8" stroke="#5a3a1c" strokeWidth={1.4} strokeLinecap="round" />
      </g>
      {dx === 0 && <circle cx={14} cy={-5} r={2} fill="#ff4d4d" style={{ filter: "drop-shadow(0 0 3px #ff4d4d)" }} />}
    </g>
  );
  return (
    <div className="xmas-anim pointer-events-none absolute left-0 top-[60px]" style={{ animation: "xmasSleigh 28s linear 3s infinite", transform: "translate(-260px, 120px)" }}>
      <svg width={220} height={60} viewBox="-10 -30 220 60" aria-hidden className="overflow-visible" style={{ transform: "rotate(-5deg)" }}>
        {/* reins */}
        <path d="M150 -2 Q120 -8 96 -3 Q70 2 44 -3 Q26 -7 10 -3" stroke="#e8d8a8" strokeWidth={0.9} fill="none" />
        {deer(0, 0)}
        {deer(36, 0.12)}
        {deer(72, 0.24)}
        {/* sleigh */}
        <path d="M130 -6 L168 -6 Q176 -6 176 4 L176 8 L128 8 Q124 8 124 2 Z" fill="#d7262b" />
        <path d="M120 14 L178 14 Q186 14 186 6" stroke="#ffd23f" strokeWidth={2} fill="none" strokeLinecap="round" />
        <path d="M134 8 L132 14 M168 8 L170 14" stroke="#ffd23f" strokeWidth={1.6} />
        {/* Santa in it, with his sack */}
        <circle cx={166} cy={-12} r={7} fill="#9a6a3a" />
        <rect x={140} y={-16} width={14} height={12} rx={4} fill="#d7262b" />
        <circle cx={147} cy={-21} r={5} fill="#f4c7a1" />
        <path d="M142 -20 Q147 -12 152 -20" fill="#fff" />
        <path d="M142 -24 Q147 -32 154 -26 L158 -27" stroke="#d7262b" strokeWidth={4} strokeLinecap="round" fill="none" />
        <circle cx={159} cy={-27} r={1.8} fill="#fff" />
        {/* a trail of sparkles */}
        {[0, 1, 2, 3, 4].map((i) => (
          <circle key={i} cx={192 + i * 9} cy={6 + (i % 2) * 4} r={1.6 - i * 0.2} fill="#fff6c8" opacity={0.9 - i * 0.16} />
        ))}
      </svg>
    </div>
  );
}
