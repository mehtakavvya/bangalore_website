// Splits the home scene (public/images/scene-full.png) into three layers so the clouds can drift:
//   sky.png    - the scene with the clouds painted out (sky colour carried along each row)
//   clouds.png - only the clouds, with the parts hidden behind the lighthouse and houses filled in
//   front.png  - the lighthouse, the houses and the coin viewer, drawn back on top of the moving clouds
// Run: node design/make-clouds.js
const sharp = require("sharp");
const path = require("path");

const SRC = path.join(__dirname, "../public/images/scene-full.png");
const OUT = path.join(__dirname, "../public/images/scene");

const CUT = 660; // clouds live above this row; everything lower stays still
const LIGHTHOUSE = { x0: 1536, x1: 1662, y0: 330, y1: CUT }; // scene px
// The lighthouse's own shape (dome, gallery, tower): always in front, whatever its colour.
const LH_PARTS = [
  { x0: 1561, x1: 1639, y0: 338, y1: 412 },
  { x0: 1536, x1: 1662, y0: 410, y1: 442 },
  { x0: 1546, x1: 1650, y0: 440, y1: CUT },
];
const HOUSES = { x0: 1662, x1: 2368, y0: 530, y1: CUT };
const HOUSE_ROW = 548; // below this the house strip stays still
const MOON = { x0: 350, x1: 500, y0: 150, y1: 310 };
// The blue coin viewer on the left: its head reaches up into the cloud zone, so keep it still.
const VIEWER = { x0: 255, x1: 440, y0: 590, y1: CUT };
// The cloud on the far left is cut off by the picture's edge. It is lifted out, made whole by
// mirroring its natural right edge, and set back down fully on screen, centred on LEFT_CLOUD_AXIS.
const LEFT_CLOUD = { x0: 0, x1: 420, y0: 240, y1: CUT };
const LEFT_CLOUD_AXIS = 560;
const isViewerBlue = (r, g, b) => b - r > 25;

const inBox = (b, x, y) => x >= b.x0 && x < b.x1 && y >= b.y0 && y < b.y1;

