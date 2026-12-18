"use client";

// "Namma Bengaluru at a glance": the tilted island map of my trip.
// Hover a place to lift it and see a little pixel note of what it had in store;
// tap a number to open its postcards.

import { createPortal } from "react-dom";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, createContext, useContext } from "react";
import { cardBack, cardFlick, mapUnlock, placeTap, startXmasMusic } from "../_components/sfx";
import { ABOUT, AIRPORT_NUM, ISLET, ITEMS, KEY, KEY_BOX, STAGE, WORLD, artSrc, type Spot, type Art } from "./islandLayout";
import { STOPS, outfitSrc, placeById, type Outfit } from "./trip";
import { PlaceLife } from "./people";
import PullBulb from "./bulb";
import { useNarrow, useTall } from "../_components/useTall";
import { PHOTO_CARDS, type PhotoCard } from "./postcards";
import AutoRide from "./AutoRide";
import { Birds, Clouds, Lamps, Stars, Walkers } from "./ambient";
import { RoofSanta, SantaSleigh, SpotLights, TownTree, TreeLights, XmasStyles } from "./christmas";

const INK = "#1b1b1b";
const CORAL = "#ef5a3c";
const CREAM = "#f6f3ea";
const PAPER = "#fffdf7";
const NIGHT_SKY = "#1d2447";
/** Whether it's night, for the art that swaps to its lit-up night version. */
const NightCtx = createContext(false);

/** A map picture that crossfades to its night version (windows lit, colours dimmed). */
function Art({ src, style, className = "" }: { src: string; style: CSSProperties; className?: string }) {
  const night = useContext(NightCtx);
  const nightSrc = src.replace(/\.webp$/, "-night.webp");
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" draggable={false} className={`absolute max-w-none select-none ${className}`} style={style} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={nightSrc}
        alt=""
        draggable={false}
        className={`pointer-events-none absolute max-w-none select-none ${className}`}
        style={{ ...style, opacity: night ? 1 : 0, transition: "opacity 1.2s ease" }}
      />
    </>
  );
}

const GROUND = { w: 2288, h: 1773 }; // the ground image, island plus 40 px padding

const keyByNum = new Map(KEY.map((k) => [k.num, k]));

