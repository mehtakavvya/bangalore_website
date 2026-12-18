// One small sound kit for the whole site, made live with the Web Audio API (no audio files).
// Every sound is shaped to match a movement on screen:
//   stampLand      - a photo stamp landing on the home screen: a faint slide and a soft tap
//   ticketPunch    - the heart punched in the ticket stub
//   ticketTear     - the stub tearing off
//   planeWhoosh    - the little plane flying out of the corner
//   mealPick       - a dish lifted off the sky
//   mealServe      - a dish landing on the banana leaf (the same pleasant chime every time)
//   mealWelcome    - "Namma Bengaluru!": a short, sweet bell welcome
//   mapUnlock      - the map opening up: a little magic sparkle
//   placeTap       - tapping a place on the map
//   cardFlick      - a postcard thrown off the pile
//   cardBack       - a postcard pulled back onto the pile
//   startXmasMusic - night on the map: a quiet music-box "Jingle Bells" with sleigh bells, on a loop
// The home screen's sound button turns all of this on or off (saved in localStorage).
// Browsers only allow sound after a click, tap or key press, so the first one unlocks it.

const KEY = "blr-sound";

let ctx: AudioContext | null = null;
let out: GainNode | null = null;
let room: AudioNode | null = null; // a soft echo, so notes ring a little
let noiseBuf: AudioBuffer | null = null;

export const soundOn = () => typeof window !== "undefined" && window.localStorage.getItem(KEY) !== "off";

// The sound on/off switch, shared by every page. Changing it tells every listener (the
// corner button, the home screen's sea) through a window event, so they all stay in step.
export const SOUND_EVENT = "blr-sound-change";
const changed = () => window.dispatchEvent(new Event(SOUND_EVENT));

/** Whether sound is on and the browser is actually letting it play. */
export const soundLive = () => soundOn() && !!ctx && ctx.state === "running";

/** Turns all the site's sound on or off (remembered). Anything already playing fades out too. */
export function setSoundOn(on: boolean) {
  window.localStorage.setItem(KEY, on ? "on" : "off");
  if (on) {
    create();
    if (ctx?.state === "suspended") void ctx.resume().then(changed);
  }
  if (ctx && out) out.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, 0.12);
  changed();
}

function create() {
  if (ctx || typeof window === "undefined") return;
  ctx = new AudioContext();
  out = ctx.createGain();
  out.gain.value = soundOn() ? 0.9 : 0;
  // A gentle limiter so stacked sounds never crackle.
  const limit = ctx.createDynamicsCompressor();
  limit.threshold.value = -10;
  limit.ratio.value = 6;
  out.connect(limit).connect(ctx.destination);

  const delay = ctx.createDelay(1);
  delay.delayTime.value = 0.21;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.3;
  const tone = ctx.createBiquadFilter();
  tone.type = "lowpass";
  tone.frequency.value = 2400;
  delay.connect(tone).connect(feedback).connect(delay);
  const wet = ctx.createGain();
  wet.gain.value = 0.3;
  tone.connect(wet).connect(out);
  room = delay;
}

/**
 * Runs fn with the audio context once sound is allowed: right away if it already is, otherwise
 * as soon as the browser lets it start, but only if that happens within maxWait ms (a sound
 * that arrives late would no longer match what's on screen).
 */
function play(fn: (a: AudioContext) => void, maxWait = 400) {
  if (!soundOn()) return;
  create();
  if (!ctx) return;
  if (ctx.state === "running") return fn(ctx);
  const asked = performance.now();
  void ctx.resume().then(() => {
    if (ctx && ctx.state === "running" && performance.now() - asked <= maxWait) fn(ctx);
  });
}

if (typeof window !== "undefined") {
  const unlock = () => {
    if (soundOn()) {
      create();
      if (ctx?.state === "suspended") void ctx.resume().then(changed);
    }
  };
  for (const e of ["pointerdown", "keydown", "touchstart"]) window.addEventListener(e, unlock, { passive: true, capture: true });
}

// ── building blocks ─────────────────────────────────────────────────────────

function noise(a: AudioContext) {
  if (noiseBuf) return noiseBuf;
  noiseBuf = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}

/** A gain node that fades in over `attack` and dies away by `start + length`. */
function env(a: AudioContext, start: number, length: number, level: number, attack = 0.005) {
  const g = a.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(level, start + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, start + length);
  return g;
}

