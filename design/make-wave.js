// Makes the waving frames of the home-screen caricature from public/images/pose-center.png.
// The art is untouched except the bag arm: the arm that held the bag strap is lifted out, the
// strap, shirt and bag top behind it are filled back in, and a raised, waving arm is painted in
// the same pixel style (5px cells, same outline, skin and shading colours).
//
// Run: node design/make-wave.js   ->  public/images/wave/wave-a.png, wave-b.png

const sharp = require("sharp");
const path = require("path");
const fs = require("fs");

const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "public/images/pose-center.png");
const OUT = path.join(ROOT, "public/images/wave");
const CELL = 5;

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const C = {
  outline: hex("#7a2612"),
  skin: hex("#e59452"),
  skinLight: hex("#f0a96a"),
  skinShade: hex("#c56538"),
  strap: hex("#f1b09d"),
  strapShade: hex("#d98a7c"),
  strapLine: hex("#783533"),
  bag: hex("#eda894"),
  bagShade: hex("#d98a7c"),
  shirt: hex("#f7efe2"),
  shirtShade: hex("#d6c8bb"),
};

// --- geometry helpers ---------------------------------------------------------
const segDist = (px, py, ax, ay, bx, by) => {
  const vx = bx - ax, vy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy)));
  const cx = ax + t * vx, cy = ay + t * vy;
  // signed side: + on the right of the direction a->b (screen coords)
  const side = Math.sign(vx * (py - ay) - vy * (px - ax));
  return { d: Math.hypot(px - cx, py - cy), side, t };
};
const inPoly = (x, y, pts) => {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

async function main() {
  const { data, info } = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const at = (x, y) => (y * W + x) * 4;

  // 1. Lift out the old bag arm (skin and its outline) inside the box around it.
  const base = Buffer.from(data);
  const BOX = { x0: 160, x1: 268, y0: 402, y1: 506 };
  for (let y = BOX.y0; y <= BOX.y1; y++)
    for (let x = BOX.x0; x <= BOX.x1; x++) {
      const i = at(x, y);
      const [r, g, b, a] = [base[i], base[i + 1], base[i + 2], base[i + 3]];
      if (!a) continue;
      const skin = r > 170 && g > 70 && g < 190 && b < 130 && r - b > 80;
      const line = r > 85 && r < 175 && g < 85 && b < 75;
      if (skin || line) base[i + 3] = 0;
    }

  // Paint helpers work on whole 5px cells, so new pixels sit on the art's pixel grid.
  const fillCell = (buf, cx, cy, col, onlyEmpty = false) => {
    for (let y = cy; y < cy + CELL; y++)
      for (let x = cx; x < cx + CELL; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const i = at(x, y);
        if (onlyEmpty && buf[i + 3] > 0) continue;
        buf[i] = col[0]; buf[i + 1] = col[1]; buf[i + 2] = col[2]; buf[i + 3] = 255;
      }
  };
  const cells = (x0, y0, x1, y1, fn) => {
    for (let cy = Math.floor(y0 / CELL) * CELL; cy <= y1; cy += CELL)
      for (let cx = Math.floor(x0 / CELL) * CELL; cx <= x1; cx += CELL) fn(cx, cy, cx + CELL / 2, cy + CELL / 2);
  };

  // 2. Fill back what the arm used to cover.
  // Bag top: pink body with a dark rim, under where the forearm rested.
  const bagTop = [[170, 486], [246, 486], [246, 508], [168, 508]];
  cells(165, 484, 248, 508, (cx, cy, mx, my) => {
    if (!inPoly(mx, my, bagTop)) return;
    const col = my < 491 ? C.outline : mx < 182 ? C.bagShade : C.bag;
    fillCell(base, cx, cy, col, true);
  });
  // Shirt to the right of the strap.
  const shirt = [[246, 404], [272, 404], [272, 486], [238, 486]];
  cells(236, 402, 272, 488, (cx, cy, mx, my) => {
    if (!inPoly(mx, my, shirt)) return;
    const i = at(cx + 2, cy + 2);
    const clean = base[i + 3] === 255 && base[i] > 200 && base[i + 1] > 190 && base[i + 2] > 175;
    if (!clean) fillCell(base, cx, cy, my > 452 ? C.shirtShade : C.shirt);
  });
  // The strap itself, from the shoulder down to the bag.
  const strapL = [236, 398, 221, 500], strapR = [253, 398, 243, 500];
  cells(214, 396, 258, 504, (cx, cy, mx, my) => {
    const t = (my - 398) / (500 - 398);
    if (t < 0 || t > 1) return;
    const l = strapL[0] + (strapL[2] - strapL[0]) * t;
    const r = strapR[0] + (strapR[2] - strapR[0]) * t;
    if (mx < l || mx > r) return;
    const col = mx < l + CELL || mx > r - CELL ? C.strapLine : mx < l + 2 * CELL ? C.strapShade : C.strap;
    fillCell(base, cx, cy, col);
  });

  // 3. The waving arm, drawn on its own layer and placed under the art, so the hair and sleeve
  // at the shoulder stay on top of it.
  const shoulder = [214, 414], elbow = [152, 452];
  const frames = {
    a: { wrist: [128, 366] }, // hand leaning out
    b: { wrist: [164, 360] }, // hand leaning in
  };

  fs.mkdirSync(OUT, { recursive: true });
  for (const [name, f] of Object.entries(frames)) {
    const arm = Buffer.alloc(W * H * 4);
    const [ex, ey] = elbow, [wx, wy] = f.wrist, [sx, sy] = shoulder;
    // Direction along the forearm, for the hand.
    const len = Math.hypot(wx - ex, wy - ey);
    const ux = (wx - ex) / len, uy = (wy - ey) / len; // towards the fingers
    const nx = -uy, ny = ux; // across the hand, towards the thumb

    // Open hand, palm to the viewer, drawn on a 5px grid in the hand's own frame.
    // Rows go from the wrist (0) to the fingertips; column 4 is the middle; the thumb is on the right.
    // o = outline, x = skin, s = shade, l = light
    const HAND = [
      "..oxxxo..",
      ".oxxsxxo.",
      "oxxxxxxxo",
      "oxlxxxxxxo",
      "oxlxxxxxoxo",
      "oxxxxxxxoxo",
      "oxoxoxoxo.o",
      "oxoxoxoxo",
      "oxoxoxoxo",
      ".o.o.o.o.",
    ];
    const handAt = (mx, my) => {
      const dx = mx - wx, dy = my - wy;
      const row = Math.round((dx * ux + dy * uy) / CELL);
      const col = Math.round((dx * nx + dy * ny) / CELL) + 4;
      const line = HAND[row];
      return line ? line[col] : undefined;
    };
    const limb = (mx, my, pad) => {
      const up = segDist(mx, my, sx, sy, ex, ey);
      const fo = segDist(mx, my, ex, ey, wx, wy);
      return {
        hit: up.d < 13 + pad || fo.d < 12 + pad,
        shade: (up.d > 8.5 && up.side > 0) || (fo.d > 7.5 && fo.side > 0),
        light: (fo.d < 8 && fo.d > 3 && fo.side < 0) || (up.d < 9 && up.d > 4 && up.side < 0),
      };
    };

    cells(70, 280, 250, 490, (cx, cy, mx, my) => {
      if (limb(mx, my, CELL).hit) fillCell(arm, cx, cy, C.outline);
    });
    cells(70, 280, 250, 490, (cx, cy, mx, my) => {
      const l = limb(mx, my, 0);
      if (l.hit) fillCell(arm, cx, cy, l.shade ? C.skinShade : l.light ? C.skinLight : C.skin);
      const h = handAt(mx, my);
      if (h === "o") fillCell(arm, cx, cy, C.outline);
      else if (h === "x") fillCell(arm, cx, cy, C.skin);
      else if (h === "s") fillCell(arm, cx, cy, C.skinShade);
      else if (h === "l") fillCell(arm, cx, cy, C.skinLight);
    });

    await sharp(arm, { raw: { width: W, height: H, channels: 4 } })
      .composite([{ input: base, raw: { width: W, height: H, channels: 4 } }])
      .png()
      .toFile(path.join(OUT, `wave-${name}.png`));
    console.log("wrote", `wave-${name}.png`);
  }
}

main();
