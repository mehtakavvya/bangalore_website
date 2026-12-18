"use client";

// "Come along" as a little paper ticket to Bangalore.
// Idle: it floats like it's caught in a sea breeze. Hover: it lifts and straightens, and the
// stub starts to peel. Click: a heart is punched in the stub, the stub tears off and flutters
// down, and a tiny plane draws a white line to the corner before Bangalore opens.

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { planeWhoosh, ticketPunch, ticketTear } from "./sfx";
import { createPortal } from "react-dom";

const INK = "#2314b5"; // the blue of the BANGALORE title
const PAPER = "#fff6e6";
const BLUSH = "#f4a6bd";

// Ticket size in design pixels (it sits inside the scaled Figma frame).
const W = 540;
const H = 116;
const STUB = 116; // width of the tear-off stub
const CUT = W - STUB; // where the perforation runs

type Phase = "idle" | "punch" | "tear" | "fly" | "leave";

// A tiny, minimal plane seen from above, nose pointing right (the direction it travels).
function Plane() {
  return (
    <svg width="30" height="26" viewBox="0 0 30 26" aria-hidden>
      <path
        d="M29 13 C29 11.6 27.6 11 26 11 L19 11 L12 2 L9 2 L13 11 L6 11 L3.5 7 L1.5 7 L3 13 L1.5 19 L3.5 19 L6 15 L13 15 L9 24 L12 24 L19 15 L26 15 C27.6 15 29 14.4 29 13 Z"
        fill="#ffffff"
        stroke={INK}
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </svg>
  );
}

