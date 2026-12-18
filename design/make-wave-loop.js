// Builds the home screen's waving loop from the cut-out frames (design/make-wave-video.js):
// raise the hand and wave, lower it, rest with the hand down for about 3 seconds, wave again.
// The raise is the lowering played backwards, and every join lands on matching frames, so
// the loop never jumps. Writes numbered frames into <out> for ffmpeg.
// Usage: node design/make-wave-loop.js <cutFrames> <out>
const fs = require("fs");
const path = require("path");
const [IN, OUT] = process.argv.slice(2);
const FPS = 24, REST_S = 3, DOWN = 120; // hand x when the arm is down
const info = JSON.parse(fs.readFileSync(path.join(IN, "frames.json"), "utf8"));
const hx = info.map((f) => f.handX);
// The last frame where the hand is still up; after it, the arm is down.
let end = hx.length - 1;
while (end > 0 && hx[end] >= DOWN - 2) end--;
end += 1;
// Turn back mid-wave at a moment the hand is still (a turning point), ~45 frames before the end.
let turn = end - 45, best = Infinity;
for (let i = end - 60; i <= end - 35; i++) {
  const speed = Math.abs(hx[i + 1] - hx[i - 1]);
  if (speed < best) (best = speed), (turn = i);
}
const wave = [];
for (let i = end; i >= turn; i--) wave.push(i); // hand comes up (the lowering, backwards) and waves
for (let i = turn + 1; i <= end; i++) wave.push(i); // waves and comes down
const half = Math.round((REST_S * FPS) / 2);
const rest = [];
for (let i = end + 1; i <= end + half; i++) rest.push(i); // resting, hand down...
for (let i = end + half - 1; i > end; i--) rest.push(i); // ...and gently back
const seq = [...wave, ...rest];
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
seq.forEach((k, n) => fs.copyFileSync(path.join(IN, info[k].name), path.join(OUT, `p${String(n + 1).padStart(3, "0")}.png`)));
console.log({ end, turn, waveFrames: wave.length, restFrames: rest.length, seconds: (seq.length / FPS).toFixed(1) });
