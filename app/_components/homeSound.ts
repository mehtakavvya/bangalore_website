import { SOUND_EVENT, stampLand } from "./sfx";
// Sounds for the home screen, all made live with the Web Audio API (no audio files):
//   - a stamp "thock" each time a photo stamp lands on the trail (from sfx.ts)
//   - a quiet sea in the background: waves swelling in and out, with a little foam hiss
// Browsers only allow sound after the visitor clicks, taps or presses a key, so nothing plays
// until then. The choice to mute is remembered in localStorage.

const KEY = "blr-sound";
const SEA_LEVEL = 0.22;

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let seaStop: (() => void) | null = null;
let noise: AudioBuffer | null = null;
const listeners = new Set<() => void>();

export function soundEnabled() {
  if (typeof window === "undefined") return true;
  return window.localStorage.getItem(KEY) !== "off";
}

export function soundRunning() {
  return !!ctx && ctx.state === "running" && soundEnabled();
}

export function onSoundChange(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

const notify = () => listeners.forEach((fn) => fn());

function noiseBuffer(audio: AudioContext) {
  if (noise) return noise;
  // A few seconds of soft (brown-ish) noise, looped for the sea and reused for ticks.
  const length = audio.sampleRate * 4;
  noise = audio.createBuffer(1, length, audio.sampleRate);
  const data = noise.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i++) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = last * 3.5;
  }
  return noise;
}

function startSea(audio: AudioContext, out: AudioNode) {
  const buffer = noiseBuffer(audio);
  const nodes: AudioScheduledSourceNode[] = [];

  // One layer of sea: noise -> filter -> a gain that rises and falls like waves.
  const layer = (filterType: BiquadFilterType, freq: number, level: number, swell: number, offset: number) => {
    const src = audio.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    src.playbackRate.value = 0.9 + Math.random() * 0.2;
    const filter = audio.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = freq;
    const gain = audio.createGain();
    gain.gain.value = level;
    // Two slow wobbles at odd speeds, so the waves never repeat exactly.
    for (const [rate, depth] of [
      [1 / swell, level * 0.6],
      [1 / (swell * 2.7), level * 0.3],
    ]) {
      const lfo = audio.createOscillator();
      lfo.frequency.value = rate;
      const amount = audio.createGain();
      amount.gain.value = depth;
      lfo.connect(amount).connect(gain.gain);
      lfo.start(audio.currentTime + offset);
      nodes.push(lfo);
    }
    src.connect(filter).connect(gain).connect(out);
    src.start(audio.currentTime, Math.random() * 3);
    nodes.push(src);
  };

  layer("lowpass", 520, 0.55, 7.5, 0); // the body of the waves
  layer("bandpass", 1800, 0.12, 6.1, 1.7); // foam hiss as each wave breaks
  layer("lowpass", 180, 0.35, 11, 0.6); // a low rumble far out

  return () => nodes.forEach((n) => n.stop());
}

function ensureStarted() {
  if (!soundEnabled()) return;
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume().then(notify);
  if (!seaStop && master) {
    seaStop = startSea(ctx, master);
    master.gain.setTargetAtTime(SEA_LEVEL, ctx.currentTime, 1.2); // fade the sea in
  }
  notify();
}

/** Call once from the home screen. Starts sound on the first click, tap or key press. */
export function attachHomeSound() {
  const unlock = () => ensureStarted();
  const events = ["pointerdown", "keydown", "touchstart"] as const;
  events.forEach((e) => window.addEventListener(e, unlock, { passive: true }));
  // The corner button (on every page) flips the shared switch; the sea follows it.
  const follow = () => {
    if (soundEnabled()) {
      ensureStarted();
      if (ctx && master) master.gain.setTargetAtTime(SEA_LEVEL, ctx.currentTime, 0.5);
    } else if (ctx && master) master.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    notify();
  };
  window.addEventListener(SOUND_EVENT, follow);
  return () => {
    events.forEach((e) => window.removeEventListener(e, unlock));
    window.removeEventListener(SOUND_EVENT, follow);
    seaStop?.();
    seaStop = null;
    if (ctx) void ctx.close();
    ctx = null;
    master = null;
  };
}

export function setSoundEnabled(on: boolean) {
  window.localStorage.setItem(KEY, on ? "on" : "off");
  if (on) ensureStarted();
  else if (ctx && master) master.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
  if (on && ctx && master) master.gain.setTargetAtTime(SEA_LEVEL, ctx.currentTime, 0.5);
  notify();
}

/** A photo stamp landing on the trail: a very quiet stamp "tup" (the sound itself lives in sfx.ts). */
export function playTick() {
  stampLand();
}

