"use client";

// The day/night switch: a bulb hanging from the top of the screen. Pull it down (or
// click it) and it springs back up; the bulb goes out and the island turns to night.
// Pull again for morning.

import { useEffect, useRef, useState } from "react";
import { cordRattle, cordReady, pullSwitch } from "../_components/sfx";

const CORD = 96; // resting cord length, px
const PULL_TO_SWITCH = 30; // how far you pull before it clicks

export default function PullBulb({ night, onToggle, left = "54%" }: { night: boolean; onToggle: () => void; left?: string }) {
  const [pull, setPull] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [swing, setSwing] = useState(0); // bumps to restart the swing after a pull
  const [used, setUsed] = useState(false);
  const from = useRef<{ y: number; moved: boolean; ready: boolean } | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const click = () => {
    // A tug: down, click, and back up with a bounce.
    setPull(PULL_TO_SWITCH + 12);
    cordRattle();
    timers.current.push(
      window.setTimeout(() => {
        pullSwitch(night);
        onToggle();
        setPull(0);
        setSwing((s) => s + 1);
      }, 180),
    );
    setUsed(true);
  };

  const on = !night;

  return (
    <div className="pointer-events-none fixed top-0 z-20" style={{ left }}>
      <style>{`
        @keyframes bulbSwing { 0% { rotate: 7deg } 20% { rotate: -5deg } 40% { rotate: 3deg } 60% { rotate: -1.6deg } 80% { rotate: .6deg } 100% { rotate: 0deg } }
        @keyframes bulbIdle { 0%, 100% { rotate: -1.2deg } 50% { rotate: 1.2deg } }
        @keyframes hintBob { 0%, 100% { translate: 0 0 } 50% { translate: 0 3px } }
      `}</style>
      <div
        key={swing}
        style={{ transformOrigin: "50% 0", animation: swing ? "bulbSwing 1.4s ease-out both" : "bulbIdle 5s ease-in-out infinite" }}
      >
        {/* the cord */}
        <div
          className="mx-auto"
          style={{
            width: 2,
            height: CORD + pull,
            background: night ? "#c9c3b0" : "#3a3a3a",
            transition: dragging ? "none" : "height .55s cubic-bezier(.34,1.9,.5,1), background 1.2s",
          }}
        />
        {/* the bulb: drag it down, or click */}
        <button
          type="button"
          aria-label={night ? "Pull the light on: switch to day" : "Pull the light off: switch to night"}
          aria-pressed={night}
          className="pointer-events-auto relative -mt-px block cursor-grab touch-none select-none outline-none active:cursor-grabbing"
          style={{ width: 44, marginLeft: -21 }}
          onPointerDown={(e) => {
            from.current = { y: e.clientY, moved: false, ready: false };
            setDragging(true);
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (!from.current) return;
            const d = Math.max(0, Math.min(80, e.clientY - from.current.y));
            if (d > 3 && !from.current.moved) {
              from.current.moved = true;
              cordRattle(); // the chain starts to stretch
            }
            const ready = d >= PULL_TO_SWITCH;
            if (ready !== from.current.ready) {
              from.current.ready = ready;
              if (ready) cordReady(); // far enough: let go to switch
            }
            setPull(d);
          }}
          onPointerUp={() => {
            const f = from.current;
            from.current = null;
            setDragging(false);
            if (!f) return;
            if (!f.moved) return click();
            if (pull >= PULL_TO_SWITCH) {
              pullSwitch(night);
              onToggle();
              setSwing((s) => s + 1);
              setUsed(true);
            }
            setPull(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              click();
            }
          }}
        >
          <svg width="44" height="62" viewBox="0 0 44 62" aria-hidden style={{ overflow: "visible", display: "block" }}>
            {/* halo when lit */}
            <circle cx="22" cy="38" r="34" fill="url(#bulbHalo)" style={{ opacity: on ? 1 : 0, transition: "opacity .25s" }} />
            <defs>
              <radialGradient id="bulbHalo">
                <stop offset="0" stopColor="#ffe9a3" stopOpacity=".95" />
                <stop offset=".45" stopColor="#ffd25e" stopOpacity=".35" />
                <stop offset="1" stopColor="#ffd25e" stopOpacity="0" />
              </radialGradient>
            </defs>
            {/* cap */}
            <rect x="15" y="0" width="14" height="5" rx="1" fill="#4a4a4a" />
            <rect x="14" y="5" width="16" height="10" rx="2" fill="#8a8a8a" />
            <path d="M14 8 H30 M14 11 H30" stroke="#6b6b6b" strokeWidth="1.4" />
            {/* glass */}
            <path
              d="M16 15 C16 20 6 24 6 36 C6 47 13 54 22 54 C31 54 38 47 38 36 C38 24 28 20 28 15 Z"
              fill={on ? "#ffe17a" : "#e6e2d6"}
              stroke={on ? "#f2b632" : "#b9b4a6"}
              strokeWidth="1.5"
              style={{ transition: "fill .2s, stroke .2s" }}
            />
            {/* filament */}
            <path d="M18 22 L18 34 Q22 40 26 34 L26 22" fill="none" stroke={on ? "#f07a2a" : "#8a8476"} strokeWidth="1.4" />
            {/* shine */}
            <path d="M12 32 Q12 24 18 21" fill="none" stroke="#fff" strokeOpacity=".8" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
          {/* a little nudge until it's been used */}
          <span
            className="pointer-events-none absolute left-1/2 top-full mt-2 -translate-x-1/2 whitespace-nowrap"
            style={{
              fontFamily: "var(--font-pixel)",
              fontSize: 10,
              color: night ? "#fff3d6" : "#1b1b1b",
              opacity: used ? 0 : 0.75,
              transition: "opacity .6s",
              animation: "hintBob 1.6s ease-in-out infinite",
            }}
          >
            PULL ME ↓
          </span>
        </button>
      </div>
    </div>
  );
}