// From the ticket's stub, a gentle rising curve out through the top-right corner of the screen.
function flightPath(x: number, y: number, vw: number) {
  return `M ${x} ${y} C ${x + 160} ${y - 10}, ${vw - 260} ${y * 0.45}, ${vw + 60} -60`;
}
export default function TicketButton({ left, top, href }: { left: number; top: number; href: string }) {
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("idle");
  const [origin, setOrigin] = useState({ x: 0, y: 0, rx: 0, vw: 0 });
  const ref = useRef<HTMLButtonElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    router.prefetch(href);
    const t = timers.current;
    return () => t.forEach(clearTimeout);
  }, [router, href]);

  const go = () => {
    if (phase !== "idle") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      router.push(href);
      return;
    }
    const r = ref.current?.getBoundingClientRect();
    // The plane sets off from the stub end of the ticket.
    if (r) setOrigin({ x: r.left + r.width / 2, y: r.top + r.height / 2, rx: r.right - 30, vw: window.innerWidth });
    setPhase("punch");
    const at = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));
    // Sounds to match: the punch now, the tear and the plane timed to their animations.
    ticketPunch();
    ticketTear(0.26);
    planeWhoosh(0.6);
    at(260, () => setPhase("tear")); // heart punched, stub tears off
    at(600, () => setPhase("fly")); // a tiny plane takes off, drawing a white line to the corner
    at(1850, () => router.push(href)); // the plane is out of sight: straight to Bangalore
  };

  const notch = (x: string, y: string, r: number) =>
    `radial-gradient(circle ${r}px at ${x} ${y}, #0000 97%, #000 100%)`;
  // Half-moon notches on both ends and where the perforation meets the edges.
  const ticketMask = [notch("0", "50%", 13), notch("100%", "50%", 13), notch(`${CUT}px`, "0", 10), notch(`${CUT}px`, "100%", 10)].join(", ");

  return (
    <>
      <style>{`
        @keyframes ticketFloat {
          0%, 100% { transform: translateY(0) rotate(-4deg); }
          50% { transform: translateY(-9px) rotate(-1.5deg); }
        }
        @keyframes ticketTwinkle {
          0%, 100% { transform: scale(.6) rotate(0deg); opacity: .5; }
          50% { transform: scale(1.1) rotate(45deg); opacity: 1; }
        }
        @keyframes ticketJiggle {
          0% { transform: translateY(-10px) rotate(0deg) scale(1.04); }
          30% { transform: translateY(-10px) rotate(-3deg) scale(1.06); }
          60% { transform: translateY(-10px) rotate(2deg) scale(1.05); }
          100% { transform: translateY(-10px) rotate(0deg) scale(1.04); }
        }
        @keyframes ticketStubFall {
          0% { transform: translate(0, 0) rotate(6deg); }
          30% { transform: translate(28px, 30px) rotate(-14deg); }
          60% { transform: translate(-6px, 150px) rotate(18deg); opacity: 1; }
          100% { transform: translate(40px, 330px) rotate(-10deg); opacity: 0; }
        }
        @keyframes ticketAway {
          0% { transform: translateY(-10px) rotate(0deg) scale(1.04); }
          35% { transform: translateY(4px) rotate(2deg) scale(1.02); }
          100% { transform: translateY(-140px) rotate(-8deg) scale(.6); opacity: 0; }
        }
        @keyframes ticketPunch {
          0% { transform: translate(-50%, -50%) scale(0); }
          70% { transform: translate(-50%, -50%) scale(1.25); }
          100% { transform: translate(-50%, -50%) scale(1); }
        }
        .ticket-float { animation: ticketFloat 3.4s ease-in-out infinite; transform-origin: 30% 60%; }
        .ticket-btn { transition: transform .35s cubic-bezier(.34,1.56,.64,1), filter .35s ease; }
        .ticket-btn:hover, .ticket-btn:focus-visible { transform: translateY(-10px) rotate(0deg) scale(1.04); filter: drop-shadow(0 14px 0 rgba(58,30,100,.22)); }
        .ticket-btn:active { transform: translateY(-6px) scale(1.01); }
        .ticket-float:has(.ticket-btn:hover), .ticket-float:has(.ticket-btn:focus-visible), .ticket-float.is-going { animation-play-state: paused; }
        .ticket-stub { transition: transform .4s cubic-bezier(.34,1.56,.64,1); transform-origin: 0 100%; }
        .ticket-btn:hover .ticket-stub, .ticket-btn:focus-visible .ticket-stub { transform: rotate(6deg); }
        .ticket-arrow { transition: transform .35s cubic-bezier(.34,1.56,.64,1); display: inline-block; }
        .ticket-btn:hover .ticket-arrow { transform: translateX(10px); }
        .ticket-btn.punch { animation: ticketJiggle .3s ease-out; transform: translateY(-10px) scale(1.04); }
        .ticket-btn.tear { transform: translateY(-10px) scale(1.04); }
        .ticket-btn.tear .ticket-stub, .ticket-btn.fly .ticket-stub, .ticket-btn.leave .ticket-stub { animation: ticketStubFall 1.1s cubic-bezier(.45,.05,.55,.95) forwards; }
        .ticket-btn.fly, .ticket-btn.leave { animation: ticketAway .8s cubic-bezier(.5,0,.75,0) forwards; }
        /* A tiny plane takes off from the ticket and heads out through the top-right corner,
           drawing a thin white contrail behind it. Plane and line share the same path and timing. */
        @keyframes ticketPlane {
          0% { offset-distance: 0%; opacity: 0; }
          8% { opacity: 1; }
          100% { offset-distance: 100%; opacity: 1; }
        }
        @keyframes ticketTrail { to { stroke-dashoffset: 0; } }
        @keyframes ticketTrailFade { from { opacity: .9; } to { opacity: 0; } }
        .ticket-plane { position: fixed; left: 0; top: 0; offset-rotate: auto; filter: drop-shadow(0 2px 2px rgba(40,20,80,.25)); animation: ticketPlane 1.3s cubic-bezier(.45,0,.35,1) forwards; }
        .ticket-trail { animation: ticketTrail 1.3s cubic-bezier(.45,0,.35,1) forwards, ticketTrailFade .6s ease 1.4s forwards; }
        .ticket-spark { animation: ticketTwinkle 1.8s ease-in-out infinite; }
        @media (prefers-reduced-motion: reduce) {
          .ticket-float, .ticket-spark { animation: none; }
        }
      `}</style>

      <div
        data-keep-clear
        className={`ticket-float absolute ${phase !== "idle" ? "is-going" : ""}`}
        style={{ left, top, width: W, height: H }}
      >
        <button
          ref={ref}
          type="button"
          onClick={go}
          aria-label="Come along to Bangalore"
          className={`ticket-btn ${phase} relative block h-full w-full cursor-pointer outline-none`}
          style={{ filter: "drop-shadow(0 8px 0 rgba(58,30,100,.22))" }}
        >
          {/* Main part of the ticket */}
          <span
            className="absolute inset-y-0 left-0 block"
            style={{
              width: CUT,
              background: PAPER,
              WebkitMaskImage: ticketMask,
              maskImage: ticketMask,
              WebkitMaskSize: `${W}px ${H}px`,
              maskSize: `${W}px ${H}px`,
              WebkitMaskComposite: "source-in",
              maskComposite: "intersect",
              borderRadius: "10px 0 0 10px",
            }}
          >
            <span
              className="absolute block rounded-[6px]"
              style={{ inset: 9, right: 6, border: `2px dashed ${BLUSH}` }}
            />
            <span
              className="absolute left-[34px] top-1/2 -translate-y-1/2 whitespace-nowrap leading-none"
              style={{ fontFamily: "var(--font-cal)", fontSize: 56, color: INK }}
            >
              Come along <span className="ticket-arrow">→</span>
            </span>
            <span
              className="ticket-spark absolute block leading-none"
              style={{ left: 18, top: 10, fontSize: 18, color: BLUSH }}
              aria-hidden
            >
              ✦
            </span>
          </span>

          {/* Tear-off stub, joined by a perforated line */}
          <span
            className="ticket-stub absolute inset-y-0 block"
            style={{
              left: CUT,
              width: STUB,
              background: PAPER,
              WebkitMaskImage: ticketMask,
              maskImage: ticketMask,
              WebkitMaskSize: `${W}px ${H}px`,
              maskSize: `${W}px ${H}px`,
              WebkitMaskPosition: `-${CUT}px 0`,
              maskPosition: `-${CUT}px 0`,
              WebkitMaskComposite: "source-in",
              maskComposite: "intersect",
              borderRadius: "0 10px 10px 0",
              borderLeft: `3px dotted ${BLUSH}`,
            }}
          >
            <span
              className="absolute inset-0 flex flex-col items-center justify-center gap-1 leading-none"
              style={{ color: INK }}
            >
              <span style={{ fontFamily: "var(--font-cal)", fontSize: 34 }}>BLR</span>
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] opacity-70">Dec 4–13</span>
              <span className="text-[9px] uppercase tracking-[0.25em] opacity-50">admit one</span>
            </span>
            {phase !== "idle" && (
              <span
                className="absolute block"
                style={{
                  left: "50%",
                  top: 22,
                  fontSize: 22,
                  lineHeight: 1,
                  color: "#b9a3cf", // a punched hole, showing the lavender behind
                  animation: "ticketPunch .25s cubic-bezier(.34,1.56,.64,1) forwards",
                }}
                aria-hidden
              >
                ♥
              </span>
            )}
          </span>
        </button>
      </div>

      {/* The plane and its contrail, on <body> so they can cross the whole screen. */}
      {(phase === "fly" || phase === "leave") &&
        createPortal(
          (() => {
            const path = flightPath(origin.rx, origin.y, origin.vw);
            return (
              <div aria-hidden className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
                <svg className="absolute inset-0 h-full w-full overflow-visible">
                  <path
                    className="ticket-trail"
                    d={path}
                    pathLength={1}
                    fill="none"
                    stroke="#ffffff"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeDasharray="1"
                    strokeDashoffset="1"
                  />
                </svg>
                <div className="ticket-plane" style={{ offsetPath: `path("${path}")` }}>
                  <Plane />
                </div>
              </div>
            );
          })(),
          document.body,
        )}

    </>
  );
}
