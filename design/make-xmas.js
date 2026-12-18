// Works out where the Christmas lights go on each map building, from the building art itself:
// the outline of its top edge (for string lights along the roofs and signs), and a scatter of
// points inside the tree art (for baubles). Writes app/map/xmasShapes.ts, in 0–1 coordinates
// of each picture, so the lights follow the art at any size.
const sharp = require("sharp");
const fs = require("fs");
const ARTS = ["zoya","mesa","sanjana","calisthenics","jollygunj","ccd","nenapu","phurr","hitw","nexus","streets","babai","lanes","paperpie","park","mezzikki","climbing","pizza","churchst","tree"];
(async () => {
  const out = {};
  for (const a of ARTS) {
    const { data, info } = await sharp(`public/images/map/${a}.webp`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const W = info.width, H = info.height;
    const A = (x, y) => data[(y * W + x) * 4 + 3];
    if (a === "tree") {
      // Points well inside the canopy (opaque all round), spread out.
      const pts = [];
      let top = H;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (A(x, y) > 128) { top = Math.min(top, y); }
      const cand = [];
      for (let y = Math.floor(H * 0.12); y < H * 0.68; y += 2)
        for (let x = 4; x < W - 4; x += 2) {
          const r = Math.round(W * 0.06);
          if ([[0,0],[r,0],[-r,0],[0,r],[0,-r]].every(([dx,dy]) => A(Math.min(W-1,Math.max(0,x+dx)), Math.min(H-1,Math.max(0,y+dy))) > 200)) cand.push([x, y]);
        }
      // farthest-point sampling for an even spread
      let seed = cand[Math.floor(cand.length / 2)];
      pts.push(seed);
      while (pts.length < 9) {
        let best = null, bd = -1;
        for (const c of cand) { const d = Math.min(...pts.map(p => Math.hypot(p[0]-c[0], p[1]-c[1]))); if (d > bd) { bd = d; best = c; } }
        pts.push(best);
      }
      let topX = 0, n = 0;
      for (let x = 0; x < W; x++) if (A(x, top + 1) > 128) { topX += x; n++; }
      out[a] = { top: [+(topX / n / W).toFixed(3), +(top / H).toFixed(3)], pts: pts.map(([x, y]) => [+(x / W).toFixed(3), +(y / H).toFixed(3)]) };
      continue;
    }
    // Top edge: for each column, the first solid pixel.
    const cols = 40;
    const edge = [];
    for (let i = 0; i <= cols; i++) {
      const x = Math.min(W - 1, Math.round((i / cols) * (W - 1)));
      let y = 0;
      while (y < H && A(x, y) < 160) y++;
      edge.push(y >= H ? null : [x / W, y / H]);
    }
    out[a] = { edge: edge.map(p => p && [+p[0].toFixed(3), +p[1].toFixed(3)]) };
  }
  fs.writeFileSync("app/map/xmasShapes.ts",
    "// Made by design/make-xmas.js from the map art: where the Christmas lights sit on each picture (0–1 coordinates).\n" +
    "export const XMAS_SHAPES: Record<string, { edge?: ([number, number] | null)[]; top?: [number, number]; pts?: [number, number][] }> = " +
    JSON.stringify(out) + ";\n");
  console.log(Object.keys(out).length, JSON.stringify(out.mesa).slice(0, 300), JSON.stringify(out.tree));
})();
