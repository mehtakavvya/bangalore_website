"use client";

// Little people for the island: one figure drawn in CSS, with men and women, a few
// looks, and poses (walking, sitting, sipping, typing, dancing, pull-ups, push-ups…).
// Each place gets its own small scene of people doing what you'd do there.

import type { CSSProperties, ReactNode } from "react";
import type { Spot } from "./islandLayout";

export type Look = { skin: string; hair: string; top: string; bottom: string; woman: boolean; dress: boolean; long: boolean };
export type Pose = "walk" | "stand" | "sit" | "sip" | "type" | "dance" | "pullup" | "pushup" | "stretch" | "chat" | "climb";

const SKIN = ["#f1c7a0", "#d9a47a", "#c48a5e", "#a8704a", "#8d5a3b", "#6b4430"];
const HAIR = ["#1b1b1b", "#2b1a12", "#3b2418", "#5a3a22"];
const TOPS = ["#ef5a3c", "#f2b632", "#3f7fd8", "#ffffff", "#f29bb4", "#2e8a55", "#8a5cd0", "#1b1b1b", "#f07a2a", "#5cc0c7"];
const BOTTOMS = ["#2b3550", "#4a4a4a", "#c9b48a", "#2b3550", "#6a4a8a", "#1b1b1b"];

/** A look from a number: the same number always gives the same person. Even numbers are women. */
export function lookFor(n: number): Look {
  const r = (k: number) => Math.abs(Math.sin(n * 12.9898 + k * 78.233) * 43758.5453) % 1;
  const woman = n % 2 === 0;
  return {
    skin: SKIN[Math.floor(r(1) * SKIN.length)],
    hair: HAIR[Math.floor(r(2) * HAIR.length)],
    top: TOPS[Math.floor(r(3) * TOPS.length)],
    bottom: BOTTOMS[Math.floor(r(4) * BOTTOMS.length)],
    woman,
    dress: woman && r(5) < 0.45,
    long: woman && r(6) < 0.8,
  };
}

const PERSON_CSS = `
@keyframes pp-legL { 0%,100% { transform: rotate(20deg) } 50% { transform: rotate(-20deg) } }
@keyframes pp-legR { 0%,100% { transform: rotate(-20deg) } 50% { transform: rotate(20deg) } }
@keyframes pp-armL { 0%,100% { transform: rotate(-22deg) } 50% { transform: rotate(22deg) } }
@keyframes pp-armR { 0%,100% { transform: rotate(22deg) } 50% { transform: rotate(-22deg) } }
@keyframes pp-bob { 0%,100% { translate: 0 0 } 50% { translate: 0 -1.5px } }
@keyframes pp-sip { 0%,55%,100% { transform: rotate(-20deg) } 70%,85% { transform: rotate(-150deg) } }
@keyframes pp-type { 0%,100% { transform: rotate(-75deg) } 50% { transform: rotate(-68deg) } }
@keyframes pp-danceL { 0%,100% { transform: rotate(-160deg) } 50% { transform: rotate(-40deg) } }
@keyframes pp-danceR { 0%,100% { transform: rotate(40deg) } 50% { transform: rotate(160deg) } }
@keyframes pp-hop { 0%,100% { translate: 0 0; rotate: -4deg } 50% { translate: 0 -5px; rotate: 4deg } }
@keyframes pp-pull { 0%,100% { translate: 0 0 } 50% { translate: 0 -9px } }
@keyframes pp-push { 0%,100% { translate: 0 0 } 50% { translate: 0 4px } }
@keyframes pp-stretch { 0%,100% { rotate: -8deg } 50% { rotate: 8deg } }
@keyframes pp-nod { 0%,100% { translate: 0 0 } 50% { translate: 0 1px } }
@keyframes pp-reachL { 0%,100% { transform: rotate(165deg) } 50% { transform: rotate(130deg) } }
@keyframes pp-reachR { 0%,100% { transform: rotate(-130deg) } 50% { transform: rotate(-165deg) } }
@keyframes pp-stepUpL { 0%,100% { transform: rotate(-35deg) } 50% { transform: rotate(5deg) } }
@keyframes pp-stepUpR { 0%,100% { transform: rotate(5deg) } 50% { transform: rotate(35deg) } }
@keyframes pp-climb { 0%,8% { translate: 0 0 } 46%,54% { translate: 0 var(--climb) } 92%,100% { translate: 0 0 } }
@keyframes pp-orbit { from { offset-distance: 0% } to { offset-distance: 100% } }
@keyframes pp-wing { 0%,100% { transform: scaleY(1) } 50% { transform: scaleY(-.6) } }
@keyframes pp-hopbird { 0%,60%,100% { translate: 0 0 } 70% { translate: 0 -6px } 80% { translate: 0 0 } 88% { translate: 0 -3px } }
@keyframes pp-gesture { 0%,40%,100% { transform: rotate(15deg) } 60%,80% { transform: rotate(-60deg) } }
@keyframes pp-float { from { translate: 0 0; opacity: 1 } to { translate: 6px -40px; opacity: 0 } }
@keyframes pp-steam { from { translate: 0 0; opacity: .8; scale: .6 } to { translate: 2px -14px; opacity: 0; scale: 1.2 } }
@keyframes pp-beam { 0%,100% { rotate: -28deg } 50% { rotate: 28deg } }
@keyframes pp-bubble { 0%,30%,100% { opacity: 0; scale: .6 } 40%,85% { opacity: 1; scale: 1 } }
@media (prefers-reduced-motion: reduce) { .pp * { animation: none !important } }
`;
export const PeopleStyles = () => <style>{PERSON_CSS}</style>;

