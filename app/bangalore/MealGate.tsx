"use client";

// "Namma Bengaluru!": the screen the ticket lands on (Figma frame "MacBook Pro 16" - 2", node 2:8).
// South Indian dishes float around a banana leaf; drag each one onto the leaf to serve yourself
// a meal, and the full leaf opens the map. "skip to the map" goes straight there.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { pick, serve as serveSound, startWelcome } from "./mealSound";
import { useTall } from "../_components/useTall";

const STAGE_W = 1728;
const STAGE_H = 1117;
const PAPER = "#fff6e6";
const MAP_HREF = "/map";

type Box = { x: number; y: number; w: number; h: number };

// Where each dish floats to start with (its place in the Figma frame) and its spot on the leaf.
// Spots are spread over the whole leaf, so the full meal covers it.
const DISHES: { id: string; name: string; src: string; home: Box; spot: Box; fit?: CSSProperties }[] = [
  { id: "sambar", name: "Sambar", src: "/images/meal/sambar.png", home: { x: 45, y: 678, w: 153, h: 153 }, spot: { x: 604, y: 566, w: 150, h: 150 } },
  { id: "idli", name: "Idli", src: "/images/meal/idli.png", home: { x: 1438, y: 198, w: 125, h: 125 }, spot: { x: 722, y: 508, w: 140, h: 140 } },
  {
    id: "dosa",
    name: "Masala dosa",
    src: "/images/meal/dosa.png",
    home: { x: 791, y: 132, w: 114, h: 141 },
    spot: { x: 806, y: 636, w: 124, h: 153 },
    fit: { objectFit: "cover", objectPosition: "left center" },
  },
  { id: "vada", name: "Medu vada", src: "/images/meal/vada.png", home: { x: 181, y: 163, w: 219, h: 219 }, spot: { x: 946, y: 630, w: 146, h: 146 } },
  { id: "chutney", name: "Coconut chutney", src: "/images/meal/chutney.png", home: { x: 1220, y: 810, w: 196, h: 196 }, spot: { x: 908, y: 500, w: 140, h: 140 } },
];

// Where each dish swoops in from at the start (offsets from its home, in design pixels).
const ENTER_FROM = [
  { x: -320, y: 120 },
  { x: 360, y: -120 },
  { x: 0, y: -340 },
  { x: -320, y: -220 },
  { x: 320, y: 260 },
];

// The leaf (Figma node 66:16) is a 691px square image; the leaf itself fills roughly this ellipse.
const LEAF = { x: 518, y: 314, size: 691 };
const LEAF_HIT = { cx: 862, cy: 660, rx: 280, ry: 185 };

// Two arrangements of the same scene: the Figma frame for wide screens, and a tall one for
// phones and tablets held upright (title on top, the leaf in the middle, dishes down both sides,
// me at the bottom). The leaf's dish spots move with the leaf.
type Layout = {
  w: number;
  h: number;
  title: { top: number; size: number };
  me: { x: number; y: number };
  leaf: { x: number; y: number };
  cta: { x: number; y: number };
  homes: Box[]; // in DISHES order
};
const WIDE: Layout = {
  w: STAGE_W,
  h: STAGE_H,
  title: { top: 323, size: 119.818 },
  me: { x: 181, y: 487 },
  leaf: { x: LEAF.x, y: LEAF.y },
  cta: { x: 864 - 290, y: 850 },
  homes: DISHES.map((d) => d.home),
};
const TALL: Layout = {
  w: 1000,
  h: 1720,
  title: { top: 150, size: 94 },
  me: { x: 40, y: 1080 },
  leaf: { x: 154, y: 360 },
  cta: { x: 210, y: 900 },
  homes: [
    { x: 28, y: 700, w: 160, h: 160 }, // sambar
    { x: 836, y: 420, w: 136, h: 136 }, // idli
    { x: 44, y: 410, w: 120, h: 148 }, // dosa
    { x: 806, y: 660, w: 176, h: 176 }, // vada
    { x: 620, y: 1240, w: 210, h: 210 }, // chutney
  ],
};

