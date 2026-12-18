// Cuts my caricature out of the waving video, frame by frame, for the home screen.
//   1. Each frame: the dark starry background and the grey floor shadow are removed.
//   2. The camera's slow zoom is cancelled (smoothed over time, so nothing jitters) and
//      every frame is placed on one fixed transparent canvas, with room for the raised hand.
//   3. Writes the frames plus frames.json (how far left my hand reaches in each frame), which
//      design/make-wave-loop.js uses to build the loop.
// Usage: node design/make-wave-video.js <framesIn> <framesOut>
const sharp = require("sharp");
const fs = require("fs");
const path = require("path");
const [IN, OUT] = process.argv.slice(2);
const OW = 480, OH = 660; // output canvas
const TARGET_H = 600; // head-to-shoe height on the canvas
const FOOT_Y = 640; // where the shoes stand
const ANCHOR_X = 300; // where my shoes + suitcase are centred (right of middle: the hand waves on the left)
fs.mkdirSync(OUT, { recursive: true });

function flood(seedTest, pass, W, H) {
  const N = W * H, seen = new Uint8Array(N), stack = [];
  for (let i = 0; i < N; i++) if (seedTest(i)) stack.push(i);
  while (stack.length) {
    const i = stack.pop();
    if (seen[i] || !pass(i)) continue;
    seen[i] = 1;
    const x = i % W;
    if (x > 0) stack.push(i - 1);
    if (x < W - 1) stack.push(i + 1);
    if (i >= W) stack.push(i - W);
    if (i < N - W) stack.push(i + W);
  }
  return seen;
}

function mask(data, W, H, C) {
  const N = W * H;
  const px = (i) => [data[i * C], data[i * C + 1], data[i * C + 2]];
  // The shoes' shading is the same colour as the floor shadow, so anything within a few
  // pixels of the bright white shoes is protected from being taken as shadow.
  const near = new Uint8Array(N);
  const R = 4;
  for (let i = Math.floor(N * 0.8); i < N; i++) {
    const [r, g, b] = px(i);
    if (0.3 * r + 0.59 * g + 0.11 * b < 226) continue;
    const x0 = i % W, y0 = (i / W) | 0;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const x = x0 + dx, y = y0 + dy;
      if (x >= 0 && x < W && y >= 0 && y < H) near[y * W + x] = 1;
    }
  }
  const kind = new Uint8Array(N); // non-zero: background- or shadow-like
  for (let i = 0; i < N; i++) {
    const [r, g, b] = px(i);
    const mx = Math.max(r, g, b), lum = 0.3 * r + 0.59 * g + 0.11 * b, y = (i / W) | 0;
    if (mx < 80 && b >= r - 3 && b - r < 27) kind[i] = 1; // the dark night and fog (the navy suitcase is bluer)
    else if (near[i]) continue;
    else if (y > H * 0.8 && lum > 120 && lum < 222 && r - b < 34 && r - b > 4 && Math.abs(r - g) < 16) kind[i] = 2; // floor shadow
    else if (y > H * 0.8 && mx < 120 && Math.abs(r - b) < 10 && Math.abs(r - g) < 10) kind[i] = 2; // its soft edge
  }
  const edge = (i) => { const x = i % W; return i < W || i >= N - W || x === 0 || x === W - 1; };
  const bg = flood(edge, (i) => kind[i] > 0, W, H);

  // Label the solid pieces.
  const lab = new Int32Array(N);
  const sizes = [0], sums = [null], boxes = [null];
  let id = 0;
  const stack = [];
  for (let s = 0; s < N; s++) {
    if (bg[s] || lab[s]) continue;
    id++;
    let size = 0;
    const sum = [0, 0, 0], box = [W, H, 0, 0];
    stack.push(s);
    while (stack.length) {
      const i = stack.pop();
      if (bg[i] || lab[i]) continue;
      lab[i] = id;
      size++;
      const [r, g, b] = px(i);
      sum[0] += r; sum[1] += g; sum[2] += b;
      const x = i % W, y = (i / W) | 0;
      box[0] = Math.min(box[0], x); box[1] = Math.min(box[1], y); box[2] = Math.max(box[2], x); box[3] = Math.max(box[3], y);
      if (x > 0) stack.push(i - 1);
      if (x < W - 1) stack.push(i + 1);
      if (i >= W) stack.push(i - W);
      if (i < N - W) stack.push(i + W);
    }
    sizes.push(size); sums.push(sum); boxes.push(box);
  }
  // Keep the big pieces (me, the suitcase), and small pieces right beside them (the handle,
  // the wheels), but not stars, and not leftover bits of the grey floor shadow.
  let bx0 = W, by0 = H, bx1 = 0, by1 = 0;
  for (let k = 1; k <= id; k++) if (sizes[k] > 2500) { const b = boxes[k]; bx0 = Math.min(bx0, b[0]); by0 = Math.min(by0, b[1]); bx1 = Math.max(bx1, b[2]); by1 = Math.max(by1, b[3]); }
  const keep = sizes.map((sz, k) => {
    if (!k) return false;
    if (sz > 2500) return true;
    if (sz < 40) return false;
    const b = boxes[k];
    if (b[0] < bx0 - 8 || b[2] > bx1 + 8 || b[1] < by0 - 8 || b[3] > by1 + 30) return false;
    const [r, g, bl] = sums[k].map((v) => v / sz);
    const greyish = Math.abs(r - g) < 16 && r - bl < 35 && 0.3 * r + 0.59 * g + 0.11 * bl > 110;
    const onFloor = b[1] > H * 0.8; // only the floor shadow is grey down there (the trolley handle is grey too, higher up)
    return !(greyish && onFloor);
  });
  const a = new Uint8Array(N);
  for (let i = 0; i < N; i++) a[i] = lab[i] && keep[lab[i]] ? 255 : 0;
  return a;
}