/**
 * One person, 16 × 34 px, standing with their feet at (x, y) in the parent.
 * `t` offsets the animation so a crowd doesn't move in lockstep.
 */
export function Person({ x, y, look, pose = "stand", t = 0, scale = 1, style }: { x: number; y: number; look: Look; pose?: Pose; t?: number; scale?: number; style?: CSSProperties }) {
  const delay = `${-t}s`;
  const walk = pose === "walk";
  const sit = pose === "sit" || pose === "sip" || pose === "type";

  // limbs
  const leg = (left: boolean): CSSProperties => ({
    position: "absolute",
    left: left ? 4.5 : 8.5,
    top: 21,
    width: 3,
    height: 12,
    background: look.dress ? look.skin : look.bottom,
    borderRadius: 1,
    transformOrigin: "50% 0",
    transform: sit ? "rotate(-80deg)" : pose === "pullup" ? `rotate(${left ? 6 : -6}deg)` : undefined,
    animation: walk
      ? `${left ? "pp-legL" : "pp-legR"} .55s ease-in-out ${delay} infinite`
      : pose === "climb"
        ? `${left ? "pp-stepUpL" : "pp-stepUpR"} 1.2s ease-in-out ${delay} infinite`
        : undefined,
  });
  const armAnim = (left: boolean) => {
    if (walk) return `${left ? "pp-armL" : "pp-armR"} .55s ease-in-out ${delay} infinite`;
    if (pose === "dance") return `${left ? "pp-danceL" : "pp-danceR"} .7s ease-in-out ${delay} infinite`;
    if (pose === "sip" && !left) return `pp-sip 4s ease-in-out ${delay} infinite`;
    if (pose === "type") return `pp-type .25s ease-in-out ${delay} infinite`;
    if (pose === "climb") return `${left ? "pp-reachL" : "pp-reachR"} 1.2s ease-in-out ${delay} infinite`;
    if (pose === "chat" && !left) return `pp-gesture 3s ease-in-out ${delay} infinite`;
    return undefined;
  };
  const armRest = (left: boolean) => {
    if (pose === "pullup" || pose === "stretch") return left ? "rotate(170deg)" : "rotate(-170deg)";
    if (pose === "pushup") return "rotate(0deg)";
    return left ? "rotate(8deg)" : "rotate(-8deg)";
  };
  const arm = (left: boolean): CSSProperties => ({
    position: "absolute",
    left: left ? 1 : 12.5,
    top: 10.5,
    width: 2.6,
    height: 10,
    background: look.top,
    borderRadius: 2,
    transformOrigin: "50% 1px",
    transform: armRest(left),
    animation: armAnim(left),
    boxShadow: `inset 0 -3px 0 ${look.skin}`,
  });

  const bodyAnim =
    pose === "dance"
      ? `pp-hop .7s ease-in-out ${delay} infinite`
      : pose === "pullup"
        ? `pp-pull 1.6s ease-in-out ${delay} infinite`
        : pose === "pushup"
          ? `pp-push 1.2s ease-in-out ${delay} infinite`
          : pose === "stretch"
            ? `pp-stretch 3s ease-in-out ${delay} infinite`
            : walk
              ? `pp-bob .275s ease-in-out ${delay} infinite`
              : `pp-nod 3s ease-in-out ${delay} infinite`;

  return (
    <div
      className="pp pointer-events-none absolute"
      style={{
        left: x - 8 * scale,
        top: y - 34 * scale,
        width: 16,
        height: 34,
        scale: String(scale),
        transformOrigin: "50% 100%",
        rotate: pose === "pushup" ? "-90deg" : undefined,
        translate: pose === "pushup" ? "10px -8px" : sit ? "0 4px" : undefined,
        ...style,
      }}
    >
      <div className="absolute inset-0" style={{ animation: bodyAnim, transformOrigin: "50% 100%" }}>
        {/* long hair, behind the head */}
        {look.long && <span className="absolute" style={{ left: 3.5, top: 2, width: 9, height: 13, borderRadius: "4px 4px 3px 3px", background: look.hair }} />}
        <span style={leg(true)} />
        <span style={leg(false)} />
        {/* feet */}
        {!sit && (
          <>
            <span className="absolute" style={{ left: 4, top: 32, width: 4, height: 2, background: "#2a2a2a", transformOrigin: "50% -11px", animation: walk ? `pp-legL .55s ease-in-out ${delay} infinite` : undefined }} />
            <span className="absolute" style={{ left: 8, top: 32, width: 4, height: 2, background: "#2a2a2a", transformOrigin: "50% -11px", animation: walk ? `pp-legR .55s ease-in-out ${delay} infinite` : undefined }} />
          </>
        )}
        <span style={arm(true)} />
        {/* torso: a dress flares out, otherwise a shirt over trousers */}
        <span
          className="absolute"
          style={
            look.dress
              ? { left: 3, top: 9.5, width: 10, height: 15, background: look.top, clipPath: "polygon(25% 0, 75% 0, 100% 100%, 0 100%)", borderRadius: 2 }
              : { left: 3.5, top: 9.5, width: 9, height: 12.5, background: look.top, borderRadius: "3px 3px 1px 1px" }
          }
        />
        <span style={arm(false)} />
        {/* neck and head */}
        <span className="absolute" style={{ left: 7, top: 7.5, width: 2, height: 3, background: look.skin }} />
        <span className="absolute rounded-full" style={{ left: 4, top: 0, width: 8, height: 8.5, background: look.skin }} />
        {/* hair on top: fuller for women, short for men */}
        <span
          className="absolute"
          style={{ left: 3.6, top: -0.6, width: 8.8, height: look.woman ? 4.2 : 3.2, borderRadius: "5px 5px 1px 1px", background: look.hair }}
        />
        {look.woman && !look.long && <span className="absolute rounded-full" style={{ left: 10, top: -1.5, width: 4, height: 4, background: look.hair }} />}
      </div>
    </div>
  );
}

