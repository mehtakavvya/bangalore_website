"use client";

// Gravity Mouse Trail, ported from the Framer component by Harsh
// (framer.com/m/GravityMouseTrail-1-sLGSMC.js) to plain React, without Framer's runtime.
// It sits over the page as a see-through layer: photos pop out where the cursor
// moves, fall, bounce on the bottom of the screen and fade away.

import { useEffect, useRef } from "react";

type Mode = "bounce" | "freefall" | "float" | "zerog" | "burst";

type Props = {
  images: string[];
  mode?: Mode;
  imageSize?: number; // px
  spawnDistance?: number; // px of cursor travel between photos
  fallDuration?: number; // s, the gravity dial
  bounce?: number;
  drift?: number;
  rotate?: boolean;
  imageRadius?: number; // px
};

type Particle = {
  el: HTMLImageElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  size: number;
  floorY: number;
  born: number;
  settledAt: number | null;
};

// Overshooting pop-in. 0 at t=0, about 1 at t=1 with a little overshoot.
function easeOutBack(t: number) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

const MAX_ACTIVE = 70;
const POP_MS = 200;
const HOLD_MS = 350;
const FADE_MS = 550;
const ZEROG_HOLD = 1200;
const ZEROG_FADE = 900;
const MAX_LIFE = 9000;

export default function GravityMouseTrail({
  images,
  mode = "bounce",
  imageSize = 120,
  spawnDistance = 110,
  fallDuration = 1.1,
  bounce = 1.4,
  drift = 1,
  rotate = false,
  imageRadius = 12,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || images.length === 0) return;

    const gravity = 2200 / Math.max(0.3, fallDuration);
    const restitution = Math.min(0.82, bounce * 0.3);
    const bounces = mode === "bounce" || mode === "burst";
    let ay = gravity;
    if (mode === "float") ay = -gravity * 0.45;
    else if (mode === "zerog") ay = 0;

    let particles: Particle[] = [];
    let raf: number | null = null;
    let lastTime = 0;
    let last: { x: number; y: number } | null = null;
    let travel = 0;
    let pool = 0;

    const frame = (now: number) => {
      let dt = lastTime === 0 ? 0 : (now - lastTime) / 1000;
      if (dt > 0.04) dt = 0.04; // clamp after tab switches / jank
      lastTime = now;
      const W = container.clientWidth;
      const H = container.clientHeight;

      const survivors: Particle[] = [];
      for (const p of particles) {
        const age = now - p.born;
        const scale = easeOutBack(Math.min(1, age / POP_MS));
        if (p.settledAt == null) {
          if (mode === "zerog") {
            p.vx *= 0.99;
            p.vy *= 0.99;
          }
          p.vy += ay * dt;
          p.y += p.vy * dt;
          p.x += p.vx * dt;
          if (rotate) p.rot += p.vrot * dt;
          if (bounces) {
            if (p.y >= p.floorY) {
              p.y = p.floorY;
              if (Math.abs(p.vy) > 60) {
                p.vy = -p.vy * restitution;
                p.vx *= 0.7;
                p.vrot *= 0.6;
              } else {
                p.vy = 0;
                p.vx *= 0.5;
                p.settledAt = now;
              }
            }
            const maxX = Math.max(0, W - p.size);
            if (p.x < 0) {
              p.x = 0;
              p.vx = -p.vx * 0.4;
            } else if (p.x > maxX) {
              p.x = maxX;
              p.vx = -p.vx * 0.4;
            }
          }
        }

        // Lifetime and fade, per mode.
        let opacity = 1;
        let gone = false;
        if (bounces) {
          if (p.settledAt != null) {
            const since = now - p.settledAt;
            if (since > HOLD_MS) opacity = 1 - (since - HOLD_MS) / FADE_MS;
          }
        } else if (mode === "freefall") {
          if (p.y > H + p.size) gone = true;
        } else if (mode === "float") {
          if (p.y < -p.size) gone = true;
        } else if (mode === "zerog") {
          if (age > ZEROG_HOLD) opacity = 1 - (age - ZEROG_HOLD) / ZEROG_FADE;
        }
        if (age > MAX_LIFE) opacity = Math.min(opacity, 1 - (age - MAX_LIFE) / FADE_MS);
        opacity = Math.max(0, Math.min(1, opacity));
        if (opacity <= 0) gone = true;

        p.el.style.transform = `translate(${p.x}px, ${p.y}px) scale(${scale}) rotate(${p.rot}deg)`;
        p.el.style.opacity = String(opacity);
        if (gone) p.el.remove();
        else survivors.push(p);
      }
      particles = survivors;
      if (particles.length > 0) {
        raf = requestAnimationFrame(frame);
      } else {
        raf = null;
        lastTime = 0;
      }
    };

    const startLoop = () => {
      if (raf != null) return;
      lastTime = 0;
      raf = requestAnimationFrame(frame);
    };

    const createParticle = (px: number, py: number, vx: number, vy: number, isBurst: boolean) => {
      if (particles.length >= MAX_ACTIVE) return;
      const size = imageSize;
      const el = document.createElement("img");
      el.src = images[pool % images.length];
      el.alt = "";
      pool += 1;
      Object.assign(el.style, {
        position: "absolute",
        left: "0px",
        top: "0px",
        width: `${size}px`,
        height: `${size}px`,
        objectFit: "cover",
        borderRadius: `${imageRadius}px`,
        pointerEvents: "none",
        userSelect: "none",
        willChange: "transform, opacity",
        transformOrigin: "center",
      });
      container.appendChild(el);
      const x0 = px - size / 2;
      const y0 = py - size / 2;
      el.style.transform = `translate(${x0}px, ${y0}px) scale(0)`;
      const vrot = rotate ? (isBurst ? (Math.random() - 0.5) * 720 : vx * 0.06) : 0;
      particles.push({
        el,
        x: x0,
        y: y0,
        vx,
        vy,
        rot: 0,
        vrot,
        size,
        floorY: Math.max(y0, container.clientHeight - size),
        born: performance.now(),
        settledAt: null,
      });
      startLoop();
    };

    const spawnAt = (px: number, py: number, dx: number, dy: number) => {
      if (mode === "burst") {
        for (let k = 0; k < 4; k++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 160 + Math.random() * 440;
          createParticle(px, py, Math.cos(ang) * spd + dx * 4 * drift, Math.sin(ang) * spd - 140, true);
        }
      } else if (mode === "zerog") {
        createParticle(px, py, dx * 12 * drift, dy * 12 * drift, false);
      } else if (mode === "float") {
        createParticle(px, py, dx * 9 * drift, -40, false);
      } else {
        createParticle(px, py, dx * 9 * drift, 0, false);
      }
    };

    // Listen on the window so the layer can stay click-through.
    const onMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      if (!last) {
        last = { x, y };
        return;
      }
      const dx = x - last.x;
      const dy = y - last.y;
      travel += Math.hypot(dx, dy);
      last = { x, y };
      if (travel >= spawnDistance) {
        travel = 0;
        spawnAt(x, y, dx, dy);
      }
    };

    window.addEventListener("pointermove", onMove);
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (raf != null) cancelAnimationFrame(raf);
      particles.forEach((p) => p.el.remove());
      particles = [];
    };
  }, [images, mode, imageSize, spawnDistance, fallDuration, bounce, drift, rotate, imageRadius]);

  return <div ref={containerRef} aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden" />;
}
