"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";

// The home-screen background, in layers so parts of it can move:
//   sky (clouds painted out) -> clouds (drift slowly side to side) -> lighthouse and houses
//   -> a yellow lighthouse beam shining down onto the sea, its pool of light sweeping along the water.
// The layers are made from scene-full.png by design/make-clouds.js.

type Rect = { x: number; y: number; w: number; h: number };

// Lamp of the lighthouse, in scene-image px.
const LAMP = { x: 1600, y: 392 };
// The visible sea, in scene-image px (above the railing, left of the island).
const SEA = { top: 702, bottom: 784, left: 300, right: 1220 };

const DRIFT = 70; // how far the clouds wander each way, px
const DRIFT_PERIOD = 46; // seconds for one full wander there and back
const SWEEP_PERIOD = 14; // seconds for the light to sweep along the water and back
const PIXEL = 6; // size of one beam "pixel", px, to match the chunky art

export default function SceneBackdrop({ scene, stageW, stageH }: { scene: Rect; stageW: number; stageH: number }) {
  const cloudsRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const clouds = cloudsRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!clouds || !canvas || !ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const W = canvas.width;
    const H = canvas.height;
    // Lamp and sea in canvas px.
    const toX = (x: number) => (x + scene.x) / PIXEL;
    const toY = (y: number) => (y + scene.y) / PIXEL;
    const lx = toX(LAMP.x);
    const ly = toY(LAMP.y);
    const seaTop = toY(SEA.top);
    const seaBottom = toY(SEA.bottom);
    const seaLeft = toX(SEA.left);
    const seaRight = toX(SEA.right);
    const seaMid = (seaTop + seaBottom) / 2;

    let raf = 0;
    let glints: { x: number; y: number; w: number; a: number }[] = [];
    let lastGlint = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const t = (now - start) / 1000;

      // Clouds: a slow wander, snapped to whole px so the pixel art stays crisp.
      const drift = reduce ? 0 : Math.round(Math.sin((t / DRIFT_PERIOD) * Math.PI * 2) * DRIFT);
      clouds.style.transform = `translate3d(${drift}px,0,0)`;

      // Where the light lands on the water: it sweeps slowly along the sea and back.
      const sweep = reduce ? 0.3 : Math.sin((t / SWEEP_PERIOD) * Math.PI * 2);
      const hit = seaLeft + ((sweep + 1) / 2) * (seaRight - seaLeft);
      // Farther away from the lighthouse the light spreads wider and gets a little softer.
      const far = (lx - hit) / (lx - seaLeft);
      const pulse = reduce ? 1 : 0.9 + 0.1 * Math.sin(t * 2.3);
      ctx.clearRect(0, 0, W, H);

      // A narrow yellow beam from the lamp down onto the water, faint over the sky.
      const halfLamp = 6 / PIXEL;
      const halfSea = (40 + 90 * far) / PIXEL;
      const beam = ctx.createLinearGradient(lx, ly, hit, seaMid);
      beam.addColorStop(0, `rgba(255, 221, 92, ${0.55 * pulse})`);
      beam.addColorStop(0.6, `rgba(255, 214, 80, ${0.18 * pulse})`);
      beam.addColorStop(1, `rgba(255, 214, 80, ${0.32 * pulse})`);
      ctx.fillStyle = beam;
      ctx.beginPath();
      ctx.moveTo(lx, ly - halfLamp);
      ctx.lineTo(lx, ly + halfLamp);
      ctx.lineTo(hit + halfSea, seaMid);
      ctx.lineTo(hit - halfSea, seaMid);
      ctx.closePath();
      ctx.fill();

      // The lamp itself, glowing yellow.
      const glowR = 30 / PIXEL;
      const glow = ctx.createRadialGradient(lx, ly, 0, lx, ly, glowR);
      glow.addColorStop(0, `rgba(255, 236, 140, ${0.95 * pulse})`);
      glow.addColorStop(0.5, `rgba(255, 216, 90, ${0.45 * pulse})`);
      glow.addColorStop(1, "rgba(255, 210, 80, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(lx - glowR, ly - glowR, glowR * 2, glowR * 2);

      // On the water only: a pool of yellow light and little glints that flicker.
      ctx.save();
      ctx.beginPath();
      ctx.rect(seaLeft, seaTop, seaRight - seaLeft, seaBottom - seaTop);
      ctx.clip();
      const poolW = (150 + 160 * far) / PIXEL;
      const pool = ctx.createRadialGradient(hit, seaMid, 0, hit, seaMid, poolW);
      pool.addColorStop(0, `rgba(255, 220, 95, ${0.6 * pulse})`);
      pool.addColorStop(0.5, `rgba(255, 214, 85, ${0.25 * pulse})`);
      pool.addColorStop(1, "rgba(255, 214, 85, 0)");
      ctx.fillStyle = pool;
      ctx.fillRect(hit - poolW, seaTop, poolW * 2, seaBottom - seaTop);

      if (now - lastGlint > 140) {
        lastGlint = now;
        glints = [];
        for (let i = 0; i < 18; i++) {
          const gx = hit + (Math.random() * 2 - 1) * poolW;
          const gy = seaTop + Math.random() * (seaBottom - seaTop);
          glints.push({ x: gx, y: gy, w: 1 + Math.floor(Math.random() * 4), a: 1 - Math.abs(gx - hit) / poolW });
        }
      }
      for (const g of glints) {
        ctx.fillStyle = `rgba(255, 240, 160, ${0.9 * g.a})`;
        ctx.fillRect(Math.round(g.x), Math.round(g.y), g.w, 1);
      }
      ctx.restore();

      if (!reduce) raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [scene.x, scene.y]);

  const layer = { left: scene.x, top: scene.y, width: scene.w, height: scene.h };
  const img = (src: string, preload = false) => (
    <Image
      src={src}
      alt=""
      width={scene.w}
      height={scene.h}
      unoptimized
      preload={preload}
      className="absolute left-0 top-0 max-w-none"
      style={{ width: scene.w, height: scene.h }}
    />
  );

  return (
    <div aria-hidden="true">
      <div className="absolute" style={layer}>
        {img("/images/scene/sky.png", true)}
      </div>
      <div ref={cloudsRef} className="absolute will-change-transform" style={layer}>
        {img("/images/scene/clouds.png", true)}
      </div>
      <div className="absolute" style={layer}>
        {img("/images/scene/front.png", true)}
      </div>
      <canvas
        ref={canvasRef}
        width={Math.ceil(stageW / PIXEL)}
        height={Math.ceil(stageH / PIXEL)}
        className="pointer-events-none absolute left-0 top-0"
        style={{ width: stageW, height: stageH, imageRendering: "pixelated" }}
      />
    </div>
  );
}