// ── Small props ────────────────────────────────────────────────────────────
const Table = ({ x, y, w = 24 }: { x: number; y: number; w?: number }) => (
  <>
    <span className="absolute" style={{ left: x - w / 2, top: y - 14, width: w, height: 3.5, background: "#8b5a3c", borderRadius: 2 }} />
    <span className="absolute" style={{ left: x - 1.5, top: y - 11, width: 3, height: 11, background: "#6d4430" }} />
  </>
);
const Stool = ({ x, y }: { x: number; y: number }) => (
  <>
    <span className="absolute" style={{ left: x - 5, top: y - 9, width: 10, height: 2.5, background: "#3d3d3d", borderRadius: 1 }} />
    <span className="absolute" style={{ left: x - 1, top: y - 7, width: 2, height: 7, background: "#3d3d3d" }} />
  </>
);
const Cup = ({ x, y, t }: { x: number; y: number; t: number }) => (
  <>
    <span className="absolute" style={{ left: x - 2.5, top: y - 5, width: 5, height: 5, background: "#fff", borderRadius: "0 0 2px 2px", boxShadow: "inset 0 1px 0 #ef5a3c" }} />
    <span className="absolute rounded-full" style={{ left: x - 2, top: y - 10, width: 4, height: 4, background: "rgba(255,255,255,.8)", animation: `pp-steam 2s ease-out ${-t}s infinite` }} />
  </>
);
const Laptop = ({ x, y }: { x: number; y: number }) => (
  <>
    <span className="absolute" style={{ left: x - 6, top: y - 9, width: 12, height: 8, background: "#9fb3c8", border: "1.5px solid #4a5563", borderRadius: 1 }} />
    <span className="absolute" style={{ left: x - 8, top: y - 1.5, width: 16, height: 1.5, background: "#4a5563" }} />
  </>
);
const Note = ({ x, y, t, c }: { x: number; y: number; t: number; c: string }) => (
  <span className="absolute" style={{ left: x, top: y, color: c, fontSize: 14, fontWeight: 700, animation: `pp-float 2.4s ease-out ${-t}s infinite` }}>
    ♪
  </span>
);
const Bubble = ({ x, y, t, text }: { x: number; y: number; t: number; text: string }) => (
  <span
    className="absolute whitespace-nowrap rounded-md bg-white px-1"
    style={{ left: x, top: y, fontSize: 9, lineHeight: "12px", color: "#1b1b1b", boxShadow: "0 1px 2px rgba(0,0,0,.2)", transformOrigin: "0 100%", animation: `pp-bubble 5s ease-in-out ${-t}s infinite` }}
  >
    {text}
  </span>
);

