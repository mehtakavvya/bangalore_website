// Paints the pixel-art base map, one canvas pixel per map cell (about 50 m), in the style of a
// hand-made city map: pink city blocks between cream streets, green parks, blue lakes, and the
// real main roads and metro lines of south and central Bangalore drawn on top.

import { GRID, toCell } from "./trip";

const C = {
  street: "#f8e7c6",
  block: "#f3a497",
  blockAlt: "#f0998b",
  grain: "#e4867a",
  park: "#5aa04a",
  parkDark: "#3f7d33",
  water: "#2f5fd0",
  waterLine: "#5f86e6",
  road: "#fff6e6",
  roadEdge: "#e9cfa3",
  metroGreen: "#2d9b4c",
  metroPurple: "#7b3fb8",
  metroYellow: "#e0a800",
  runway: "#8c8aa0",
};

// A small seeded random generator, so the map looks the same on every visit.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

type LL = [number, number];

// Main roads, traced through real coordinates (lat, lon).
const ROADS: LL[][] = [
  // Bannerghatta Road
  [[12.865, 77.6], [12.885, 77.6], [12.905, 77.6], [12.92, 77.598], [12.935, 77.597], [12.95, 77.594], [12.958, 77.59]],
  // Outer Ring Road
  [[12.915, 77.545], [12.91, 77.565], [12.907, 77.585], [12.912, 77.6], [12.915, 77.612], [12.917, 77.623], [12.918, 77.635], [12.922, 77.65], [12.928, 77.665], [12.935, 77.68]],
  // Hosur Road
  [[12.885, 77.65], [12.905, 77.632], [12.917, 77.623], [12.93, 77.616], [12.943, 77.61], [12.955, 77.605], [12.966, 77.6], [12.975, 77.598]],
  // Kanakapura Road / Jayanagar
  [[12.87, 77.565], [12.905, 77.572], [12.93, 77.578], [12.95, 77.578], [12.965, 77.578], [12.99, 77.575]],
  // MG Road
  [[12.975, 77.585], [12.975, 77.598], [12.974, 77.612], [12.972, 77.625], [12.975, 77.68]],
  // Sarjapur Road
  [[12.935, 77.625], [12.925, 77.645], [12.915, 77.665], [12.905, 77.68]],
  // Inner Ring Road
  [[12.917, 77.623], [12.938, 77.628], [12.955, 77.64], [12.975, 77.645], [13.0, 77.645]],
  // HSR 27th Main
  [[12.925, 77.64], [12.912, 77.645], [12.895, 77.65]],
  // To the airport (north, off the map)
  [[12.975, 77.598], [12.99, 77.6], [13.0, 77.605]],
];

// Metro lines.
const METRO: { color: string; stops: LL[] }[] = [
  {
    color: C.metroGreen,
    stops: [[13.0, 77.572], [12.951, 77.573], [12.938, 77.58], [12.929, 77.58], [12.921, 77.58], [12.915, 77.573], [12.907, 77.573], [12.896, 77.57], [12.875, 77.565]],
  },
  { color: C.metroPurple, stops: [[12.981, 77.545], [12.978, 77.573], [12.981, 77.597], [12.975, 77.607], [12.973, 77.617], [12.978, 77.64], [12.985, 77.68]] },
  { color: C.metroYellow, stops: [[12.921, 77.58], [12.917, 77.599], [12.914, 77.61], [12.917, 77.622], [12.905, 77.632], [12.885, 77.65]] },
];

const LAKES: { lat: number; lon: number; rx: number; ry: number }[] = [
  { lat: 12.9095, lon: 77.616, rx: 9, ry: 7 }, // Madiwala Lake
  { lat: 12.923, lon: 77.6435, rx: 5, ry: 4 }, // Agara Lake
  { lat: 12.8775, lon: 77.6095, rx: 6, ry: 5 }, // Hulimavu Lake
  { lat: 12.982, lon: 77.62, rx: 6, ry: 5 }, // Ulsoor Lake
  { lat: 12.9475, lon: 77.585, rx: 3, ry: 2 }, // Lalbagh lake
  { lat: 12.895, lon: 77.672, rx: 7, ry: 5 }, // Agara–Bellandur side
];

const PARKS: { n: number; s: number; w: number; e: number }[] = [
  { n: 12.984, s: 12.968, w: 77.588, e: 77.6 }, // Cubbon Park
  { n: 12.955, s: 12.942, w: 77.58, e: 77.592 }, // Lalbagh
];