export default function MealGate() {
  const router = useRouter();
  const stageRef = useRef<HTMLDivElement>(null);
  const scaleRef = useRef(1);
  const [served, setServed] = useState<Record<string, { fx: number; fy: number }>>({});
  const [dragging, setDragging] = useState<string | null>(null);
  const [overLeaf, setOverLeaf] = useState(false);
  const [done, setDone] = useState(false);
  const [hint, setHint] = useState(0);
  const drag = useRef<{ id: string; sx: number; sy: number; el: HTMLElement; moved: boolean } | null>(null);
  const tall = useTall();
  const L = tall ? TALL : WIDE;
  // How far the leaf (and every spot on it) has moved from the Figma frame.
  const sx = L.leaf.x - LEAF.x;
  const sy = L.leaf.y - LEAF.y;
  const hitCx = LEAF_HIT.cx + sx;
  const hitCy = LEAF_HIT.cy + sy;
  const homeOf = (id: string) => L.homes[DISHES.findIndex((d) => d.id === id)];
  const spotOf = (id: string) => {
    const p = DISHES.find((d) => d.id === id)!.spot;
    return { ...p, x: p.x + sx, y: p.y + sy };
  };

  // Fit the whole Figma frame on screen, centred. The dotted sky behind fills the rest.
  useEffect(() => {
    const fit = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const s = Math.min(vw / L.w, vh / L.h);
      scaleRef.current = s;
      if (stageRef.current) {
        stageRef.current.style.transform = `translate(${(vw - L.w * s) / 2}px, ${(vh - L.h * s) / 2}px) scale(${s})`;
      }
    };
    fit();
    window.addEventListener("resize", fit);
    router.prefetch(MAP_HREF);
    return () => window.removeEventListener("resize", fit);
  }, [router, L]);

  // A short, sweet bell welcome as the screen opens.
  useEffect(() => startWelcome(), []);

  const count = DISHES.filter((d) => served[d.id]).length;

  // The leaf is full: a happy little bounce, then off to the map.
  useEffect(() => {
    if (count === DISHES.length) setDone(true);
  }, [count]);
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => router.push(MAP_HREF), 2600);
    return () => clearTimeout(t);
  }, [done, router]);

  const onLeaf = (clientX: number, clientY: number) => {
    const r = stageRef.current?.getBoundingClientRect();
    if (!r) return false;
    const s = scaleRef.current;
    const x = (clientX - r.left) / s;
    const y = (clientY - r.top) / s;
    return ((x - hitCx) / LEAF_HIT.rx) ** 2 + ((y - hitCy) / LEAF_HIT.ry) ** 2 <= 1;
  };

  // fx/fy: where the dish was let go, relative to its spot, so it glides in from there.
  const serve = (id: string, fx = 0, fy = 0) => setServed((m) => ({ ...m, [id]: { fx, fy } }));

  const down = (id: string) => (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (served[id] || done) return;
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    drag.current = { id, sx: e.clientX, sy: e.clientY, el: e.currentTarget, moved: false };
    setDragging(id);
    pick();
  };
  const move = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    const s = scaleRef.current;
    const dx = (e.clientX - d.sx) / s;
    const dy = (e.clientY - d.sy) / s;
    if (Math.abs(dx) + Math.abs(dy) > 4) d.moved = true;
    d.el.style.translate = `${dx}px ${dy}px`;
    setOverLeaf(onLeaf(e.clientX, e.clientY));
  };
  const up = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    const hit = onLeaf(e.clientX, e.clientY);
    // A plain click (no drag) also serves the dish, so it works without dragging too.
    if (hit || !d.moved) {
      // Start the glide to the leaf from where it was let go.
      const s = scaleRef.current;
      const home = homeOf(d.id);
      const spot = spotOf(d.id);
      const fromX = home.x + (e.clientX - d.sx) / s;
      const fromY = home.y + (e.clientY - d.sy) / s;
      d.el.style.translate = "";
      serve(d.id, fromX - spot.x, fromY - spot.y);
      serveSound(); // the same warm "yes!" chime for every dish
    } else {
      d.el.style.translate = "";
    }
    setDragging(null);
    setOverLeaf(false);
  };

  return (
    <main className="fixed inset-0 select-none overflow-hidden" style={{ background: "#2f5fd0" }}>
      <style>{`
        @keyframes mealSky { from { transform: scale(1.15); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        @keyframes mealCover { from { opacity: 1; } to { opacity: 0; visibility: hidden; } }
        @keyframes mealTitle { from { opacity: 0; transform: translateY(40px) scale(.9); } to { opacity: 1; transform: none; } }
        /* The leaf is laid down on the table: it slides up from below, turning, and settles. */
        @keyframes mealLeaf {
          0% { opacity: 0; transform: translateY(520px) rotate(-28deg) scale(.7); }
          60% { opacity: 1; transform: translateY(-14px) rotate(3deg) scale(1.03); }
          80% { transform: translateY(4px) rotate(-1deg) scale(.995); }
          100% { opacity: 1; transform: none; }
        }
        @keyframes mealNote { from { opacity: 0; clip-path: inset(0 100% 0 0); } to { opacity: 1; clip-path: inset(0 0 0 0); } }
        @keyframes mealMe { 0% { opacity: 0; transform: translateY(260px); } 70% { opacity: 1; transform: translateY(-12px); } 100% { opacity: 1; transform: none; } }
        /* Each dish swoops in from off to the side, with a spin, then floats. */
        @keyframes mealDishIn {
          0% { opacity: 0; transform: translate(var(--ex), var(--ey)) rotate(-40deg) scale(.4); }
          70% { opacity: 1; transform: translate(0, 0) rotate(6deg) scale(1.06); }
          100% { opacity: 1; transform: none; }
        }
        @keyframes mealFloat {
          0%, 100% { transform: translateY(0) rotate(var(--r0)); }
          50% { transform: translateY(-16px) rotate(var(--r1)); }
        }
        /* From where it was dropped to its spot on the leaf, with a little plop. */
        @keyframes mealServe {
          0% { transform: translate(var(--fx, 0px), var(--fy, 0px)) scale(1.1); }
          70% { transform: translate(0, 0) scale(1.08); }
          85% { transform: translate(0, 0) scale(.94); }
          100% { transform: none; }
        }
        @keyframes mealSteam { 0% { opacity: 0; transform: translate(-50%, 6px) scale(.6); } 30% { opacity: .9; } 100% { opacity: 0; transform: translate(-50%, -40px) scale(1.2); } }
        @keyframes mealFull { 0%, 100% { transform: none; } 30% { transform: translateY(-18px) rotate(-2deg) scale(1.04); } 60% { transform: translateY(4px) rotate(1deg); } }
        @keyframes mealAway { to { opacity: 1; } }
        @keyframes mealWipe { from { clip-path: circle(0 at 50% 60%); } to { clip-path: circle(150% at 50% 60%); } }
        @keyframes mealFadeIn { from { opacity: 0; } to { opacity: 1; } }

        .meal-sky { animation: mealSky 1.6s cubic-bezier(.22,1,.36,1) both; }
        @keyframes mealCtaIn { 0% { opacity: 0; transform: translateY(60px) scale(.8); } 70% { opacity: 1; transform: translateY(-6px) scale(1.03); } 100% { opacity: 1; transform: none; } }
        @keyframes mealCtaBob { 0%, 100% { transform: translateY(0) rotate(-1.5deg); } 50% { transform: translateY(-5px) rotate(1deg); } }
        @keyframes mealHint { 0%, 100% { rotate: 0deg; } 20% { rotate: -12deg; } 45% { rotate: 10deg; } 70% { rotate: -6deg; } }
        @keyframes mealPlate { 0% { transform: scale(.4); } 60% { transform: scale(1.35); } 100% { transform: scale(1); } }
        .meal-cta-in { animation: mealCtaIn .9s cubic-bezier(.34,1.3,.64,1) 2.2s both; z-index: 20; }
        .meal-cta {
          padding: 14px 28px 14px; border-radius: 999px; background: #fff6e6; color: #020087;
          border: 3px solid #020087; box-shadow: 0 6px 0 #020087, inset 0 0 0 4px #fff6e6, inset 0 0 0 6px #f4a6bd;
          font-family: var(--font-gaegu); font-weight: 700; font-size: 40px; line-height: 1;
          animation: mealCtaBob 3s ease-in-out infinite; cursor: pointer;
          transition: transform .2s cubic-bezier(.34,1.56,.64,1), box-shadow .2s, background .2s;
        }
        .meal-cta:hover { animation-play-state: paused; transform: translateY(-4px) rotate(0deg) scale(1.03); box-shadow: 0 10px 0 #020087, inset 0 0 0 4px #fff6e6, inset 0 0 0 6px #f4a6bd; }
        .meal-cta:active { transform: translateY(4px); box-shadow: 0 2px 0 #020087, inset 0 0 0 4px #fff6e6, inset 0 0 0 6px #f4a6bd; }
        .meal-cta:focus-visible { outline: 3px dashed #fff; outline-offset: 6px; }
        .meal-cta.is-done { background: #c8e6a8; box-shadow: 0 6px 0 #020087, inset 0 0 0 4px #c8e6a8, inset 0 0 0 6px #fff; }
        .meal-plate { width: 18px; height: 18px; border-radius: 50%; border: 2.5px solid #020087; background: transparent; }
        .meal-plate.full { background: #4f9a2c; animation: mealPlate .45s cubic-bezier(.34,1.56,.64,1) both; }
        .meal-dish.hint { animation: mealHint .7s ease both; }
        .meal-title { animation: mealTitle 1s cubic-bezier(.34,1.4,.64,1) .35s both; }
        .meal-leaf { animation: mealLeaf 1.3s cubic-bezier(.22,1,.36,1) .55s both; transform-origin: 50% 60%; }
        .meal-leaf.full { animation: mealFull .9s ease both; }
        .meal-note { animation: mealNote 1s steps(14) 1.6s both; }
        .meal-me { animation: mealMe 1s cubic-bezier(.22,1,.36,1) .8s both; }
        .meal-dish-in { animation: mealDishIn 1s cubic-bezier(.34,1.3,.64,1) both; }
        .meal-float { animation: mealFloat var(--dur) ease-in-out infinite; }
        .meal-dish { cursor: grab; touch-action: none; transition: filter .2s, scale .25s cubic-bezier(.34,1.56,.64,1); }
        .meal-dish:hover .meal-float, .meal-dish:focus-visible .meal-float { animation-play-state: paused; }
        .meal-dish:hover { scale: 1.08; filter: drop-shadow(0 14px 14px rgba(10,20,80,.3)); }
        .meal-dish:focus-visible { outline: 3px dashed #fff; outline-offset: 6px; border-radius: 50%; }
        .meal-dish.dragging { cursor: grabbing; scale: 1.15; z-index: 30; filter: drop-shadow(0 22px 18px rgba(10,20,80,.35)); }
        .meal-dish.dragging .meal-float { animation-play-state: paused; }
        .meal-dish.served { cursor: default; animation: mealServe .55s cubic-bezier(.34,1.2,.64,1) both; }
        .meal-steam { animation: mealSteam 1.1s ease-out both; }
        .meal-skip { animation: mealFadeIn .8s ease 2.6s both; }
        .meal-glow { transition: opacity .25s; }
        .meal-wipe { animation: mealWipe 1s cubic-bezier(.65,0,.35,1) 1.5s both; }
        .meal-done-text { animation: mealFadeIn .4s ease both; }
        @media (prefers-reduced-motion: reduce) {
          .meal-sky, .meal-title, .meal-leaf, .meal-note, .meal-me, .meal-dish-in, .meal-float, .meal-dish.served, .meal-skip { animation: none; }
          .meal-cta-in, .meal-cta, .meal-dish.hint { animation: none; }
        }
      `}</style>

      {/* The dotted blue sky, filling the whole screen. */}
      <div
        aria-hidden
        className="meal-sky absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: "url(/images/meal/bg-dots.webp)" }}
      />

      <div ref={stageRef} className="absolute left-0 top-0 origin-top-left" style={{ width: L.w, height: L.h }}>
        <h1
          className="meal-title absolute w-full text-center leading-none"
          style={{ top: L.title.top, fontFamily: "var(--font-cal)", fontSize: L.title.size, color: "#020087" }}
        >
          Namma Bengaluru!
        </h1>

        {/* Me, doing a namaste. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/meal/me-namaste.png"
          alt="Caricature of me doing a namaste"
          draggable={false}
          className="meal-me absolute max-w-none"
          style={{ left: L.me.x, top: L.me.y, width: 426, height: 639.77, imageRendering: "pixelated" }}
        />

        {/* The banana leaf. */}
        <div
          className={`meal-leaf absolute ${done ? "full" : ""}`}
          style={{ left: L.leaf.x, top: L.leaf.y, width: LEAF.size, height: LEAF.size }}
        >
          {/* A soft glow under the leaf while a dish is held over it. */}
          <div
            aria-hidden
            className="meal-glow absolute rounded-[50%]"
            style={{
              left: LEAF_HIT.cx - LEAF.x - 250,
              top: LEAF_HIT.cy - LEAF.y - 150,
              width: 500,
              height: 300,
              background: "radial-gradient(closest-side, rgba(255,250,200,.75), rgba(255,250,200,0))",
              opacity: overLeaf ? 1 : dragging ? 0.45 : 0,
            }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/meal/leaf.png" alt="A banana leaf" draggable={false} className="absolute inset-0 h-full w-full" />

        </div>

        {/* The dishes. */}
        {DISHES.map((d, i) => {
          const isServed = !!served[d.id];
          const box = isServed ? spotOf(d.id) : L.homes[i];
          return (
            <div
              key={d.id}
              className="meal-dish-in absolute"
              style={
                {
                  left: box.x,
                  top: box.y,
                  width: box.w,
                  height: box.h,
                  zIndex: dragging === d.id ? 30 : isServed ? 5 : 10,
                  "--ex": `${ENTER_FROM[i].x}px`,
                  "--ey": `${ENTER_FROM[i].y}px`,
                  animationDelay: `${1.3 + i * 0.14}s`,
                } as CSSProperties
              }
            >
              <button
                type="button"
                aria-label={isServed ? `${d.name}, served` : `Serve the ${d.name}`}
                disabled={isServed || done}
                onPointerDown={down(d.id)}
                onPointerMove={move}
                onPointerUp={up}
                onPointerCancel={up}
                onKeyDown={(e) => {
                  if ((e.key === "Enter" || e.key === " ") && !isServed) {
                    e.preventDefault();
                    serve(d.id);
                  }
                }}
                /* The key restarts the "pick me!" wiggle each time the note is clicked. */
                key={isServed ? "served" : `hint-${hint}`}
                style={isServed ? ({ "--fx": `${served[d.id].fx}px`, "--fy": `${served[d.id].fy}px` } as CSSProperties) : undefined}
                className={`meal-dish block h-full w-full ${dragging === d.id ? "dragging" : ""} ${isServed ? "served" : hint ? "hint" : ""}`}
              >
                <span
                  className={`${isServed ? "" : "meal-float"} block h-full w-full`}
                  style={
                    {
                      "--dur": `${3.2 + i * 0.45}s`,
                      "--r0": `${[-4, 3, -2, 5, -3][i]}deg`,
                      "--r1": `${[3, -4, 4, -2, 4][i]}deg`,
                      animationDelay: `${-i * 0.7}s`,
                    } as CSSProperties
                  }
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={d.src}
                    alt=""
                    draggable={false}
                    className="pointer-events-none block h-full w-full"
                    style={{ objectFit: "contain", ...d.fit }}
                  />
                </span>
                {isServed && (
                  <span
                    aria-hidden
                    className="meal-steam pointer-events-none absolute left-1/2 top-0 text-3xl text-white"
                    style={{ textShadow: "0 0 8px rgba(255,255,255,.8)" }}
                  >
                    ~ ~
                  </span>
                )}
              </button>
            </div>
          );
        })}

        {/* "make yourself a meal to start" (Figma node 66:5), under the leaf, as a little cream
            button with a row of plates that fill up as you serve. Clicking it makes the dishes
            wiggle "pick me!"; once the leaf is full it opens the map. */}
        <div className="meal-cta-in absolute" style={{ left: L.cta.x, top: L.cta.y, width: 580 }}>
          <button
            type="button"
            aria-live="polite"
            onClick={() => {
              if (done) {
                router.push(MAP_HREF);
                return;
              }
              setHint((h) => h + 1);
            }}
            className={`meal-cta block w-full ${done ? "is-done" : ""}`}
          >
            <span className="meal-cta-label block">
              {done ? "oota aytu! open the map →" : "make yourself a meal to start"}
            </span>
            <span aria-label={`${count} of ${DISHES.length} served`} className="mt-2 flex items-center justify-center gap-2">
              {DISHES.map((d) => (
                <span key={d.id} className={`meal-plate ${served[d.id] ? "full" : ""}`} />
              ))}
            </span>
          </button>
        </div>
      </div>

      <Link
        href={MAP_HREF}
        className="meal-skip absolute bottom-[72px] right-5 z-40 rounded-full px-4 py-2 text-lg text-[#020087] underline decoration-dotted underline-offset-4 hover:bg-white/60"
        style={{ fontFamily: "var(--font-gaegu)", fontWeight: 700, background: "rgba(255,255,255,.75)" }}
      >
        skip to the map →
      </Link>

      {/* The full leaf opens out into the map. */}
      {done && <div aria-hidden className="meal-wipe pointer-events-none absolute inset-0 z-50" style={{ background: PAPER }} />}
    </main>
  );
}
