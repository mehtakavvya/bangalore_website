// The auto's route: the road network as drawn on the ground in Figma ("Roads (all
// connected)"), turned into a graph whose corners are the places' front doors. The auto
// goes from place to place in trip order, always taking the shortest way along the roads.

import { ITEMS, type Spot } from "./islandLayout";

/** Road centre-lines from Figma, in that layer's coordinates (offset below). */
const ROAD_D =
  "M 692 537 C 667 417 626 302 569 193 C 409 157 248 143 85 152 C 81 289 97 423 132 555 C 107 634 94 715 93 798 M 692 537 C 784 543 875 537 966 518 M 692 537 C 801 641 922 728 1055 798 M 966 518 C 1056 518 1144 530 1231 555 M 966 518 C 982 615 1012 709 1055 798 M 1231 555 C 1161 628 1102 709 1055 798 M 1231 555 C 1339 616 1438 691 1525 780 M 1055 798 C 1062 876 1059 954 1045 1031 M 1055 798 C 1212 814 1369 808 1525 780 M 1045 1031 C 1055 1102 1074 1170 1104 1236 M 1045 1031 C 1146 1017 1247 1017 1348 1031 M 1045 1031 C 968 1127 879 1211 779 1283 M 1104 1236 C 993 1237 885 1252 779 1283 M 1104 1236 C 1176 1156 1257 1088 1348 1031 M 1104 1236 C 1225 1273 1339 1325 1446 1394 C 1460 1339 1467 1284 1466 1227 C 1417 1167 1378 1102 1348 1031 M 1348 1031 C 1419 956 1478 872 1525 780 M 779 1283 C 694 1320 606 1345 515 1357 M 515 1357 C 426 1300 331 1257 231 1227 M 515 1357 C 350 1344 187 1353 25 1386 M 231 1227 C 240 1156 260 1087 289 1021 M 231 1227 C 155 1270 86 1323 25 1386 M 231 1227 C 165 1148 90 1079 5 1021 M 289 1021 C 194 1034 99 1034 5 1021 M 289 1021 C 213 956 148 881 93 798 M 25 1386 C 1 1265 -6 1144 5 1021 M 5 1021 C 44 951 74 876 93 798";
const OFF = [285, 200];

type P = [number, number];
type Seg = { a: number; b: number; pts: P[] }; // pts sampled from node a to node b

const bez = (p0: P, p1: P, p2: P, p3: P, t: number): P => {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
};

const nodes: P[] = [];
const nodeAt = (p: P) => {
  const i = nodes.findIndex((n) => Math.hypot(n[0] - p[0], n[1] - p[1]) < 4);
  if (i >= 0) return i;
  nodes.push(p);
  return nodes.length - 1;
};

const segs: Seg[] = [];
{
  const tok = ROAD_D.split(/\s+/);
  let cur: P = [0, 0];
  for (let i = 0; i < tok.length; ) {
    const c = tok[i++];
    const num = () => +tok[i++];
    if (c === "M") cur = [num() + OFF[0], num() + OFF[1]];
    else if (c === "C") {
      const p1: P = [num() + OFF[0], num() + OFF[1]];
      const p2: P = [num() + OFF[0], num() + OFF[1]];
      const p3: P = [num() + OFF[0], num() + OFF[1]];
      const pts: P[] = [];
      for (let k = 0; k <= 24; k++) pts.push(bez(cur, p1, p2, p3, k / 24));
      segs.push({ a: nodeAt(cur), b: nodeAt(p3), pts });
      cur = p3;
    }
  }
}

const lenOf = (pts: P[]) => pts.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);

/** Shortest road path between two corners, as one list of points. */
function path(from: number, to: number): P[] {
  const dist = nodes.map(() => Infinity);
  const prev: (null | { seg: Seg; fwd: boolean })[] = nodes.map(() => null);
  const done = new Set<number>();
  dist[from] = 0;
  while (done.size < nodes.length) {
    let u = -1;
    for (let i = 0; i < nodes.length; i++) if (!done.has(i) && (u < 0 || dist[i] < dist[u])) u = i;
    if (u < 0 || dist[u] === Infinity || u === to) break;
    done.add(u);
    for (const s of segs) {
      const fwd = s.a === u;
      if (!fwd && s.b !== u) continue;
      const v = fwd ? s.b : s.a;
      const d = dist[u] + lenOf(s.pts);
      if (d < dist[v]) {
        dist[v] = d;
        prev[v] = { seg: s, fwd };
      }
    }
  }
  const parts: P[][] = [];
  for (let v = to; v !== from; ) {
    const p = prev[v];
    if (!p) return [nodes[from], nodes[to]];
    parts.unshift(p.fwd ? p.seg.pts : [...p.seg.pts].reverse());
    v = p.fwd ? p.seg.a : p.seg.b;
  }
  return parts.flatMap((pts, i) => (i ? pts.slice(1) : pts));
}

/** Each place's front door: the road corner nearest the bottom middle of its picture. */
const spots = ITEMS.filter((it): it is Spot => it.kind === "spot");
const doorOf = (num: number) => {
  const s = spots.find((x) => x.num === num)!;
  const bx = s.x + s.w / 2;
  const by = s.y + s.h;
  let best = 0;
  nodes.forEach((n, i) => {
    if (Math.hypot(n[0] - bx, n[1] - by) < Math.hypot(nodes[best][0] - bx, nodes[best][1] - by)) best = i;
  });
  return best;
};

/** One leg of the ride: from the previous place to place `num`. */
export type Leg = { num: number; pts: P[]; cum: number[]; len: number };

/** The whole loop, in trip order (1 → 20, then back to 1); the airport is off the island. */
export const RIDE: Leg[] = (() => {
  const order = spots.map((s) => s.num).sort((a, b) => a - b);
  return order.map((num, i) => {
    const from = doorOf(order[(i - 1 + order.length) % order.length]);
    const pts = path(from, doorOf(num));
    const cum = [0];
    for (let k = 1; k < pts.length; k++) cum.push(cum[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
    return { num, pts, cum, len: cum[cum.length - 1] };
  });
})();
