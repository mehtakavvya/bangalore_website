"use client";

// The Namma Yatri auto: it drives itself round the island in trip order, keeping to the
// left of the road (as in India), easing to a stop at each place's door for a moment
// with the place's name over it, then setting off for the next one.

import { useEffect, useRef } from "react";
import { RIDE } from "./autoRoute";
import { KEY, WORLD } from "./islandLayout";

const W = 66; // size on the map, world px (the art is 120 × 90)
const H = 50;
const TOP_SPEED = 115; // world px a second
const STOP_FOR = 2.6; // seconds at each place
const KEEP_LEFT = 9; // px off the road's centre line

const nameOf = new Map(KEY.map((k) => [k.num, k.name]));

export default function AutoRide({ night }: { night: boolean }) {
  const pos = useRef<HTMLDivElement>(null);
  const flip = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const label = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let leg = 0;
    let s = 0; // distance along this leg
    let moving = 0; // seconds since setting off
    let wait = 0; // seconds left at a stop
    let facingLeft = false;
    let last = performance.now();
    let raf = 0;

    const at = (l: (typeof RIDE)[number], d: number): [number, number] => {
      const d2 = Math.max(0, Math.min(l.len, d));
      let k = 1;
      while (k < l.cum.length - 1 && l.cum[k] < d2) k++;
      const [x0, y0] = l.pts[k - 1];
      const [x1, y1] = l.pts[k];
      const f = (d2 - l.cum[k - 1]) / (l.cum[k] - l.cum[k - 1] || 1);
      return [x0 + (x1 - x0) * f, y0 + (y1 - y0) * f];
    };

    const place = () => {
      const l = RIDE[leg];
      const [x, y] = at(l, s);
      const [ax, ay] = at(l, s + 14);
      const [bx, by] = at(l, s - 14);
      const dx = ax - bx;
      const dy = ay - by;
      const n = Math.hypot(dx, dy) || 1;
      // keep left: the left of the way you're heading is (dy, -dx)
      const px = x + (dy / n) * KEEP_LEFT;
      const py = y + (-dx / n) * KEEP_LEFT;
      if (dx / n < -0.25) facingLeft = true;
      else if (dx / n > 0.25) facingLeft = false;
      if (pos.current) pos.current.style.transform = `translate(${px - W / 2}px, ${py - H}px)`;
      if (flip.current) flip.current.style.transform = facingLeft ? "scaleX(-1)" : "none";
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const l = RIDE[leg];
      if (wait > 0) {
        wait -= dt;
        if (wait <= 0) {
          leg = (leg + 1) % RIDE.length;
          s = 0;
          moving = 0;
          if (label.current) label.current.style.opacity = "0";
          if (body.current) body.current.style.animationPlayState = "running";
        }
      } else {
        moving += dt;
        const left = l.len - s;
        const v = TOP_SPEED * Math.max(0.08, Math.min(1, moving / 0.9, Math.sqrt(left / 50)));
        s += v * dt;
        if (s >= l.len) {
          s = l.len;
          wait = STOP_FOR;
          if (label.current) {
            label.current.textContent = nameOf.get(l.num) ?? "";
            label.current.style.opacity = "1";
          }
          if (body.current) body.current.style.animationPlayState = "paused";
        }
      }
      place();
      raf = requestAnimationFrame(tick);
    };
    place();
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div ref={pos} className="pointer-events-none absolute left-0 top-0" style={{ width: W, height: H, transformStyle: "preserve-3d", willChange: "transform" }}>
      <style>{`@keyframes autoBob { 0%, 100% { translate: 0 0 } 50% { translate: 0 -1.2px } }`}</style>
      <div className="absolute inset-0" style={{ transformOrigin: "50% 100%", transform: `rotateX(${-WORLD.tilt}deg)` }}>
        <div ref={flip} className="absolute inset-0">
          {/* headlight beam at night */}
          <span
            className="absolute rounded-[50%]"
            style={{
              left: W - 6,
              top: H * 0.5,
              width: 46,
              height: 16,
              background: "radial-gradient(closest-side at 15% 50%, rgba(255,236,170,.85), rgba(255,220,140,.25) 60%, transparent)",
              opacity: night ? 1 : 0,
              transition: "opacity 1.2s",
            }}
          />
          <div ref={body} className="absolute inset-0" style={{ animation: "autoBob .32s ease-in-out infinite" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/map/auto-ride.svg" alt="" className="absolute inset-0 h-full w-full max-w-none" draggable={false} />
          </div>
        </div>
        {/* the place it has just pulled up at */}
        <span
          ref={label}
          className="absolute left-1/2 whitespace-nowrap px-2 py-0.5"
          style={{
            bottom: H + 6,
            translate: "-50% 0",
            fontFamily: "var(--font-pixel)",
            fontSize: 13,
            background: "#fff",
            color: "#1b1b1b",
            boxShadow: "3px 3px 0 rgba(0,0,0,.25)",
            opacity: 0,
            transition: "opacity .3s",
          }}
        />
      </div>
    </div>
  );
}