// While a background tune is being scheduled, its notes go through its own (quiet) volume
// instead of straight out, and their echo is turned down to match.
let route: { node: AudioNode; scale: number } | null = null;

function dest(a: AudioContext, node: AudioNode, pan = 0, echo = 0) {
  let n = node;
  if (pan) {
    const p = a.createStereoPanner();
    p.pan.value = pan;
    n.connect(p);
    n = p;
  }
  n.connect(route ? route.node : out!);
  if (echo && room) {
    const e = a.createGain();
    e.gain.value = echo * (route ? route.scale : 1);
    n.connect(e).connect(room);
  }
}

type ToneOpts = { type?: OscillatorType; from: number; to?: number; start: number; length: number; level: number; attack?: number; pan?: number; echo?: number };
function tone(a: AudioContext, o: ToneOpts) {
  const osc = a.createOscillator();
  osc.type = o.type ?? "sine";
  osc.frequency.setValueAtTime(o.from, o.start);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, o.start + o.length * 0.8);
  const g = env(a, o.start, o.length, o.level, o.attack);
  osc.connect(g);
  dest(a, g, o.pan, o.echo);
  osc.start(o.start);
  osc.stop(o.start + o.length + 0.05);
  return osc;
}

type NoiseOpts = {
  filter: BiquadFilterType;
  from: number;
  to?: number;
  q?: number;
  start: number;
  length: number;
  level: number;
  attack?: number;
  pan?: number;
  panTo?: number;
};
function hiss(a: AudioContext, o: NoiseOpts) {
  const src = a.createBufferSource();
  src.buffer = noise(a);
  const f = a.createBiquadFilter();
  f.type = o.filter;
  f.Q.value = o.q ?? 1;
  f.frequency.setValueAtTime(o.from, o.start);
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, o.start + o.length);
  const g = env(a, o.start, o.length, o.level, o.attack);
  src.connect(f).connect(g);
  if (o.panTo !== undefined) {
    const p = a.createStereoPanner();
    p.pan.setValueAtTime(o.pan ?? 0, o.start);
    p.pan.linearRampToValueAtTime(o.panTo, o.start + o.length);
    g.connect(p);
    dest(a, p);
  } else dest(a, g, o.pan);
  src.start(o.start, Math.random() * 1.5, o.length + 0.1);
}

/** A bell: a pure tone with soft, slightly out-of-tune overtones. */
function bell(a: AudioContext, freq: number, start: number, level: number, length = 1.2, pan = 0) {
  tone(a, { from: freq, start, length, level, pan, echo: 0.6 });
  tone(a, { from: freq * 2.76, start, length: length * 0.45, level: level * 0.16, pan, echo: 0.6 });
  tone(a, { from: freq * 5.4, start, length: length * 0.2, level: level * 0.05, pan });
}

// ── the sounds ──────────────────────────────────────────────────────────────

let lastStamp = 0;
/**
 * A photo stamp landing on the trail, timed to its motion: a faint paper slide as it moves up,
 * then one soft, rounded "tap" as it settles (the stamps reach their spot ~0.2s in). Subtle, no ring.
 */
export function stampLand() {
  play((a) => {
    const t = a.currentTime;
    if (t - lastStamp < 0.12) return; // a fast trail never piles up into a rattle
    lastStamp = t;
    const v = 0.94 + Math.random() * 0.12; // each one a touch different
    // the slide: a faint, muffled brush of paper
    hiss(a, { filter: "bandpass", from: 900 * v, to: 1600 * v, q: 0.7, start: t, length: 0.18, level: 0.035, attack: 0.08 });
    // the landing: a soft, rounded tap with a hint of paper
    const land = t + 0.2;
    tone(a, { from: 440 * v, to: 250 * v, start: land, length: 0.06, level: 0.13, attack: 0.003 });
    hiss(a, { filter: "bandpass", from: 1300 * v, q: 1.1, start: land, length: 0.03, level: 0.07, attack: 0.002 });
  });
}

/** The heart punched in the stub: a crisp double "chk-chk" of a ticket punch. */
export function ticketPunch() {
  play((a) => {
    const t = a.currentTime;
    for (const [dt, lvl] of [
      [0, 0.5],
      [0.07, 0.35],
    ]) {
      hiss(a, { filter: "bandpass", from: 1800, q: 1.5, start: t + dt, length: 0.035, level: lvl, attack: 0.001 });
      tone(a, { from: 700, to: 300, start: t + dt, length: 0.05, level: lvl * 0.5, attack: 0.001 });
    }
  });
}

