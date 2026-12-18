"use client";

// Postcard (stamp) trail, ported from the trail inside the Framer component
// "Nostalgia Stamp Footer" (framer.com/m/Nostalgia-Stamp-Footer-m8ikJV.js) to plain React,
// without Framer's runtime. Photos pop up along the cursor's path as postage stamps
// with punched edges, linger, then fade. It covers the full screen as a click-through layer.

import { useEffect, useRef, useState, type CSSProperties } from "react";

type Easing = "bouncy" | "springy" | "smooth" | "linear";
type EnterFrom = "bottom" | "top" | "left" | "right" | "centre";

type Props = {
  images: string[];
  cardSize?: number; // longest side of the photo, px
  borderWidth?: number; // paper around the photo, px
  notchSize?: number; // spacing between punches, px
  holeSize?: number; // punch diameter as a share of the spacing
  paperColor?: string;
  paperGrain?: number;
  order?: "sequential" | "random";
  spawnDistance?: number; // cursor travel between cards, px
  maxCards?: number;
  enterFrom?: EnterFrom;
  enterOffset?: number; // px
  startScale?: number;
  rotationRange?: number; // deg, plus or minus
  enterDuration?: number; // ms
  lingerDuration?: number; // ms
  exitDuration?: number; // ms
  easing?: Easing;
  exitScale?: number;
  shadowStrength?: number;
  // Elements the stamps must keep clear of (e.g. a button), with extra breathing room in px.
  avoidSelector?: string;
  avoidMargin?: number;
  onSpawn?: () => void; // called each time a stamp lands
};

type Card = { id: number; x: number; y: number; src: string; rotation: number };

const EASINGS: Record<Easing, string> = {
  bouncy: "cubic-bezier(0.34, 1.56, 0.64, 1)",
  springy: "cubic-bezier(0.22, 1.4, 0.36, 1)",
  smooth: "cubic-bezier(0.22, 1, 0.36, 1)",
  linear: "linear",
};

// Fibrous paper grain, generated inline so there is no asset to load.
const GRAIN = `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='140' height='140'><filter id='p'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/></filter><rect width='140' height='140' filter='url(%23p)'/></svg>")`;

// Modelled the way a real stamp is made: circular holes punched at even intervals
// along every edge, with one centred on each corner.
function stampClip(w: number, h: number, notchSize: number, holeSize: number) {
  const samples = 6;
  const countX = Math.max(2, Math.round(w / notchSize));
  const countY = Math.max(2, Math.round(h / notchSize));
  const px = w / countX;
  const py = h / countY;
  const rx = px * holeSize;
  const ry = py * holeSize;
  const rc = Math.min(rx, ry);
  const pts: string[] = [];
  const push = (x: number, y: number) => pts.push(`${x.toFixed(2)}px ${y.toFixed(2)}px`);
  const arc = (cx: number, cy: number, r: number, from: number, to: number, sx: number, sy: number) => {
    for (let k = 0; k <= samples; k++) {
      const t = from + ((to - from) * k) / samples;
      push(cx + sx * r * Math.cos(t), cy + sy * r * Math.sin(t));
    }
  };
  // Top edge, left to right
  push(rc, 0);
  for (let i = 1; i < countX; i++) {
    push(i * px - rx, 0);
    arc(i * px, 0, rx, Math.PI, 0, 1, 1);
  }
  push(w - rc, 0);
  arc(w, 0, rc, Math.PI, Math.PI / 2, 1, 1);
  // Right edge, top to bottom
  for (let j = 1; j < countY; j++) {
    push(w, j * py - ry);
    arc(w, j * py, ry, -Math.PI / 2, Math.PI / 2, -1, 1);
  }
  push(w, h - rc);
  arc(w, h, rc, Math.PI / 2, Math.PI, 1, -1);
  // Bottom edge, right to left
  for (let i = countX - 1; i > 0; i--) {
    push(i * px + rx, h);
    arc(i * px, h, rx, 0, Math.PI, 1, -1);
  }
  push(rc, h);
  arc(0, h, rc, 0, Math.PI / 2, 1, -1);
  // Left edge, bottom to top
  for (let j = countY - 1; j > 0; j--) {
    push(0, j * py + ry);
    arc(0, j * py, ry, Math.PI / 2, -Math.PI / 2, 1, 1);
  }
  push(0, rc);
  arc(0, 0, rc, Math.PI / 2, 0, 1, 1);
  return `polygon(${pts.join(", ")})`;
}