export function drawBase(ctx: CanvasRenderingContext2D) {
  const rand = rng(20261204);
  const N = GRID;
  ctx.imageSmoothingEnabled = false;

  // Streets everywhere, then blocks in between.
  ctx.fillStyle = C.street;
  ctx.fillRect(0, 0, N, N);

  const cuts = (start: number) => {
    const xs: number[] = [];
    let p = start;
    while (p < N) {
      xs.push(p);
      p += 7 + Math.floor(rand() * 7);
    }
    return xs;
  };
  const cols = cuts(2);
  const rows = cuts(3);
  for (let i = 0; i < cols.length; i++) {
    for (let j = 0; j < rows.length; j++) {
      const x0 = cols[i] + 1;
      const y0 = rows[j] + 1;
      // Sometimes join a block with its neighbour, so the grid feels less regular.
      const x1 = (rand() < 0.22 && cols[i + 2] ? cols[i + 2] : cols[i + 1] ?? N) - 1;
      const y1 = (rand() < 0.18 && rows[j + 2] ? rows[j + 2] : rows[j + 1] ?? N) - 1;
      ctx.fillStyle = rand() < 0.5 ? C.block : C.blockAlt;
      // Slightly ragged corners.
      ctx.fillRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1);
      if (rand() < 0.35) {
        ctx.fillStyle = C.street;
        ctx.fillRect(x0, y0, 1, 1);
      }
    }
  }

  // Paper grain on the blocks.
  ctx.fillStyle = C.grain;
  for (let i = 0; i < N * N * 0.035; i++) {
    const x = Math.floor(rand() * N);
    const y = Math.floor(rand() * N);
    const d = ctx.getImageData(x, y, 1, 1).data;
    if (d[0] > 230 && d[1] < 180) ctx.fillRect(x, y, 1, 1);
  }

  // Parks, with little pixel trees.
  for (const p of PARKS) {
    const a = toCell(p.n, p.w);
    const b = toCell(p.s, p.e);
    ctx.fillStyle = C.park;
    ctx.fillRect(Math.round(a.x), Math.round(a.y), Math.round(b.x - a.x), Math.round(b.y - a.y));
    ctx.fillStyle = C.parkDark;
    for (let i = 0; i < 60; i++) {
      const x = Math.round(a.x + 1 + rand() * (b.x - a.x - 3));
      const y = Math.round(a.y + 1 + rand() * (b.y - a.y - 3));
      ctx.fillRect(x, y, 2, 2);
    }
  }
  // A few small neighbourhood parks.
  for (let i = 0; i < 22; i++) {
    const x = Math.floor(rand() * (N - 8));
    const y = Math.floor(rand() * (N - 8));
    const w = 3 + Math.floor(rand() * 4);
    const h = 3 + Math.floor(rand() * 3);
    ctx.fillStyle = C.park;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = C.parkDark;
    ctx.fillRect(x + 1, y + 1, 1, 1);
  }

  // Lakes, with wavy lines like water.
  for (const l of LAKES) {
    const c = toCell(l.lat, l.lon);
    for (let y = -l.ry; y <= l.ry; y++) {
      for (let x = -l.rx; x <= l.rx; x++) {
        if ((x / l.rx) ** 2 + (y / l.ry) ** 2 <= 1) {
          const px = Math.round(c.x + x);
          const py = Math.round(c.y + y);
          ctx.fillStyle = (py % 3 === 0 && (px + py) % 4 < 2) ? C.waterLine : C.water;
          ctx.fillRect(px, py, 1, 1);
        }
      }
    }
  }

  // Main roads: wide cream streets with a soft edge.
  const line = (pts: LL[], width: number, color: string) => {
    for (let k = 0; k < pts.length - 1; k++) {
      const a = toCell(...pts[k]);
      const b = toCell(...pts[k + 1]);
      const steps = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) * 2);
      ctx.fillStyle = color;
      for (let s = 0; s <= steps; s++) {
        const x = a.x + ((b.x - a.x) * s) / steps;
        const y = a.y + ((b.y - a.y) * s) / steps;
        ctx.fillRect(Math.round(x - width / 2), Math.round(y - width / 2), width, width);
      }
    }
  };
  for (const r of ROADS) line(r, 5, C.roadEdge);
  for (const r of ROADS) line(r, 3, C.road);

  // Metro lines, with a station square at each stop.
  for (const m of METRO) {
    line(m.stops, 2, m.color);
    ctx.fillStyle = "#fff6e6";
    for (const s of m.stops.slice(1, -1)) {
      const c = toCell(...s);
      ctx.fillStyle = m.color;
      ctx.fillRect(Math.round(c.x) - 2, Math.round(c.y) - 2, 4, 4);
      ctx.fillStyle = "#fff6e6";
      ctx.fillRect(Math.round(c.x) - 1, Math.round(c.y) - 1, 2, 2);
    }
  }

  // The airport, in its own corner (not to scale), joined by a dashed road.
  ctx.fillStyle = C.street;
  ctx.fillRect(248, 6, 40, 34);
  ctx.fillStyle = C.roadEdge;
  ctx.strokeStyle = "transparent";
  for (let x = 248; x < 288; x++) {
    ctx.fillRect(x, 6, 1, 1);
    ctx.fillRect(x, 39, 1, 1);
  }
  ctx.fillStyle = C.runway;
  ctx.fillRect(252, 30, 32, 4);
  ctx.fillStyle = "#fff6e6";
  for (let x = 254; x < 282; x += 4) ctx.fillRect(x, 31, 2, 1);
}
