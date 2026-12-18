"use client";

import { useEffect, useRef, useState } from "react";

// The caricature on the home screen, waving hello with her bag arm.
// Like a pixel-game sprite, it swaps between whole frames: resting (holding the bag strap) and
// two waving frames (made by design/make-wave.js). She waves once the title has landed, again
// every so often, and whenever the cursor comes over her.

const FRAMES = {
  rest: "/images/pose-center.png",
  a: "/images/wave/wave-a.png",
  b: "/images/wave/wave-b.png",
} as const;
type Frame = keyof typeof FRAMES;

const WAVE: Frame[] = ["a", "b", "a", "b", "a", "b", "a"];
const STEP = 190; // ms per waving frame
const FIRST = 2300; // first wave, just after the title has dropped in
const EVERY = 9000; // then now and again

export default function WavingMe({ left, top, width, height }: { left: number; top: number; width: number; height: number }) {
  const [frame, setFrame] = useState<Frame>("rest");
  const [hop, setHop] = useState(0);
  const busy = useRef(false);
  const timers = useRef<number[]>([]);
  const waveRef = useRef<() => void>(() => {});

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

    waveRef.current = () => {
      if (busy.current || reduce) return;
      busy.current = true;
      setHop((h) => h + 1); // a little bounce as the arm goes up
      WAVE.forEach((f, i) => later(() => setFrame(f), i * STEP));
      later(() => {
        setFrame("rest");
        busy.current = false;
      }, WAVE.length * STEP);
    };

    later(() => waveRef.current(), FIRST);
    const loop = window.setInterval(() => waveRef.current(), EVERY);
    const all = timers.current;
    return () => {
      window.clearInterval(loop);
      all.forEach(window.clearTimeout);
    };
  }, []);

  return (
    <div
      className="absolute"
      style={{ left, top, width, height }}
      onPointerEnter={() => waveRef.current()}
    >
      <div key={hop} className={hop ? "me-hop h-full w-full" : "h-full w-full"}>
        {(Object.keys(FRAMES) as Frame[]).map((f) => (
          // All three frames stay loaded; only the current one shows, so swaps never flicker.
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={f}
            src={FRAMES[f]}
            alt={f === "rest" ? "Caricature of me with a suitcase, waving hello" : ""}
            aria-hidden={f !== "rest"}
            draggable={false}
            className="absolute inset-0 h-full w-full max-w-none select-none"
            style={{ visibility: f === frame ? "visible" : "hidden" }}
          />
        ))}
      </div>
      <style>{`
        @keyframes meWaveHop {
          0%   { transform: translateY(0) scale(1, 1); }
          25%  { transform: translateY(0) scale(1.03, .97); }
          55%  { transform: translateY(-10px) scale(.98, 1.02); }
          100% { transform: translateY(0) scale(1, 1); }
        }
        .me-hop { transform-origin: 50% 100%; animation: meWaveHop 420ms ease-out; }
      `}</style>
    </div>
  );
}