/** A bright little bird, 18 × 12 px, facing right. */
function Birdie({ body, wing, t = 0, still }: { body: string; wing: string; t?: number; still?: boolean }) {
  return (
    <span className="absolute left-0 top-0" style={{ width: 18, height: 12 }}>
      <span className="absolute" style={{ left: 0, top: 4, width: 5, height: 4, background: body, clipPath: "polygon(100% 0, 100% 100%, 0 50%)" }} />
      <span className="absolute rounded-[50%]" style={{ left: 3, top: 3, width: 12, height: 8, background: body }} />
      <span className="absolute rounded-full" style={{ left: 11, top: 1, width: 6, height: 6, background: body }} />
      <span className="absolute rounded-full" style={{ left: 14, top: 2.5, width: 1.6, height: 1.6, background: "#1b1b1b" }} />
      <span className="absolute" style={{ left: 16.5, top: 3.5, width: 3, height: 2, background: "#ff9a1f", clipPath: "polygon(0 0, 100% 50%, 0 100%)" }} />
      <span
        className="absolute"
        style={{ left: 5, top: still ? 4 : -2, width: 8, height: 7, background: wing, borderRadius: "70% 10% 70% 10%", transformOrigin: "50% 100%", animation: still ? undefined : `pp-wing .28s ease-in-out ${-t}s infinite` }}
      />
    </span>
  );
}