export default function PostcardTrail({
  images,
  cardSize = 220,
  borderWidth = 14,
  notchSize = 15,
  holeSize = 0.42,
  paperColor = "#FFFFFF",
  paperGrain = 0.1,
  order = "sequential",
  spawnDistance = 130,
  maxCards = 8,
  enterFrom = "bottom",
  enterOffset = 52,
  startScale = 0.55,
  rotationRange = 9,
  enterDuration = 760,
  lingerDuration = 1100,
  exitDuration = 520,
  easing = "bouncy",
  exitScale = 0.86,
  shadowStrength = 1.15,
  avoidSelector,
  avoidMargin = 24,
  onSpawn,
}: Props) {
  // Called each time a stamp lands (the home screen plays a soft tick). Kept in a ref so a new
  // function each render doesn't restart the trail.
  const onSpawnRef = useRef(onSpawn);
  useEffect(() => {
    onSpawnRef.current = onSpawn;
  });
  const lastRef = useRef({ x: 0, y: 0, set: false });
  const seqRef = useRef(0);
  const idRef = useRef(0);
  const [cards, setCards] = useState<Card[]>([]);
  const [ratios, setRatios] = useState<Record<string, number>>({});
  const srcKey = images.join("|");

  // Each card takes the proportions of its own photo.
  useEffect(() => {
    let cancelled = false;
    images.forEach((src) => {
      const img = new Image();
      img.onload = () => {
        if (cancelled || !img.naturalHeight) return;
        setRatios((current) => ({ ...current, [src]: img.naturalWidth / img.naturalHeight }));
      };
      img.src = src;
    });
    return () => {
      cancelled = true;
    };
  }, [srcKey]);

  useEffect(() => {
    if (images.length === 0) return;
    const total = enterDuration + lingerDuration + exitDuration;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const onMove = (event: PointerEvent) => {
      const x = event.clientX;
      const y = event.clientY;
      // No stamps near the avoided elements: a stamp is centred on the cursor, so keep the
      // cursor at least half a stamp (plus a margin) away from them before dropping one.
      if (avoidSelector) {
        const pad = cardSize / 2 + borderWidth + avoidMargin;
        for (const el of document.querySelectorAll(avoidSelector)) {
          const r = el.getBoundingClientRect();
          if (x > r.left - pad && x < r.right + pad && y > r.top - pad && y < r.bottom + pad) return;
        }
      }
      const last = lastRef.current;
      if (last.set && Math.hypot(x - last.x, y - last.y) < spawnDistance) return;
      lastRef.current = { x, y, set: true };
      const pick = order === "random" ? Math.floor(Math.random() * images.length) : seqRef.current % images.length;
      seqRef.current += 1;
      const id = idRef.current++;
      const rotation = (Math.random() * 2 - 1) * rotationRange;
      setCards((current) => {
        const next = [...current, { id, x, y, src: images[pick], rotation }];
        return next.length > maxCards ? next.slice(next.length - maxCards) : next;
      });
      onSpawnRef.current?.();
      timers.push(setTimeout(() => setCards((current) => current.filter((c) => c.id !== id)), total));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      timers.forEach(clearTimeout);
    };
  }, [srcKey, spawnDistance, maxCards, order, rotationRange, enterDuration, lingerDuration, exitDuration, avoidSelector, avoidMargin, cardSize, borderWidth]);

  const ease = EASINGS[easing];
  const offsets: Record<EnterFrom, [number, number]> = {
    bottom: [0, enterOffset],
    top: [0, -enterOffset],
    left: [-enterOffset, 0],
    right: [enterOffset, 0],
    centre: [0, 0],
  };
  const [ox, oy] = offsets[enterFrom];
  const sizeFor = (src: string) => {
    const ratio = ratios[src] || 1;
    const inner = ratio >= 1 ? { w: cardSize, h: cardSize / ratio } : { w: cardSize * ratio, h: cardSize };
    return { w: Math.round(inner.w + borderWidth * 2), h: Math.round(inner.h + borderWidth * 2) };
  };
  const s = shadowStrength;

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
      <style>{`
        @keyframes postcardIn {
          from {
            opacity: 0;
            transform: translate(-50%, -50%) translate(var(--ox), var(--oy)) scale(var(--s0)) rotate(0deg);
          }
          to {
            opacity: 1;
            transform: translate(-50%, -50%) translate(0, 0) scale(1) rotate(var(--rot));
          }
        }
        @keyframes postcardOut {
          to {
            opacity: 0;
            transform: translate(-50%, -50%) translate(0, 0) scale(var(--s1)) rotate(var(--rot));
          }
        }
        .postcard {
          position: absolute;
          will-change: transform, opacity;
          animation-name: postcardIn, postcardOut;
          animation-fill-mode: forwards, forwards;
          animation-timing-function: var(--ease), ease-in;
        }
        @media (prefers-reduced-motion: reduce) {
          .postcard { animation: none; opacity: 1; transform: translate(-50%, -50%) rotate(var(--rot)); }
        }
      `}</style>
      {cards.map((card) => {
        const { w, h } = sizeFor(card.src);
        return (
          <div
            key={card.id}
            className="postcard"
            style={
              {
                left: card.x,
                top: card.y,
                width: w,
                height: h,
                "--rot": `${card.rotation}deg`,
                "--ox": `${ox}px`,
                "--oy": `${oy}px`,
                "--s0": startScale,
                "--s1": exitScale,
                "--ease": ease,
                animationDuration: `${enterDuration}ms, ${exitDuration}ms`,
                animationDelay: `0ms, ${enterDuration + lingerDuration}ms`,
                filter: `drop-shadow(0 ${2 * s}px ${3 * s}px rgba(38,24,12,${0.28 * s})) drop-shadow(0 ${14 * s}px ${22 * s}px rgba(38,24,12,${0.35 * s})) drop-shadow(0 ${34 * s}px ${48 * s}px rgba(38,24,12,${0.22 * s}))`,
              } as CSSProperties
            }
          >
            <div
              style={{
                position: "absolute",
                inset: 0,
                clipPath: stampClip(w, h, notchSize, holeSize),
                backgroundColor: paperColor,
                backgroundImage:
                  "linear-gradient(148deg, rgba(255,255,255,0.9) 0%, rgba(255,255,255,0) 50%, rgba(120,88,52,0.08) 84%, rgba(120,88,52,0.16) 100%)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  backgroundImage: GRAIN,
                  backgroundSize: "140px 140px",
                  opacity: paperGrain,
                  mixBlendMode: "multiply",
                }}
              />
            </div>
            <div
              style={{
                position: "absolute",
                inset: borderWidth,
                backgroundImage: `url(${card.src})`,
                backgroundSize: "cover",
                backgroundPosition: "center",
                boxShadow: "inset 0 2px 5px rgba(30,18,8,0.4), inset 0 0 0 1px rgba(30,18,8,0.16)",
              }}
            />
          </div>
        );
      })}
    </div>
  );
}