const smooth = (v, win) => v.map((_, i) => {
  let s = 0, n = 0;
  for (let k = Math.max(0, i - win); k <= Math.min(v.length - 1, i + win); k++) (s += v[k]), n++;
  return s / n;
});

(async () => {
  const files = fs.readdirSync(IN).filter((f) => f.endsWith(".png")).sort();
  const frames = [];
  // Pass 1: masks and measurements.
  for (const f of files) {
    const { data, info } = await sharp(path.join(IN, f)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const W = info.width, H = info.height, C = info.channels;
    const a = mask(data, W, H, C);
    let top = H, bot = 0, minX = W;
    for (let i = 0; i < W * H; i++) if (a[i]) { const x = i % W, y = (i / W) | 0; top = Math.min(top, y); bot = Math.max(bot, y); minX = Math.min(minX, x); }
    let cx = 0, cn = 0;
    for (let y = Math.round(bot - (bot - top) * 0.1); y <= bot; y++) for (let x = 0; x < W; x++) if (a[y * W + x]) { cx += x; cn++; } // shoes + suitcase
    cx /= cn;
    const rgba = Buffer.alloc(W * H * 4);
    for (let i = 0; i < W * H; i++) { rgba[i * 4] = data[i * C]; rgba[i * 4 + 1] = data[i * C + 1]; rgba[i * 4 + 2] = data[i * C + 2]; rgba[i * 4 + 3] = a[i]; }
    frames.push({ f, W, H, rgba, top, bot, cx, minX });
  }
  // The zoom is slow and steady: smooth the measurements so frames don't jitter.
  const sS = smooth(frames.map((fr) => TARGET_H / (fr.bot - fr.top)), 24);
  const sX = smooth(frames.map((fr) => fr.cx), 24);
  const sB = smooth(frames.map((fr) => fr.bot), 24);
  // Pass 2: place every frame on the canvas.
  const info = [];
  for (let k = 0; k < frames.length; k++) {
    const { W, H, rgba, minX } = frames[k];
    const s = sS[k];
    const left = ANCHOR_X - sX[k] * s, top = FOOT_Y - sB[k] * s;
    // Resample smoothly (not nearest-neighbour), so the pixel art doesn't shimmer as it scales.
    const sw = Math.round(W * s), sh = Math.round(H * s);
    const scaled = await sharp(rgba, { raw: { width: W, height: H, channels: 4 } }).resize(sw, sh, { kernel: "lanczos3" }).png().toBuffer();
    const L = Math.round(left), T = Math.round(top);
    const cl = Math.max(0, -L), ct = Math.max(0, -T);
    const cw = Math.min(sw - cl, OW - Math.max(0, L)), ch = Math.min(sh - ct, OH - Math.max(0, T));
    const piece = await sharp(scaled).extract({ left: cl, top: ct, width: cw, height: ch }).toBuffer();
    const name = `f${String(k + 1).padStart(3, "0")}.png`;
    await sharp({ create: { width: OW, height: OH, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: piece, left: Math.max(0, L), top: Math.max(0, T) }])
      .png()
      .toFile(path.join(OUT, name));
    info.push({ name, handX: Math.round(L + minX * s) });
  }
  fs.writeFileSync(path.join(OUT, "frames.json"), JSON.stringify(info));
  console.log("leftmost hand on canvas:", Math.min(...info.map((i) => i.handX)), "| hand x per 10 frames:", info.filter((_, i) => i % 10 === 0).map((i) => i.handX).join(" "));
})();