(async () => {
  const { data, info } = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width;
  const H = info.height;
  const at = (x, y) => (y * W + x) * 4;

  // Clouds are cream: warm, and much yellower than the pink lighthouse stripes and roofs.
  const isCloudColour = (r, g, b) => r > 185 && g - b >= 6 && g > r * 0.8;
  const isSky = (r, g, b) => b >= g - 3 && r > 140 && b > 140 && g > 130;
  const isStar = (r, g, b) => r > 225 && g > 225 && b > 225 && Math.abs(r - b) < 20;

  // 0 = still (stays in the sky layer), 1 = cloud, 2 = foreground in front of the clouds
  const kind = new Uint8Array(W * H);
  for (let y = 0; y < CUT; y++) {
    for (let x = 0; x < W; x++) {
      const i = at(x, y);
      const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
      const keep = inBox(LIGHTHOUSE, x, y) || inBox(HOUSES, x, y);
      if (inBox(VIEWER, x, y) && isViewerBlue(r, g, b)) kind[y * W + x] = 3;
      else if (LH_PARTS.some((p) => inBox(p, x, y)) || (inBox(HOUSES, x, y) && y >= HOUSE_ROW)) kind[y * W + x] = 2;
      else if (keep) kind[y * W + x] = isCloudColour(r, g, b) ? 1 : 2;
      else if (inBox(MOON, x, y) || isSky(r, g, b) || isStar(r, g, b)) kind[y * W + x] = 0;
      else kind[y * W + x] = 1;
    }
  }

  // Pale edge pixels around each cloud belong to the cloud, not the sky.
  const GROW = 5;
  const grown = [];
  for (let y = 0; y < CUT; y++)
    for (let x = 0; x < W; x++) {
      if (kind[y * W + x] !== 0 || inBox(MOON, x, y)) continue;
      let near = false;
      for (let dy = -GROW; dy <= GROW && !near; dy++)
        for (let dx = -GROW; dx <= GROW && !near; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx >= 0 && xx < W && yy >= 0 && yy < CUT && kind[yy * W + xx] === 1) near = true;
        }
      if (near) grown.push(y * W + x);
    }
  grown.forEach((p) => (kind[p] = 1));

  // The sky is painted in flat horizontal bands, so each row gets its most common sky colour
  // (ignoring the pale edge pixels around the clouds); rows with no sky borrow the row above.
  const rowSky = [];
  for (let y = 0; y < CUT; y++) {
    const counts = new Map();
    for (let x = 0; x < W; x++) {
      if (kind[y * W + x] !== 0 || inBox(MOON, x, y)) continue;
      // Skip sky pixels right next to a cloud.
      if ((x > 3 && kind[y * W + x - 4] === 1) || (x < W - 4 && kind[y * W + x + 4] === 1)) continue;
      const i = at(x, y);
      const key = (data[i] >> 2) + "," + (data[i + 1] >> 2) + "," + (data[i + 2] >> 2);
      const e = counts.get(key) || { n: 0, rgb: [data[i], data[i + 1], data[i + 2]] };
      e.n++;
      counts.set(key, e);
    }
    let best = null;
    for (const e of counts.values()) if (!best || e.n > best.n) best = e;
    rowSky[y] = best ? best.rgb : rowSky[y - 1] || null;
  }

  const sky = Buffer.from(data);
  const clouds = Buffer.alloc(W * H * 4);
  const front = Buffer.alloc(W * H * 4);

  for (let y = 0; y < CUT; y++) {
    const carry = rowSky[y];

    for (let x = 0; x < W; x++) {
      const k = kind[y * W + x];
      const i = at(x, y);
      if (k === 0) continue;
      if (k === 1) data.copy(clouds, i, i, i + 4);
      if (k === 2 || k === 3) data.copy(front, i, i, i + 4); // 3 = the coin viewer
      if (carry) carry.forEach((v, c) => (sky[i + c] = v));
    }
  }

  // Fill the clouds in behind the foreground so no holes show when they drift.
  for (let y = 0; y < CUT; y++) {
    for (let x = 0; x < W; x++) {
      if (kind[y * W + x] !== 2) continue;
      const i = at(x, y);
      let src = -1;
      if (inBox(LIGHTHOUSE, x, y)) {
        // Lighthouse: continue the cloud from the nearest cloud pixel on the left in the same row.
        for (let d = 1; d < 200 && src < 0; d++) if (x - d >= 0 && kind[y * W + x - d] === 1) src = at(x - d, y);
      }
      if (src < 0) {
        // Houses (or no cloud to the left): continue the cloud from above.
        for (let d = 1; d < 300 && src < 0; d++) if (y - d >= 0 && kind[(y - d) * W + x] === 1) src = at(x, y - d);
      }
      if (src >= 0) data.copy(clouds, i, src, src + 4);
    }
  }

  // The whole left cloud: its own pixels on the right of the axis, a mirror of them on the left.
  const block = [];
  for (let y = LEFT_CLOUD.y0; y < LEFT_CLOUD.y1; y++)
    for (let x = LEFT_CLOUD.x0; x < LEFT_CLOUD.x1; x++) {
      const i = at(x, y);
      block.push([x - LEFT_CLOUD.x0, y, Uint8Array.from(clouds.subarray(i, i + 4))]);
      clouds.fill(0, i, i + 4);
    }
  // Right of the axis: the cloud as painted. Left of it: a mirror that is narrower,
  // so the whole cloud is lopsided like a real one instead of a perfect mirror image.
  const SQUASH_X = 0.55;
  const SQUASH_Y = 1; // keep full height: squashing it down slants the thin wisps
  const bottom = LEFT_CLOUD.y1;
  const src = new Map(block.map(([k, y, px]) => [k + "," + y, px]));
  const put = (x, y, px) => {
    if (x < 0 || x >= W || y < 0 || px[3] === 0) return;
    px.forEach((v, c) => (clouds[at(x, y) + c] = v));
  };
  for (const [k, y, px] of block) put(LEFT_CLOUD_AXIS + k, y, px);
  const leftW = Math.round((LEFT_CLOUD.x1 - LEFT_CLOUD.x0) * SQUASH_X);
  for (let k = 0; k < leftW; k++)
    for (let y = LEFT_CLOUD.y0; y < bottom; y++) {
      // Sample backwards: which painted pixel lands here once squashed?
      const sk = Math.round(k / SQUASH_X);
      // Full height at the middle, easing down to SQUASH_Y at the far edge, so there's no seam.
      const squash = 1 - (1 - SQUASH_Y) * Math.min(1, k / (leftW * 0.6));
      const sy = Math.round(bottom - (bottom - y) / squash);
      const px = sy >= LEFT_CLOUD.y0 ? src.get(sk + "," + sy) : undefined;
      if (px) put(LEFT_CLOUD_AXIS - 1 - k, y, px);
    }

  const save = (buf, name) =>
    sharp(buf, { raw: { width: W, height: H, channels: 4 } })
      .png({ compressionLevel: 9, palette: false })
      .toFile(path.join(OUT, name));
  await require("fs").promises.mkdir(OUT, { recursive: true });
  await Promise.all([save(sky, "sky.png"), save(clouds, "clouds.png"), save(front, "front.png")]);
  console.log("done");
})();