/** The stub tearing off: a quick rip of paper fibres, louder in the middle, then a flutter. */
export function ticketTear(delay = 0) {
  play((a) => {
    const t = a.currentTime + delay;
    const length = 0.42;
    // Lots of tiny crackles, packed tightest in the middle of the tear.
    for (let i = 0; i < 46; i++) {
      const x = Math.random();
      const at = t + x * length;
      const swell = Math.sin(Math.PI * x);
      hiss(a, { filter: "bandpass", from: 1400 + Math.random() * 1800, q: 3, start: at, length: 0.012 + Math.random() * 0.02, level: 0.12 + 0.3 * swell, attack: 0.001, pan: -0.1 + x * 0.3 });
    }
    // The body of the rip.
    hiss(a, { filter: "bandpass", from: 900, to: 1500, q: 0.9, start: t, length, level: 0.22, attack: 0.08 });
    // The torn stub fluttering down.
    hiss(a, { filter: "lowpass", from: 900, to: 500, start: t + length * 0.8, length: 0.5, level: 0.08, attack: 0.05, pan: 0.2 });
  });
}

/** The little plane taking off and flying out of the top-right corner. */
export function planeWhoosh(delay = 0) {
  play((a) => {
    const t = a.currentTime + delay;
    const length = 1.35;
    // Air rushing past, rising as it speeds up, sweeping left to right.
    hiss(a, { filter: "bandpass", from: 380, to: 1900, q: 0.9, start: t, length, level: 0.28, attack: 0.55, pan: -0.5, panTo: 0.9 });
    hiss(a, { filter: "lowpass", from: 300, to: 900, start: t, length: length * 0.9, level: 0.18, attack: 0.4, pan: -0.4, panTo: 0.8 });
    // A soft little engine hum that drops in pitch as it passes (doppler).
    const hum = a.createOscillator();
    hum.type = "sawtooth";
    hum.frequency.setValueAtTime(240, t);
    hum.frequency.linearRampToValueAtTime(250, t + length * 0.45);
    hum.frequency.exponentialRampToValueAtTime(170, t + length);
    const lp = a.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 900;
    const g = env(a, t, length, 0.07, 0.5);
    const p = a.createStereoPanner();
    p.pan.setValueAtTime(-0.5, t);
    p.pan.linearRampToValueAtTime(0.9, t + length);
    hum.connect(lp).connect(g).connect(p);
    dest(a, p);
    hum.start(t);
    hum.stop(t + length + 0.05);
  });
}

/** A dish lifted off the sky: a soft, rounded "bloop" up. */
export function mealPick() {
  play((a) => {
    const t = a.currentTime;
    tone(a, { from: 380, to: 700, start: t, length: 0.13, level: 0.2, attack: 0.01 });
  });
}

/** A dish landing on the leaf: a soft plop and the same warm two-note "yes!" every time. */
export function mealServe() {
  play((a) => {
    const t = a.currentTime + 0.1; // as it settles on the leaf
    tone(a, { from: 340, to: 170, start: t, length: 0.14, level: 0.32, attack: 0.003 });
    hiss(a, { filter: "lowpass", from: 900, start: t, length: 0.06, level: 0.18, attack: 0.002 });
    bell(a, 587.33, t + 0.04, 0.13, 0.9); // D5
    bell(a, 880, t + 0.15, 0.12, 1.1); // A5
  });
}

let welcomedAt = -Infinity;
/** "Namma Bengaluru!": a short, sweet welcome. A soft warm chord, a few bells rising, a bright "ding". */
export function mealWelcome() {
  play((a) => {
    if (performance.now() - welcomedAt < 5000) return; // never twice in a row
    welcomedAt = performance.now();
    const t = a.currentTime + 0.05;
    // A soft warm chord underneath (D, F#, A), gently swelling.
    for (const f of [293.66, 369.99, 440]) tone(a, { from: f, start: t, length: 1.4, level: 0.05, attack: 0.3, echo: 0.3 });
    // Four bells rising, like a little "hello!"
    [587.33, 739.99, 880, 1108.73].forEach((f, i) => bell(a, f, t + 0.05 + i * 0.11, 0.1, 0.9, -0.3 + i * 0.2));
    // ...settling on a bright home note.
    bell(a, 1174.66, t + 0.52, 0.12, 1.3);
    bell(a, 1760, t + 0.54, 0.04, 0.9);
  }, Infinity); // on the meal screen the first tap can still start it
}