/** A banana leaf with South Indian food on it, sitting on a table top at (x, y). */
function Meal({ x, y, food }: { x: number; y: number; food: "dosa" | "idli" }) {
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/images/meal/leaf.png" alt="" className="absolute max-w-none object-contain" style={{ left: x - 11, top: y - 6, width: 22, height: 8 }} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`/images/meal/${food}.png`} alt="" className="absolute max-w-none object-contain" style={{ left: x - 7, top: y - 9, width: 14, height: 8 }} />
    </>
  );
}

/** What's happening at each place, drawn in the place's own plane (so it stands with the building). */
export function PlaceLife({ spot }: { spot: Spot }) {
  const g = Math.min(spot.iy + spot.ih, spot.h) - 3; // ground line (anything lower sinks below the island)
  const w = spot.w;
  let kids: ReactNode = null;

  switch (spot.num) {
    case 15: // calisthenics: pull-ups on the bar, push-ups and stretching on the grass
      kids = (
        <>
          <Person x={w * 0.5} y={spot.iy + spot.ih * 0.62} look={lookFor(3)} pose="pullup" />
          <Person x={w * 0.17} y={g} look={lookFor(8)} pose="pushup" t={0.4} />
          <Person x={w * 0.86} y={g} look={lookFor(10)} pose="stretch" t={1} />
        </>
      );
      break;
    case 8: // CCD: coffee at a table outside
      kids = (
        <>
          <Stool x={w + 8} y={g} />
          <Stool x={w + 52} y={g} />
          <Person x={w + 8} y={g} look={lookFor(12)} pose="sip" t={0} />
          <Table x={w + 30} y={g} />
          <Cup x={w + 24} y={g - 14} t={0} />
          <Cup x={w + 36} y={g - 14} t={1} />
          <Person x={w + 52} y={g} look={lookFor(5)} pose="sip" t={2} style={{ scale: "-1 1" }} />
          <Bubble x={w + 30} y={g - 50} t={0} text="so good!" />
        </>
      );
      break;
    case 2: // Mesa: people working at a long table, and a chat
      kids = (
        <>
          <span className="absolute" style={{ left: -58, top: g - 14, width: 54, height: 3.5, background: "#8b5a3c", borderRadius: 2 }} />
          <span className="absolute" style={{ left: -54, top: g - 11, width: 3, height: 11, background: "#6d4430" }} />
          <span className="absolute" style={{ left: -11, top: g - 11, width: 3, height: 11, background: "#6d4430" }} />
          <Laptop x={-44} y={g - 14} />
          <Laptop x={-20} y={g - 14} />
          <Stool x={-44} y={g} />
          <Stool x={-20} y={g} />
          <Person x={-44} y={g} look={lookFor(14)} pose="type" />
          <Person x={-20} y={g} look={lookFor(7)} pose="type" t={0.1} />
          <Person x={w + 6} y={g} look={lookFor(16)} pose="chat" />
          <Person x={w + 26} y={g} look={lookFor(9)} pose="stand" t={1} style={{ scale: "-1 1" }} />
          <Bubble x={w - 4} y={g - 44} t={2} text="hi!" />
        </>
      );
      break;
    case 4: // Jollygunj: dancing out front, with music and party lights
      kids = (
        <>
          {[
            ["#ff4fb0", 0.25],
            ["#4fd8ff", 0.75],
          ].map(([c, fx], i) => (
            <span
              key={i}
              className="absolute"
              style={{
                left: w * (fx as number) - 30,
                top: spot.iy - 70,
                width: 60,
                height: 110,
                background: `linear-gradient(to bottom, ${c}aa, transparent)`,
                clipPath: "polygon(45% 0, 55% 0, 100% 100%, 0 100%)",
                transformOrigin: "50% 0",
                animation: `pp-beam ${2 + i * 0.6}s ease-in-out infinite`,
                mixBlendMode: "screen",
              }}
            />
          ))}
          <Person x={w * 0.18} y={g} look={lookFor(18)} pose="dance" t={0} />
          <Person x={w * 0.4} y={g} look={lookFor(11)} pose="dance" t={0.3} />
          <Person x={w * 0.62} y={g} look={lookFor(20)} pose="dance" t={0.15} />
          <Person x={w * 0.84} y={g} look={lookFor(13)} pose="dance" t={0.45} />
          <Note x={w * 0.3} y={spot.iy + 10} t={0} c="#ff4fb0" />
          <Note x={w * 0.7} y={spot.iy + 20} t={1.2} c="#4fd8ff" />
          <Note x={w * 0.5} y={spot.iy} t={0.6} c="#f2b632" />
        </>
      );
      break;
    case 7: // Cubbon Park: a picnic under the big tree
      kids = (
        <>
          <span className="absolute" style={{ left: w * 0.5 - 34, top: g - 9, width: 68, height: 9, background: "repeating-linear-gradient(90deg, #ef5a3c 0 8px, #fff 8px 16px)", clipPath: "polygon(10% 0, 90% 0, 100% 100%, 0 100%)" }} />
          <Person x={w * 0.5 - 16} y={g} look={lookFor(22)} pose="sit" />
          <Person x={w * 0.5 + 16} y={g} look={lookFor(15)} pose="sip" t={1.5} style={{ scale: "-1 1" }} />
        </>
      );
      break;
    case 9: // street shopping: browsing the stalls
      kids = (
        <>
          <Person x={w * 0.2} y={g} look={lookFor(24)} pose="stand" />
          <Person x={w * 0.36} y={g} look={lookFor(26)} pose="chat" t={1} />
          <Person x={w * 0.72} y={g} look={lookFor(17)} pose="stand" t={2} style={{ scale: "-1 1" }} />
          <span className="absolute" style={{ left: w * 0.2 + 5, top: g - 8, width: 7, height: 8, background: "#f2b632", borderRadius: 1 }} />
        </>
      );
      break;
    case 12: // HSR lanes: coconut water by the cart
      kids = (
        <>
          <Person x={w * 0.12} y={g} look={lookFor(28)} pose="sip" />
          <Person x={w * 0.92} y={g} look={lookFor(19)} pose="sip" t={2} style={{ scale: "-1 1" }} />
        </>
      );
      break;
    case 11: // Babai Tiffins: South Indian breakfast on banana leaves
      kids = (
        <>
          <Stool x={w + 4} y={g} />
          <Stool x={w + 62} y={g} />
          <Person x={w + 4} y={g} look={lookFor(30)} pose="sip" />
          <span className="absolute" style={{ left: w + 10, top: g - 15, width: 48, height: 3.5, background: "#8b5a3c", borderRadius: 2 }} />
          <span className="absolute" style={{ left: w + 14, top: g - 12, width: 3, height: 12, background: "#6d4430" }} />
          <span className="absolute" style={{ left: w + 51, top: g - 12, width: 3, height: 12, background: "#6d4430" }} />
          <Meal x={w + 22} y={g - 15} food="dosa" />
          <Meal x={w + 46} y={g - 15} food="idli" />
          <Person x={w + 62} y={g} look={lookFor(31)} pose="sip" t={2} style={{ scale: "-1 1" }} />
          <Bubble x={w + 18} y={g - 52} t={1} text="one more dosa!" />
        </>
      );
      break;
    case 17: // rock climbing: two climbers on ropes, and someone belaying at the bottom
      kids = (
        <>
          {[
            [0.38, 0, -110, 0],
            [0.66, 4, -80, 1],
          ].map(([fx, t, up, k]) => (
            <span key={k}>
              <span className="absolute" style={{ left: spot.ix + spot.iw * fx, top: spot.iy + 6, width: 1.2, height: g - spot.iy - 6, background: k ? "#ef5a3c" : "#2e8a55" }} />
              <div
                className="absolute"
                style={{ left: 0, top: 0, width: "100%", height: "100%", ["--climb" as string]: `${up}px`, animation: `pp-climb 14s ease-in-out ${-t}s infinite` } as CSSProperties}
              >
                <Person x={spot.ix + spot.iw * fx} y={g - 4} look={lookFor(36 + k)} pose="climb" t={t} />
              </div>
            </span>
          ))}
          <Person x={-10} y={g} look={lookFor(38)} pose="stand" t={1} />
          <Bubble x={-30} y={g - 48} t={3} text="you got this!" />
        </>
      );
      break;
    case 20: // Nenapu: coffee outside
      kids = (
        <>
          <Stool x={w + 6} y={g} />
          <Stool x={w + 50} y={g} />
          <Person x={w + 6} y={g} look={lookFor(40)} pose="sip" t={1} />
          <Table x={w + 28} y={g} />
          <Cup x={w + 22} y={g - 14} t={0.3} />
          <Cup x={w + 34} y={g - 14} t={1.3} />
          <Person x={w + 50} y={g} look={lookFor(41)} pose="chat" t={2} style={{ scale: "-1 1" }} />
        </>
      );
      break;
    case 10: // Phurr: a flutter of bright little birds looping round the café
      kids = (
        <>
          {[
            { c: "#ff4fa3", wing: "#ffd23f", path: `M ${w * 0.5} 20 C ${w + 60} -40, ${w + 60} 110, ${w * 0.5} 70 C -60 30, -60 -60, ${w * 0.5} 20`, dur: 7, t: 0 },
            { c: "#19c3d6", wing: "#ff7a2f", path: `M ${w * 0.2} 60 C ${w * 0.2} -50, ${w * 0.8} -50, ${w * 0.8} 60 C ${w * 0.8} 130, ${w * 0.2} 130, ${w * 0.2} 60`, dur: 5.5, t: 1.5 },
            { c: "#ffb000", wing: "#7b4dff", path: `M -30 40 Q ${w * 0.5} -70 ${w + 30} 40 Q ${w * 0.5} 120 -30 40`, dur: 6.5, t: 3 },
            { c: "#7bdc3a", wing: "#ff4f6d", path: `M ${w * 0.5} 0 C ${w} 0, ${w} 90, ${w * 0.5} 90 C 0 90, 0 0, ${w * 0.5} 0`, dur: 4.5, t: 0.7 },
            { c: "#ff6b3d", wing: "#19c3d6", path: `M 10 100 C 60 -30, 140 -30, ${w - 10} 100 C 140 40, 60 40, 10 100`, dur: 8, t: 4.2 },
          ].map((b, i) => (
            <div
              key={i}
              className="absolute left-0 top-0"
              style={{ width: 18, height: 12, scale: "1.8", offsetPath: `path("${b.path}")`, offsetRotate: "0deg", animation: `pp-orbit ${b.dur}s linear ${-b.t}s infinite` }}
            >
              <Birdie body={b.c} wing={b.wing} t={i * 0.1} />
            </div>
          ))}
          {/* two perched on the awning, hopping */}
          <div className="absolute" style={{ left: spot.ix + spot.iw * 0.25, top: spot.iy + 2, scale: "1.5", animation: "pp-hopbird 2.2s ease-in-out infinite" }}>
            <Birdie body="#ff4fa3" wing="#19c3d6" still />
          </div>
          <div className="absolute" style={{ left: spot.ix + spot.iw * 0.7, top: spot.iy, scale: "-1.5 1.5", animation: "pp-hopbird 2.6s ease-in-out .8s infinite" }}>
            <Birdie body="#ffb000" wing="#ff4f6d" still />
          </div>
          <Note x={w * 0.15} y={spot.iy - 10} t={0.4} c="#ff4fa3" />
          <Note x={w * 0.8} y={spot.iy} t={1.6} c="#19c3d6" />
        </>
      );
      break;
    case 3: // Sanjana: friends at the door
      kids = (
        <>
          <Person x={w + 4} y={g} look={lookFor(32)} pose="chat" />
          <Person x={w + 22} y={g} look={lookFor(34)} pose="stand" t={1} style={{ scale: "-1 1" }} />
        </>
      );
      break;
  }

  return kids ? <div className="pointer-events-none absolute inset-0">{kids}</div> : null;
}
