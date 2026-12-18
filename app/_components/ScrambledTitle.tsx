"use client";

import { useEffect, useRef } from "react";

// The "Bangalore" title as real text, so it can scramble.
// - On load each letter falls in from above, scrambled, and turns back into itself as it lands.
// - Move the cursor over it and the letters near the cursor scramble, then settle.
// - Click it and a ripple of scrambling spreads out from where you clicked.
// Written in plain React (no animation library). Scrambling only swaps the characters shown;
// every letter keeps its own width, so the word never jumps around.

type Props = {
  text?: string;
  left: number;
  top: number;
  /** How far from the cursor letters react, in px of the design. */
  radius?: number;
  /** How long a fully hit letter keeps scrambling, in seconds. */
  duration?: number;
  /** How often a scrambling letter changes, 0-1 (higher is faster). */
  speed?: number;
  scrambleChars?: string;
  clickBurst?: boolean;
};

const START = 250; // ms before the first letter falls
const GAP = 110; // ms between letters
const FALL = 900; // ms for one letter to fall and settle
const LAND = 0.55; // the point in the fall where the letter touches down

export default function ScrambledTitle({
  text = "BANGALORE",
  left,
  top,
  radius = 220,
  duration = 1.2,
  speed = 0.5,
  scrambleChars = ".:",
  clickBurst = true,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const glyphRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const chars = [...text];

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const glyphs = glyphRefs.current.slice(0, chars.length) as HTMLSpanElement[];
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // When each letter should stop scrambling (ms, performance.now time), and when it last changed.
    const until = chars.map(() => 0);
    const changed = chars.map(() => 0);
    const waves: { x: number; y: number; t0: number; reach: number; life: number; hit: boolean[] }[] = [];
    const step = 16 / Math.max(0.05, speed); // ms between character swaps
    let raf = 0;

    const scrambleFor = (i: number, ms: number) => {
      until[i] = Math.max(until[i], performance.now() + ms);
    };

    const centres = () =>
      glyphs.map((g) => {
        const r = g.parentElement!.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      });

    // The page is scaled to fit the window, so turn design px into screen px.
    const scale = () => root.getBoundingClientRect().width / (root.offsetWidth || 1);

    const tick = () => {
      raf = 0;
      const now = performance.now();
      let busy = false;

      if (waves.length) {
        const pts = centres();
        for (let w = waves.length - 1; w >= 0; w--) {
          const wave = waves[w];
          const t = Math.min(1, (now - wave.t0) / wave.life);
          const r = wave.reach * (1 - (1 - t) * (1 - t));
          pts.forEach((p, i) => {
            const d = Math.hypot(p.x - wave.x, p.y - wave.y);
            if (!wave.hit[i] && d <= r) {
              wave.hit[i] = true;
              const strength = 1 - (0.6 * d) / wave.reach;
              scrambleFor(i, Math.max(0.2, duration * (0.2 + 0.5 * strength)) * 1000);
            }
          });
          if (t >= 1) waves.splice(w, 1);
        }
        busy = waves.length > 0;
      }

      glyphs.forEach((g, i) => {
        if (now < until[i]) {
          busy = true;
          if (now - changed[i] >= step) {
            changed[i] = now;
            g.textContent = scrambleChars[Math.floor(Math.random() * scrambleChars.length)] ?? "";
          }
        } else if (g.textContent !== chars[i]) {
          g.textContent = chars[i];
        }
      });

      if (busy) raf = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    // Intro: every letter scrambles while it falls and settles into itself as it lands.
    if (!reduce) {
      chars.forEach((_, i) => scrambleFor(i, START + i * GAP + FALL * LAND));
      wake();
    }

    let moveFrame = 0;
    let px = 0;
    let py = 0;
    const scrambleNear = () => {
      moveFrame = 0;
      const reach = radius * scale();
      centres().forEach((p, i) => {
        const d = Math.hypot(px - p.x, py - p.y);
        if (d < reach) scrambleFor(i, duration * (1 - d / reach) * 1000);
      });
      wake();
    };
    const onMove = (e: PointerEvent) => {
      px = e.clientX;
      py = e.clientY;
      if (!moveFrame) moveFrame = requestAnimationFrame(scrambleNear);
    };
    const onDown = (e: PointerEvent) => {
      if (!clickBurst || (e.pointerType === "mouse" && e.button !== 0)) return;
      let reach = 0;
      for (const p of centres()) reach = Math.max(reach, Math.hypot(p.x - e.clientX, p.y - e.clientY));
      reach += 40 * scale();
      if (waves.length > 3) waves.shift();
      waves.push({ x: e.clientX, y: e.clientY, t0: performance.now(), reach, life: 450 + reach / 1.1, hit: [] });
      wake();
    };

    if (!reduce) {
      root.addEventListener("pointermove", onMove);
      root.addEventListener("pointerdown", onDown);
    }
    return () => {
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerdown", onDown);
      cancelAnimationFrame(raf);
      cancelAnimationFrame(moveFrame);
      glyphs.forEach((g, i) => (g.textContent = chars[i]));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, radius, duration, speed, scrambleChars, clickBurst]);

  return (
    <div ref={rootRef} className="scrambled-title absolute select-none" style={{ left, top }}>
      <span className="sr-only">Bangalore</span>
      <p aria-hidden="true" className="flex items-baseline whitespace-nowrap">
        {chars.map((c, i) => (
          <span
            key={i}
            className={`st-char relative inline-block ${i === 0 ? "st-first" : ""}`}
            style={{ animationDelay: `${START + i * GAP}ms`, ["--tilt" as string]: `${i % 2 ? 6 : -6}deg` }}
          >
            {/* Keeps the letter's real width while a scramble character is showing. */}
            <span className="invisible">{c}</span>
            <span
              ref={(el) => {
                glyphRefs.current[i] = el;
              }}
              className="absolute left-1/2 top-0 -translate-x-1/2 whitespace-pre"
            >
              {c}
            </span>
          </span>
        ))}
      </p>
      <style>{`
        .scrambled-title {
          color: #1b00ad;
          font-family: var(--font-title), serif;
          font-size: 273px;
          line-height: 1;
          letter-spacing: -0.078em;
          cursor: default;
        }
        .scrambled-title .st-first {
          font-family: var(--font-title-script), cursive;
          font-size: 1.82em;
          margin-right: -0.15em;
          z-index: 1;
        }
        @keyframes letterDrop {
          0%   { transform: translateY(-140%) rotate(var(--tilt)); opacity: 0; }
          12%  { opacity: 1; }
          ${LAND * 100}% { transform: translateY(0) rotate(0deg) scale(1, 1); animation-timing-function: ease-out; }
          66%  { transform: translateY(0) scale(1.12, .8); }
          78%  { transform: translateY(-8%) scale(.96, 1.05); animation-timing-function: ease-in; }
          90%  { transform: translateY(0) scale(1.04, .95); }
          100% { transform: translateY(0) scale(1, 1); opacity: 1; }
        }
        .st-char {
          transform-origin: 50% 100%;
          animation: letterDrop ${FALL}ms cubic-bezier(.55, 0, .9, .45) both;
        }
        @media (prefers-reduced-motion: reduce) {
          .st-char { animation: none; }
        }
      `}</style>
    </div>
  );
}