/** The map unlocking: a warm swell, a little magic sparkle climbing up, and a bright "ding". */
export function mapUnlock() {
  play((a) => {
    const t = a.currentTime + 0.1;
    // A soft chord swelling in underneath (D, F#, A).
    for (const f of [293.66, 369.99, 440]) tone(a, { from: f, start: t, length: 1.8, level: 0.06, attack: 0.5, echo: 0.3 });
    // Glockenspiel-like notes climbing a pentatonic scale, like a door of light opening.
    const run = [587.33, 659.25, 739.99, 880, 987.77, 1174.66];
    run.forEach((f, i) => bell(a, f, t + 0.12 + i * 0.085, 0.09, 0.9, -0.5 + i * 0.2));
    // Fairy dust: a few soft high twinkles.
    for (let i = 0; i < 8; i++) tone(a, { from: 1400 + Math.random() * 1000, start: t + 0.3 + Math.random() * 0.8, length: 0.25, level: 0.025, pan: Math.random() * 2 - 1, echo: 0.5 });
    // And the "ta-da!" ding on top.
    bell(a, 1174.66, t + 0.75, 0.12, 1.6);
    bell(a, 1760, t + 0.78, 0.05, 1.2);
  }, 1500);
}

/** Tapping a place: a bubbly "pop" and the flap of its postcards opening. */
export function placeTap() {
  play((a) => {
    const t = a.currentTime;
    tone(a, { from: 320, to: 640, start: t, length: 0.1, level: 0.26, attack: 0.004 });
    tone(a, { type: "triangle", from: 640, to: 900, start: t + 0.05, length: 0.09, level: 0.1, attack: 0.004 });
    hiss(a, { filter: "bandpass", from: 600, to: 1300, q: 0.8, start: t + 0.06, length: 0.16, level: 0.12, attack: 0.03 });
  });
}

/** A postcard thrown off the pile: a papery swoosh that flies off in that direction. */
export function cardFlick(dir: number) {
  play((a) => {
    const t = a.currentTime;
    hiss(a, { filter: "bandpass", from: 1500, to: 520, q: 0.9, start: t, length: 0.26, level: 0.32, attack: 0.025, pan: 0, panTo: 0.8 * Math.sign(dir || 1) });
    // The card's edge flicking off the one below.
    hiss(a, { filter: "bandpass", from: 1100, q: 1.4, start: t, length: 0.03, level: 0.2, attack: 0.001 });
    // And the next card settling on top.
    hiss(a, { filter: "lowpass", from: 700, start: t + 0.22, length: 0.07, level: 0.12, attack: 0.004 });
  });
}

/** A postcard pulled back onto the pile: the swoosh the other way, ending with a soft pat. */
export function cardBack() {
  play((a) => {
    const t = a.currentTime;
    hiss(a, { filter: "bandpass", from: 520, to: 1300, q: 0.9, start: t, length: 0.2, level: 0.26, attack: 0.08, pan: -0.6, panTo: 0 });
    hiss(a, { filter: "lowpass", from: 700, start: t + 0.18, length: 0.07, level: 0.14, attack: 0.004 });
  });
}

/** Grabbing the bulb's cord: the little bead chain rattling as it starts to stretch. */
export function cordRattle() {
  play((a) => {
    const t = a.currentTime;
    for (let i = 0; i < 5; i++)
      hiss(a, { filter: "bandpass", from: 3200 + Math.random() * 1600, q: 6, start: t + i * 0.022 + Math.random() * 0.01, length: 0.018, level: 0.12 - i * 0.015, attack: 0.001 });
  });
}

/** The cord pulled far enough: a faint tick, the switch about to give. */
export function cordReady() {
  play((a) => {
    const t = a.currentTime;
    hiss(a, { filter: "bandpass", from: 2600, q: 4, start: t, length: 0.02, level: 0.14, attack: 0.001 });
    tone(a, { from: 1400, to: 900, start: t, length: 0.03, level: 0.05, attack: 0.001 });
  });
}