export default function IslandMap() {
  const [fit, setFit] = useState<{ s: number; x: number; y: number; h: number } | null>(null);
  // Phones and upright tablets: the title on top, the island across the full width, and the
  // key below it as a grid of big buttons (the page scrolls if it needs to).
  const tall = useTall();
  const scale = fit?.s ?? 0.5;
  const [hovered, setHovered] = useState<number | null>(null);
  const [open, setOpenState] = useState<number | null>(null);
  // Opening a place (from the map, the key or the prev/next pills) makes a little "pop".
  const setOpen = useCallback((n: number) => {
    placeTap();
    setOpenState(n);
  }, []);
  // The map has just been unlocked: a little magic sparkle.
  useEffect(() => mapUnlock(), []);
  const [night, setNight] = useState(false);
  // At night the town is Christmassy, with a quiet music box playing.
  useEffect(() => (night ? startXmasMusic() : undefined), [night]);
  const [tip, setTip] = useState<{ num: number; x: number; y: number } | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [spotEls] = useState(() => new Map<number, HTMLElement>());

  // Fit the whole map (the tilted island, title, key and airport) to the window, as big
  // as it can go without cutting anything off. The island is wider than the stage, so
  // measure where it actually lands once tilted.
  useLayoutEffect(() => {
    const measure = () => {
      const stage = stageRef.current;
      const ground = stage?.querySelector("[data-ground]");
      if (!stage || !ground) return;
      const st = stage.getBoundingClientRect();
      const k = st.width / STAGE.w;
      const g = ground.getBoundingClientRect();
      const gl = (g.left - st.left) / k;
      const gt = (g.top - st.top) / k;
      const gr = (g.right - st.left) / k;
      const gb = (g.bottom - st.top) / k;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (tall) {
        // Just the island (and the airport islet), as wide as the screen.
        const box = { l: gl, t: Math.min(gt, ISLET.y), r: Math.max(gr, ISLET.x + ISLET.w), b: gb };
        const pad = 8;
        const bw = box.r - box.l + pad * 2;
        const bh = box.b - box.t + pad * 2;
        const s = vw / bw;
        setFit({ s, x: -(box.l - pad) * s, y: -(box.t - pad) * s, h: bh * s });
        return;
      }
      const box = {
        l: Math.min(0, gl),
        t: Math.min(0, gt),
        r: Math.max(KEY_BOX.x + KEY_BOX.w, gr),
        b: Math.max(STAGE.h, gb),
      };
      const pad = 16;
      const bw = box.r - box.l + pad * 2;
      const bh = box.b - box.t + pad * 2;
      const s = Math.min(vw / bw, vh / bh);
      setFit({ s, x: (vw - bw * s) / 2 - (box.l - pad) * s, y: (vh - bh * s) / 2 - (box.t - pad) * s, h: vh });
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [tall]);

  // Put the note beside the hovered place: to its right, or to its left near the key.
  useLayoutEffect(() => {
    const el = hovered === null ? null : spotEls.get(hovered);
    const stage = stageRef.current;
    if (!el || !stage || hovered === null) return setTip(null);
    const s = stage.getBoundingClientRect();
    const k = s.width / STAGE.w;
    const r = el.getBoundingClientRect();
    const left = (r.left - s.left) / k;
    const right = (r.right - s.left) / k;
    const top = (r.top - s.top) / k;
    const x = right + 14 + TIP_W < KEY_BOX.x - 10 ? right + 14 : left - 14 - TIP_W;
    const y = Math.max(16, Math.min(STAGE.h - 230, top + 10));
    setTip({ num: hovered, x, y });
  }, [hovered, scale, spotEls]);

  return (
    <main
      className={`fixed inset-0 ${tall ? "overflow-y-auto overflow-x-hidden" : "overflow-hidden"}`}
      style={{ background: night ? NIGHT_SKY : CREAM, color: INK, transition: "background 1.4s" }}
    >
      <div className="pointer-events-none fixed inset-0">
        <Stars night={night} />
      </div>
      <XmasStyles />
      {tall && (
        <header className="relative px-5 pb-2 pt-7" style={{ minHeight: 190, paddingRight: "34%" }}>
          <TitleText night={night} size={Math.min(52, 34 + (fit ? fit.s * 40 : 0))} />
        </header>
      )}
      <div className={tall ? "relative overflow-hidden" : "contents"} style={tall ? { height: fit?.h ?? 300 } : undefined}>
      <div
        ref={stageRef}
        className="absolute left-0 top-0"
        style={{
          width: STAGE.w,
          height: STAGE.h,
          transformOrigin: "0 0",
          transform: fit ? `translate(${fit.x}px, ${fit.y}px) scale(${fit.s})` : "scale(.5)",
          opacity: fit ? 1 : 0,
        }}
      >
        {/* At night the island dims and turns blue; the lights are drawn on top. */}
        <div
          className="absolute inset-0"
          style={{ filter: "none" }}
        >
          <NightCtx.Provider value={night}>
            <Scene hovered={hovered} onHover={setHovered} onOpen={setOpen} interactive spotEls={spotEls} night={night} />
          </NightCtx.Provider>
        </div>
        <Clouds night={night} />
        <Birds night={night} />
        <SantaSleigh night={night} />
        {!tall && <Title night={night} />}
        {!tall && <KeyCard night={night} hovered={hovered} onHover={setHovered} onOpen={setOpen} />}
        {tip && !tall && <InfoBox key={tip.num} num={tip.num} x={tip.x} y={tip.y} />}
      </div>
      </div>
      {tall && (
        <div className="relative px-4 pb-24 pt-4">
          <KeyCard night={night} hovered={hovered} onHover={setHovered} onOpen={setOpen} flow />
        </div>
      )}

      {/* Day and night switch: a hanging bulb you pull. On tall screens it hangs at the right,
          clear of the title. */}
      <PullBulb night={night} onToggle={() => setNight((n) => !n)} left={tall ? "80%" : "54%"} />

      {/* Opened over everything, the corner sound button included. */}
      {open !== null && createPortal(<Postcards key={open} num={open} onClose={() => setOpenState(null)} onGo={setOpen} />, document.body)}
    </main>
  );
}

// ── The island ──────────────────────────────────────────────────────────────
type SceneProps = {
  hovered: number | null;
  onHover: (n: number | null) => void;
  onOpen: (n: number) => void;
  interactive?: boolean;
  spotEls?: Map<number, HTMLElement>;
  night?: boolean;
};

function Scene({ hovered, onHover, onOpen, interactive, spotEls, night = false }: SceneProps) {
  const billboard = (lift: boolean): CSSProperties => ({
    transformOrigin: "50% 100%",
    transform: `rotateX(${-WORLD.tilt}deg) translateY(${lift ? -12 : 0}px) scale(${lift ? 1.05 : 1})`,
    transition: "transform .35s cubic-bezier(.34,1.56,.64,1)",
  });

  return (
    <div className="absolute inset-0" style={{ perspective: STAGE.perspective }}>
      <div
        className="absolute"
        style={{
          left: WORLD.x,
          top: WORLD.y,
          width: WORLD.w,
          height: WORLD.h,
          transformStyle: "preserve-3d",
          transform: `translateZ(${WORLD.z}px) rotateX(${WORLD.tilt}deg)`,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          data-ground
          src="/images/map/ground.webp"
          alt=""
          draggable={false}
          className="absolute max-w-none select-none"
          style={{ left: -WORLD.groundPad, top: -WORLD.groundPad, width: GROUND.w, height: GROUND.h }}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/map/ground-night.webp"
          alt=""
          draggable={false}
          className="pointer-events-none absolute max-w-none select-none"
          style={{ left: -WORLD.groundPad, top: -WORLD.groundPad, width: GROUND.w, height: GROUND.h, opacity: night ? 1 : 0, transition: "opacity 1.2s ease" }}
        />
        {ITEMS.map((it, i) =>
          it.kind === "deco" ? (
            <div key={i} className="pointer-events-none absolute" style={{ left: it.x, top: it.y, width: it.w, height: it.h, ...billboard(false) }}>
              <Art src={artSrc(it.art)} style={{ left: 0, top: 0, width: it.w, height: it.h }} />
              {it.art === "tree" && <TreeLights x={0} y={0} w={it.w} h={it.h} night={night} />}
            </div>
          ) : (
            <SpotView
              key={i}
              spot={it}
              style={billboard(hovered === it.num)}
              interactive={interactive}
              onHover={onHover}
              onOpen={onOpen}
              register={spotEls}
            />
          ),
        )}
        <Lamps night={night} />
        <TownTree night={night} />
        <Walkers night={night} />
        <AutoRide night={night} />
      </div>

      {/* The airport, on its own islet up in the sky. */}
      <Islet lift={hovered === AIRPORT_NUM} interactive={interactive} onHover={onHover} onOpen={onOpen} register={spotEls} />
    </div>
  );
}

type PlaceHandlers = {
  interactive?: boolean;
  onHover: (n: number | null) => void;
  onOpen: (n: number) => void;
  register?: Map<number, HTMLElement>;
};

function SpotView({ spot, style, interactive, onHover, onOpen, register }: PlaceHandlers & { spot: Spot; style: CSSProperties }) {
  const name = keyByNum.get(spot.num)!.name;
  const night = useContext(NightCtx);
  const Tag = interactive ? "button" : "div";
  return (
    <Tag
      ref={(el: HTMLElement | null) => {
        if (el && register) register.set(spot.num, el);
      }}
      {...(interactive
        ? {
            type: "button" as const,
            "aria-label": `${spot.num}, ${name}: open its postcard`,
            onPointerEnter: () => onHover(spot.num),
            onPointerLeave: () => onHover(null),
            onFocus: () => onHover(spot.num),
            onBlur: () => onHover(null),
            onClick: () => onOpen(spot.num),
          }
        : {})}
      className="absolute cursor-pointer select-none outline-none"
      style={{ left: spot.x, top: spot.y, width: spot.w, height: spot.h, ...style }}
    >
      <Art src={artSrc(spot.art)} className="pointer-events-none" style={{ left: spot.ix, top: spot.iy, width: spot.iw, height: spot.ih }} />
      <PlaceLife spot={spot} />
      <SpotLights spot={spot} night={night} />
      {spot.art === "sanjana" && <RoofSanta spot={spot} night={night} />}
      <Badge num={spot.num} size={56} style={{ left: spot.w / 2 - 28, top: 0 }} />
    </Tag>
  );
}

function Islet({ lift, interactive, onHover, onOpen, register }: PlaceHandlers & { lift: boolean }) {
  const night = useContext(NightCtx);
  const Tag = interactive ? "button" : "div";
  return (
    <Tag
      ref={(el: HTMLElement | null) => {
        if (el && register) register.set(AIRPORT_NUM, el);
      }}
      {...(interactive
        ? {
            type: "button" as const,
            "aria-label": `${AIRPORT_NUM}, Kempegowda Airport: open its postcard`,
            onPointerEnter: () => onHover(AIRPORT_NUM),
            onPointerLeave: () => onHover(null),
            onFocus: () => onHover(AIRPORT_NUM),
            onBlur: () => onHover(null),
            onClick: () => onOpen(AIRPORT_NUM),
          }
        : {})}
      className="absolute cursor-pointer select-none outline-none"
      style={{
        left: ISLET.x,
        top: ISLET.y,
        width: ISLET.w,
        height: ISLET.h,
        transform: `translateY(${lift ? -8 : 0}px)`,
        transition: "transform .35s cubic-bezier(.34,1.56,.64,1)",
        animation: "isletFloat 6s ease-in-out infinite",
      }}
    >
      <span className="absolute rounded-[50%]" style={{ left: 0, top: 105, width: 240, height: 60, background: night ? "#1f3a25" : "#4f8a35", transition: "background 1.2s" }} />
      <span className="absolute rounded-[50%]" style={{ left: 0, top: 96, width: 240, height: 56, background: night ? "#2f5a35" : "#8cc84b", transition: "background 1.2s" }} />
      <Art src={artSrc("airport")} className="pointer-events-none" style={{ left: 30, top: -27, width: 180, height: 152 }} />
      {/* blinking lights on the tower and the plane, at night */}
      {[
        [30 + 180 * 0.27, -27 + 152 * 0.03, "#ff4a4a", 0],
        [30 + 180 * 0.62, -27 + 152 * 0.33, "#ff4a4a", 0.5],
        [30 + 180 * 0.93, -27 + 152 * 0.24, "#5dff8a", 0.9],
      ].map(([x, y, c, d], i) => (
        <span
          key={i}
          className="pointer-events-none absolute rounded-full"
          style={{ left: (x as number) - 3, top: (y as number) - 3, width: 6, height: 6, background: c as string, boxShadow: `0 0 8px 3px ${c}`, opacity: night ? 1 : 0, transition: "opacity 1.2s", animation: `blink 1.4s steps(1) ${d}s infinite` }}
        />
      ))}
      <span
        className="absolute whitespace-nowrap text-center"
        style={{ left: 20, top: 152, width: 200, fontFamily: "var(--font-gaegu)", fontWeight: 700, fontSize: 17, color: night ? "#f3ecd8" : INK, transition: "color 1.2s" }}
      >
        21 · AIRPORT, 36 KM AWAY
      </span>
      <style>{`@keyframes blink { 0%,60% { visibility: visible } 61%,100% { visibility: hidden } }
        @keyframes isletFloat { 0%,100% { translate: 0 0 } 50% { translate: 0 -6px } }
        @media (prefers-reduced-motion: reduce) { * { animation: none !important; transition: none !important } }`}</style>
    </Tag>
  );
}

function Badge({ num, size, style }: { num: number; size: number; style?: CSSProperties }) {
  return (
    <span
      className="absolute flex items-center justify-center rounded-full"
      style={{
        width: size,
        height: size,
        background: CORAL,
        color: "#fff",
        fontFamily: "var(--font-cal)",
        fontSize: size * 0.52,
        lineHeight: 1,
        border: `${Math.max(2, size / 14)}px solid #fff`,
        boxShadow: "0 3px 0 rgba(0,0,0,.12)",
        ...style,
      }}
    >
      {num}
    </span>
  );
}

// ── The hover note: a white pixel box, like the tip boxes on an illustrated map ──
const TIP_W = 300;
const daysAt = (id: string) => [...new Set(STOPS.filter((st) => st.place === id).map((st) => st.day))];

function InfoBox({ num, x, y }: { num: number; x: number; y: number }) {
  const k = keyByNum.get(num)!;
  const days = daysAt(k.id);
  // Square corners cut in 4 px steps, so the box reads as pixel art.
  const notch = "polygon(0 8px, 4px 8px, 4px 4px, 8px 4px, 8px 0, calc(100% - 8px) 0, calc(100% - 8px) 4px, calc(100% - 4px) 4px, calc(100% - 4px) 8px, 100% 8px, 100% calc(100% - 8px), calc(100% - 4px) calc(100% - 8px), calc(100% - 4px) calc(100% - 4px), calc(100% - 8px) calc(100% - 4px), calc(100% - 8px) 100%, 8px 100%, 8px calc(100% - 4px), 4px calc(100% - 4px), 4px calc(100% - 8px), 0 calc(100% - 8px))";
  return (
    <div className="pointer-events-none absolute z-10" style={{ left: x, top: y, width: TIP_W, animation: "tipIn .2s steps(3, end) both" }}>
      <style>{`@keyframes tipIn { from { opacity: 0; transform: translateY(8px) } }`}</style>
      {/* Hard pixel shadow. */}
      <div className="absolute inset-0" style={{ transform: "translate(6px, 6px)", background: "rgba(31, 92, 40, .35)", clipPath: notch }} />
      <div className="relative bg-white px-4 pb-3 pt-3" style={{ clipPath: notch, imageRendering: "pixelated" }}>
        <p style={{ fontFamily: "var(--font-pixel)", fontSize: 17, lineHeight: 1.15, color: INK, textTransform: "uppercase" }}>
          <span style={{ color: CORAL }}>{num}</span> {k.name}
        </p>
        <p style={{ fontFamily: "var(--font-pixel)", fontSize: 11, color: "#8a8a80", marginTop: 4 }}>
          DAY {days.join(" · ")}
        </p>
        <p style={{ fontFamily: "var(--font-pixel-body)", fontSize: 23, lineHeight: 1.05, color: INK, marginTop: 6 }}>{ABOUT[num]}</p>
        <p style={{ fontFamily: "var(--font-pixel)", fontSize: 10, color: CORAL, marginTop: 8 }}>TAP TO OPEN THE POSTCARD ▸</p>
      </div>
    </div>
  );
}

// ── Title and key (not part of the painting: always in colour) ─────────────
function Title({ night }: { night: boolean }) {
  return (
    <div className="pointer-events-none absolute" style={{ left: 44, top: 34 }}>
      <TitleText night={night} size={64} />
    </div>
  );
}

function TitleText({ night, size }: { night: boolean; size: number }) {
  const ink = night ? "#fff3d6" : INK;
  return (
    <>
      <h1 style={{ fontFamily: "var(--font-cal)", fontSize: size, lineHeight: 0.95, letterSpacing: "-0.01em", color: ink, transition: "color 1.4s" }}>
        Namma Bengaluru
        <br />
        at a glance
      </h1>
      <p style={{ marginTop: size * 0.16, fontFamily: "var(--font-gaegu)", fontWeight: 700, fontSize: Math.max(15, size * 0.31), letterSpacing: "0.04em", color: ink, transition: "color 1.4s" }}>
        MY 10 DAYS · 4–13 DEC · TAP A NUMBER TO OPEN ITS POSTCARD
      </p>
    </>
  );
}

function KeyCard({ hovered, onHover, onOpen, night, flow }: { night: boolean; hovered: number | null; onHover: (n: number | null) => void; onOpen: (n: number) => void; flow?: boolean }) {
  return (
    <nav
      aria-label="Key"
      className={flow ? "relative rounded-lg" : "absolute rounded-lg"}
      style={{ ...(flow ? {} : { left: KEY_BOX.x, top: KEY_BOX.y, width: KEY_BOX.w }), padding: "16px 14px 16px 22px", background: night ? "#1d2740" : "#fff", border: night ? "1.5px solid #34405e" : "1.5px solid transparent", boxShadow: night ? "0 6px 24px rgba(0,0,0,.35)" : "0 6px 24px rgba(0,0,0,.06)", transition: "background 1.2s, border-color 1.2s" }}
    >
      <h2 style={{ fontFamily: "var(--font-cal)", fontSize: 26, color: night ? "#f3ecd8" : INK, transition: "color 1.2s" }}>KEY</h2>
      <ul className={flow ? "mt-2 grid grid-cols-2 gap-x-3 gap-y-2 sm:grid-cols-3" : "mt-1 flex flex-col gap-[5px]"}>
        {KEY.map((k) => (
          <li key={k.num}>
            <button
              type="button"
              className="flex items-center gap-2.5 text-left"
              onPointerEnter={() => onHover(k.num)}
              onPointerLeave={() => onHover(null)}
              onFocus={() => onHover(k.num)}
              onBlur={() => onHover(null)}
              onClick={() => onOpen(k.num)}
              style={{ transform: hovered === k.num ? "translateX(4px)" : "none", transition: "transform .2s" }}
            >
              <span
                className="flex shrink-0 items-center justify-center rounded-full"
                style={{ width: 26, height: 26, background: CORAL, color: "#fff", fontFamily: "var(--font-cal)", fontSize: 13 }}
              >
                {k.num}
              </span>
              <span style={{ fontFamily: "var(--font-gaegu)", fontWeight: 700, fontSize: 19, lineHeight: flow ? 1.05 : undefined, color: night ? "#f3ecd8" : INK, transition: "color 1.2s" }}>{k.name}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

// ── Postcards: one for each memory at a place; I show up in that day's outfit ──
type Card = { day: number | null; date: string; outfit: Outfit; lines: readonly string[]; photo?: PhotoCard };

const POST_BLUE = "#2b4a9e";
const POST_INK = "#3f7fd6"; // the handwriting
const POST_ORANGE = "#e9a23b";
const CARD_PAPER = "#f7efe1";
// Perforated edges all round the postcard: little round bites along each side, and a
// solid middle. Drawn as a mask, so the holes are really see-through.
const PERF = [
  "linear-gradient(#000 0 0) 8px 8px / calc(100% - 16px) calc(100% - 16px) no-repeat",
  "radial-gradient(circle 4.5px at 50% 0, #0000 95%, #000) top left / 16px 9px repeat-x",
  "radial-gradient(circle 4.5px at 50% 100%, #0000 95%, #000) bottom left / 16px 9px repeat-x",
  "radial-gradient(circle 4.5px at 0 50%, #0000 95%, #000) top left / 9px 16px repeat-y",
  "radial-gradient(circle 4.5px at 100% 50%, #0000 95%, #000) top right / 9px 16px repeat-y",
].join(", ");
// A faint paper grain, drawn with SVG noise.
const GRAIN = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 .45 0 0 0 0 .35 0 0 0 0 .25 0 0 0 .09 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

/** "Thu 4 Dec · night" → "4 DEC"; "4–13 Dec" stays as it is. */
const postmarkDate = (date: string) => (date.match(/\d+[–-]?\d*\s+\w{3}/)?.[0] ?? date).toUpperCase();

/** The stamp: the place's own building on a perforated stamp, with a round postmark over its corner. */
function Stamp({ art, date, tint }: { art: Art; date: string; tint: string }) {
  return (
    <div className="relative" style={{ width: 104, height: 122 }}>
      {/* perforated edge: a dotted ring of holes round a solid middle */}
      <div
        className="absolute inset-0"
        style={{ background: "radial-gradient(circle, transparent 3.2px, #fff 3.7px) -5px -5px / 10px 10px", filter: "drop-shadow(0 2px 3px rgba(0,0,0,.12))" }}
      />
      <div className="absolute flex flex-col items-center justify-between" style={{ inset: 5, background: "#fff", padding: 5 }}>
        <div className="flex w-full flex-1 items-end justify-center overflow-hidden" style={{ background: tint }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={artSrc(art)} alt="" draggable={false} className="max-h-[78px] max-w-[86%] object-contain" style={{ marginBottom: 2 }} />
        </div>
        <span className="mt-1 flex w-full justify-between" style={{ fontFamily: "var(--font-pixel)", fontSize: 8, color: POST_BLUE }}>
          <span>INDIA</span>
          <span>₹5</span>
        </span>
      </div>
      {/* postmark: the date, stamped over the corner, with wavy cancel lines */}
      <svg width="132" height="70" viewBox="0 0 132 70" aria-hidden className="pointer-events-none absolute" style={{ left: -64, top: 52, opacity: 0.72 }}>
        <defs>
          <path id="pm" d="M 86 35 m -24 0 a 24 24 0 1 1 48 0 a 24 24 0 1 1 -48 0" />
        </defs>
        {[14, 24, 34, 44, 54].map((y) => (
          <path key={y} d={`M2 ${y} q 7 -5 14 0 t 14 0 t 14 0 t 14 0`} fill="none" stroke={POST_BLUE} strokeWidth="1.3" />
        ))}
        <circle cx="86" cy="35" r="31" fill="none" stroke={POST_BLUE} strokeWidth="1.5" />
        <circle cx="86" cy="35" r="19" fill="none" stroke={POST_BLUE} strokeWidth="1" />
        <text fontFamily="var(--font-pixel)" fontSize="7.5" fill={POST_BLUE} letterSpacing="1.5">
          <textPath href="#pm">BENGALURU · NAMMA ·</textPath>
        </text>
        <text x="86" y="38.5" textAnchor="middle" fontFamily="var(--font-pixel)" fontSize="8.5" fill={POST_BLUE}>
          {date}
        </text>
      </svg>
    </div>
  );
}

/** One postcard's face: photo on the left, write-up on the right, perforated all round.
 *  On phones (compact) it stacks: the photo on top, the write-up underneath. */
function PostcardFace({ card, num, name, area, art, compact = false }: { card: Card; num: number; name: string; area: string; art: Art; compact?: boolean }) {
  const [headline, ...rest] = card.lines;
  const ps = card.photo?.ps;
  const hand = { fontFamily: "var(--font-gaegu)", fontWeight: 700 } as const;
  return (
    <div className={`relative flex h-full select-none ${compact ? "flex-col" : ""}`} style={{ background: `${GRAIN}, ${CARD_PAPER}`, WebkitMask: PERF, mask: PERF }}>
      {/* Left: the photo (or, with no photo yet, me in that day's outfit). */}
      <div className={compact ? "relative h-[44%] shrink-0 px-5 pb-3 pt-5" : "relative w-1/2 shrink-0 p-6 pr-7"}>
        {card.photo ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img src={card.photo.photo} alt={card.photo.alt} draggable={false} className="h-full w-full rounded-[6px] object-cover" />
        ) : (
          <div className="relative flex h-full items-end justify-center overflow-hidden rounded-[6px]" style={{ background: "#dcefc4" }}>
            <span className="absolute rounded-[50%]" style={{ left: "-10%", right: "-10%", bottom: -60, height: 150, background: "#8cc84b" }} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={outfitSrc(card.outfit)} alt={`Me in my ${card.date} outfit`} draggable={false} className="relative max-h-[350px] w-auto" style={{ transformOrigin: "50% 100%", animation: "meIdle 2.6s ease-in-out infinite" }} />
          </div>
        )}
      </div>

      {/* The divider, like the back of a real postcard. */}
      <span
        className="absolute"
        style={
          compact
            ? { top: "44%", left: 28, right: 28, height: 2, background: POST_BLUE, opacity: 0.85 }
            : { left: "50%", top: 44, bottom: 44, width: 2, background: POST_BLUE, opacity: 0.85 }
        }
      />

      {/* Right: the write-up. */}
      <div className={compact ? "relative flex min-h-0 min-w-0 flex-1 flex-col px-5 pb-5 pt-4" : "relative flex min-w-0 flex-1 flex-col py-6 pl-8 pr-6"}>
        <div className="flex items-start justify-between">
          <div className="min-w-0 pt-1">
            <p style={{ fontFamily: "var(--font-pixel)", fontSize: 11, color: POST_BLUE, letterSpacing: "0.08em" }}>
              {card.day ? `DAY ${card.day} · ` : ""}
              {card.date.toUpperCase()}
            </p>
            <p style={{ fontFamily: "var(--font-cal)", fontSize: compact ? 24 : 30, lineHeight: 1, color: POST_BLUE, marginTop: 6 }}>
              <span style={{ color: CORAL }}>{num}</span> {name}
            </p>
            <p style={{ fontFamily: "var(--font-pixel)", fontSize: 10, color: "#7a7468", marginTop: 4, letterSpacing: "0.06em" }}>{area.toUpperCase()}</p>
          </div>
          <div className="shrink-0" style={{ rotate: "3deg", marginRight: compact ? -14 : 8, marginTop: compact ? -6 : 0, scale: compact ? 0.68 : 1, transformOrigin: "100% 0" }}>
            <Stamp art={art} date={postmarkDate(card.date)} tint={num % 2 ? "#d8ecf7" : "#fde7c8"} />
          </div>
        </div>

        {/* the note, written by hand */}
        <div className={compact ? "-mt-6 flex-1" : "mt-5 flex-1"}>
          <p style={{ ...hand, fontSize: compact ? 25 : 32, lineHeight: 1.05, color: POST_ORANGE, rotate: "-2deg", transformOrigin: "0 50%" }}>{headline}</p>
          <div className={compact ? "mt-2 pr-[86px]" : "mt-3 pr-[124px]"}>
            {/* the lines, then blank ruled lines so every card looks like writing paper */}
            {[...rest, ...Array(Math.max(0, 3 - rest.length - (ps ? 1 : 0))).fill("\u00a0")].map((line, k) => (
              <p key={k} style={{ ...hand, fontSize: compact ? 17 : 19, lineHeight: compact ? "27px" : "32px", color: POST_INK, borderBottom: `1.5px solid ${POST_BLUE}55` }}>
                {line}
              </p>
            ))}
            {ps && (
              <p className="flex items-baseline gap-2" style={{ ...hand, fontSize: compact ? 17 : 19, lineHeight: compact ? "27px" : "32px", borderBottom: `1.5px solid ${POST_BLUE}55` }}>
                <span style={{ fontFamily: "var(--font-pixel)", fontSize: 10, color: POST_BLUE }}>P.S.</span>
                <span style={{ color: POST_INK }}>{ps}</span>
              </p>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}

const CARD_H = 440;
const ME_H = 210; // my height in front of the postcards
const ME_HOP = 720; // ms
const BEHIND = 2; // how many cards show underneath the top one

/**
 * A place's postcards, as a pile. Swipe (or tap) the top card off either side: it flies
 * away and slips back in at the bottom of the pile, so the cards go round and round.
 */
function Postcards({ num, onClose, onGo }: { num: number; onClose: () => void; onGo: (n: number) => void }) {
  const key = keyByNum.get(num)!;
  const place = placeById(key.id);
  const cards: Card[] =
    PHOTO_CARDS[key.id]?.map((c) => ({ day: c.day, date: c.date, outfit: c.outfit, lines: c.lines, photo: c })) ??
    STOPS.filter((s) => s.place === key.id).flatMap((s) => s.notes.map((note) => ({ day: s.day, date: s.date, outfit: s.outfit, lines: [note] })));
  const n = cards.length;
  const prev = keyByNum.get(num === 1 ? 21 : num - 1)!;
  const next = keyByNum.get(num === 21 ? 1 : num + 1)!;
  const art = num === AIRPORT_NUM ? "airport" : ITEMS.find((it): it is Spot => it.kind === "spot" && it.num === num)!.art;

  const [top, setTop] = useState(0); // which card is on top
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [off, setOff] = useState<{ i: number; dir: number } | null>(null); // the card flying away
  const start = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const timer = useRef(0);
  const meTimer = useRef(0);
  useEffect(() => () => (clearTimeout(timer.current), clearTimeout(meTimer.current)), []);
  // Me, in front of the pile: on each new card I hop and flip, and the outfit swaps
  // while I'm side-on (at 30% of the hop), so the change happens mid-twirl.
  const [meCard, setMeCard] = useState(0);
  const [hop, setHop] = useState(0);
  const changeTo = useCallback((to: number) => {
    setHop((h) => h + 1);
    clearTimeout(meTimer.current);
    meTimer.current = window.setTimeout(() => setMeCard(to), ME_HOP * 0.3);
  }, []);

  /** Throw the top card off to one side; the next one comes up. */
  const flick = useCallback(
    (dir: number) => {
      if (n < 2 || off) return;
      cardFlick(dir);
      setOff({ i: top, dir });
      setDrag(null);
      changeTo((top + 1) % n);
      timer.current = window.setTimeout(() => {
        setTop((t) => (t + 1) % n);
        setOff(null);
      }, 280);
    },
    [n, off, top, changeTo],
  );
  /** Pull the last card back from the bottom of the pile. */
  const back = useCallback(() => {
    if (n < 2 || off) return;
    const to = (top - 1 + n) % n;
    cardBack();
    setTop(to);
    changeTo(to);
  }, [n, off, top, changeTo]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") flick(1);
      if (e.key === "ArrowLeft") back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flick, back, onClose]);

  // Phones: a tall, stacked card, a smaller me, and smaller pills.
  const compact = useNarrow();
  const cardH = compact ? Math.max(460, Math.min(600, window.innerHeight - 250)) : CARD_H;
  const meH = compact ? 128 : ME_H;
  const pill: CSSProperties = { fontFamily: "var(--font-gaegu)", fontWeight: 700, fontSize: compact ? 16 : 18, background: PAPER, color: INK };

  // Each card's place in the pile: 0 on top, then 1, 2… underneath.
  const depthOf = (i: number) => (i - top + n) % n;
  const order = cards.map((_, i) => i).sort((a, b) => depthOf(b) - depthOf(a)); // bottom of the pile first

  return (
    <div
      role="dialog"
      aria-modal
      aria-label={`Postcards from ${key.name}`}
      className="fixed inset-0 z-30 flex items-center justify-center p-4"
      style={{ background: "rgba(27,27,27,.45)", animation: "fadeIn .25s ease both" }}
      onClick={onClose}
    >
      <style>{`
        @keyframes fadeIn { from { opacity: 0 } }
        @keyframes pileIn { from { opacity: 0; transform: translateY(30px) rotate(-3deg) scale(.95) } }
        @keyframes meIdle { 0%, 100% { transform: translateY(0) rotate(-1.6deg) } 50% { transform: translateY(-4px) rotate(1.6deg) } }
        @keyframes meHop {
          0% { transform: translateY(0) scaleX(1) scaleY(1) }
          12% { transform: translateY(4px) scaleX(1.06) scaleY(.92) }
          30% { transform: translateY(-34px) scaleX(0) scaleY(1.04) }
          60% { transform: translateY(-40px) scaleX(1) scaleY(1.02) }
          82% { transform: translateY(0) scaleX(1.07) scaleY(.92) }
          100% { transform: translateY(0) scaleX(1) scaleY(1) }
        }
        @keyframes meSparkle { 0% { opacity: 0; transform: scale(.2) } 35% { opacity: 1; transform: scale(1.1) } 100% { opacity: 0; transform: scale(.6) translateY(-14px) } }
        @keyframes nudge { 0%, 70%, 100% { translate: 0 0 } 80% { translate: -10px 0 } 90% { translate: 6px 0 } }
      `}</style>
      <div className="relative w-full" style={{ maxWidth: 860 }} onClick={(e) => e.stopPropagation()}>
        <div className="relative" style={{ height: cardH, animation: "pileIn .5s cubic-bezier(.22,1,.36,1) both" }}>
          {order.map((i) => {
            const d = depthOf(i);
            if (d > BEHIND && !(off && off.i === i)) return null;
            const isTop = d === 0;
            const flying = off?.i === i;
            // cards underneath peek out, each a little turned
            const tilt = [0, -2.2, 2.4][d] ?? 0;
            let transform = `translate(${d * 8}px, ${d * 10}px) rotate(${tilt}deg) scale(${1 - d * 0.025})`;
            if (isTop && drag) transform = `translate(${drag.x}px, ${drag.y * 0.4}px) rotate(${drag.x / 28}deg)`;
            if (flying) transform = `translate(${off.dir * 1100}px, ${-60}px) rotate(${off.dir * 24}deg)`;
            return (
              <div
                key={i}
                className="absolute inset-0"
                style={{
                  zIndex: flying ? 50 : 10 - d,
                  transform,
                  transition: isTop && drag ? "none" : flying ? "transform .3s cubic-bezier(.4,0,.8,.6)" : "transform .45s cubic-bezier(.34,1.4,.64,1)",
                  filter: `drop-shadow(0 ${14 - d * 4}px ${22 - d * 6}px rgba(0,0,0,${0.28 - d * 0.06}))`,
                  cursor: isTop && n > 1 ? (drag ? "grabbing" : "grab") : "default",
                  touchAction: "pan-y",
                  animation: isTop && n > 1 && !drag && !off ? "nudge 4s ease-in-out 1.5s infinite" : undefined,
                }}
                aria-hidden={!isTop}
                onPointerDown={
                  isTop
                    ? (e) => {
                        start.current = { x: e.clientX, y: e.clientY, moved: false };
                        e.currentTarget.setPointerCapture(e.pointerId);
                      }
                    : undefined
                }
                onPointerMove={
                  isTop
                    ? (e) => {
                        const s = start.current;
                        if (!s) return;
                        const x = e.clientX - s.x;
                        const y = e.clientY - s.y;
                        if (Math.abs(x) > 4) s.moved = true;
                        if (s.moved) setDrag({ x, y });
                      }
                    : undefined
                }
                onPointerUp={
                  isTop
                    ? () => {
                        const s = start.current;
                        start.current = null;
                        if (!s) return;
                        if (!s.moved) return flick(1); // a tap sends it off too
                        if (drag && Math.abs(drag.x) > 110) flick(Math.sign(drag.x));
                        else setDrag(null);
                      }
                    : undefined
                }
              >
                <PostcardFace card={cards[i]} num={num} name={key.name} area={place.area} art={art} compact={compact} />
              </div>
            );
          })}

          {cards[meCard]?.photo && (
            <div className="pointer-events-none absolute" style={{ right: compact ? 6 : 18, bottom: compact ? -10 : -16, height: meH, width: (meH * 2) / 3, zIndex: 55 }}>
              {/* a hop and a twirl each time the card changes */}
              <div key={hop} className="absolute inset-0" style={{ transformOrigin: "50% 100%", animation: hop ? `meHop ${ME_HOP}ms cubic-bezier(.3,.7,.4,1) both` : undefined }}>
                {/* and a gentle sway the rest of the time */}
                <div className="absolute inset-0" style={{ transformOrigin: "50% 100%", animation: "meIdle 2.6s ease-in-out infinite" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={outfitSrc(cards[meCard].outfit)}
                    alt={`Me in my ${cards[meCard].date} outfit`}
                    draggable={false}
                    className="h-full w-full select-none object-contain"
                    style={{ filter: "drop-shadow(0 6px 6px rgba(0,0,0,.18))" }}
                  />
                </div>
              </div>
              {hop > 0 &&
                [
                  [-8, 30, 0],
                  [meH * 0.62, 12, 80],
                  [meH * 0.18, -10, 160],
                ].map(([x, y, d], k) => (
                  <span
                    key={`${hop}-${k}`}
                    className="absolute"
                    style={{ left: x, top: y, color: k === 1 ? POST_ORANGE : CORAL, fontSize: 18, animation: `meSparkle .7s ease-out ${d + ME_HOP * 0.25}ms both` }}
                  >
                    ✦
                  </span>
                ))}
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="absolute -right-3 -top-3 z-[60] flex h-8 w-8 items-center justify-center rounded-full"
            style={{ background: INK, color: PAPER, fontSize: 14, boxShadow: "0 3px 8px rgba(0,0,0,.25)" }}
            aria-label="Close postcards"
          >
            ✕
          </button>
        </div>

        {/* where you are in the pile, and a hint */}
        <div className={`${compact ? "mt-4" : "mt-6"} flex flex-col items-center gap-1.5`}>
          {n > 1 && (
            <>
              <span className="flex gap-1.5">
                {cards.map((_, k) => (
                  <span key={k} className="h-2 w-2 rounded-full" style={{ background: k === top ? CORAL : "rgba(255,255,255,.55)" }} />
                ))}
              </span>
              <span style={{ fontFamily: "var(--font-gaegu)", fontWeight: 700, fontSize: 17, color: "#fffdf7" }}>swipe the card away for the next one ↔</span>
            </>
          )}
        </div>

        {/* Hop to the place before or after. */}
        <div className="mt-3 flex justify-between gap-2">
          <button type="button" className="rounded-full px-4 py-1.5" style={pill} onClick={() => onGo(prev.num)}>
            ‹ {prev.num} {prev.name}
          </button>
          <button type="button" className="rounded-full px-4 py-1.5" style={pill} onClick={() => onGo(next.num)}>
            {next.num} {next.name} ›
          </button>
        </div>
      </div>
    </div>
  );
}