/** The pull switch flipping: a crisp two-part "click-clack", a touch lower when the light goes off. */
export function pullSwitch(lightOn: boolean) {
  play((a) => {
    const t = a.currentTime;
    const p = lightOn ? 1.12 : 0.9;
    // the catch letting go...
    hiss(a, { filter: "bandpass", from: 2400 * p, q: 3, start: t, length: 0.025, level: 0.45, attack: 0.001 });
    tone(a, { from: 1800 * p, to: 700 * p, start: t, length: 0.03, level: 0.16, attack: 0.001 });
    // ...and the switch snapping home, with a little plastic body to it.
    const t2 = t + 0.045;
    hiss(a, { filter: "bandpass", from: 1500 * p, q: 2.2, start: t2, length: 0.04, level: 0.55, attack: 0.001 });
    tone(a, { from: 620 * p, to: 260 * p, start: t2, length: 0.07, level: 0.3, attack: 0.001 });
    // the chain swinging back up
    for (let i = 0; i < 4; i++)
      hiss(a, { filter: "bandpass", from: 3600 + Math.random() * 1400, q: 6, start: t2 + 0.06 + i * 0.03 + Math.random() * 0.012, length: 0.016, level: 0.08 - i * 0.015, attack: 0.001 });
  });
}

// ── Night on the map: a quiet Christmas music box ──────────────────────────
// "Jingle Bells" (a traditional tune) on soft music-box bells, with a gentle shake of
// sleigh bells, very quiet, with a long pause before it comes round again.
const N = { C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99 };
const JINGLE: [number, number][] = [
  [N.E5, 1], [N.E5, 1], [N.E5, 2],
  [N.E5, 1], [N.E5, 1], [N.E5, 2],
  [N.E5, 1], [N.G5, 1], [N.C5, 1.5], [N.D5, 0.5], [N.E5, 4],
  [N.F5, 1], [N.F5, 1], [N.F5, 1.5], [N.F5, 0.5],
  [N.F5, 1], [N.E5, 1], [N.E5, 1], [N.E5, 0.5], [N.E5, 0.5],
  [N.E5, 1], [N.D5, 1], [N.D5, 1], [N.E5, 1],
  [N.D5, 2], [N.G5, 2],
];
const BEAT = 0.3; // slow and gentle
const PAUSE = 7; // seconds of quiet between rounds

/** Sleigh bells: a tiny, bright shimmer. */
function sleighBells(a: AudioContext, t: number, level: number) {
  for (let i = 0; i < 3; i++) {
    hiss(a, { filter: "bandpass", from: 7000 + Math.random() * 2500, q: 8, start: t + i * 0.025, length: 0.05, level, attack: 0.002 });
    tone(a, { from: 3600 + Math.random() * 1600, start: t + i * 0.025, length: 0.08, level: level * 0.25, attack: 0.002 });
  }
}

/** Starts the night-time Christmas music box; call the returned function to fade it out. */
export function startXmasMusic(): () => void {
  let stopped = false;
  let timer = 0;
  let bus: GainNode | null = null;
  play((a) => {
    if (stopped) return;
    bus = a.createGain();
    bus.gain.setValueAtTime(0.0001, a.currentTime);
    bus.gain.exponentialRampToValueAtTime(0.32, a.currentTime + 2); // fades in, stays quiet
    bus.connect(out!);
    const round = () => {
      if (stopped || !bus || !soundOn()) return;
      route = { node: bus, scale: 0.32 };
      let t = a.currentTime + 0.1;
      let beats = 0;
      for (const [f, len] of JINGLE) {
        bell(a, f, t, 0.1, Math.min(1.6, 0.5 + len * BEAT * 1.5), (Math.random() - 0.5) * 0.3);
        t += len * BEAT;
        beats += len;
      }
      for (let b = 0; b < beats; b += 2) sleighBells(a, a.currentTime + 0.1 + b * BEAT, 0.05);
      route = null;
      timer = window.setTimeout(round, (beats * BEAT + PAUSE) * 1000);
    };
    round();
  }, 1500);
  return () => {
    stopped = true;
    clearTimeout(timer);
    const b = bus;
    if (b && ctx) {
      b.gain.cancelScheduledValues(ctx.currentTime);
      b.gain.setValueAtTime(Math.max(0.0001, b.gain.value), ctx.currentTime);
      b.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 1.2);
      window.setTimeout(() => b.disconnect(), 1500);
    }
  };
}
