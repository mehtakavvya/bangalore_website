"use client";

// Where the "Come along" ticket lands. It opens on the same cream as the ticket's wipe, so the
// hand-off is seamless, then the scene settles in. A placeholder until the trip diary is built.

import Link from "next/link";
import type { CSSProperties } from "react";

const INK = "#2314b5";
const PAPER = "#fff6e6";

const STAMPS = ["/images/stamps/stamp-02.jpg", "/images/stamps/stamp-03.jpg", "/images/stamps/stamp-09.jpg"];

export default function Arrival() {
  return (
    <main className="fixed inset-0 overflow-hidden bg-[#c9b6d8]">
      <style>{`
        @keyframes arriveScene { from { transform: scale(1.12); filter: blur(6px); } to { transform: scale(1); filter: blur(0); } }
        @keyframes arriveCover { from { opacity: 1; } to { opacity: 0; visibility: hidden; } }
        @keyframes arriveRise { from { opacity: 0; transform: translateY(24px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes arriveStamp { from { opacity: 0; transform: translateY(40px) rotate(0deg) scale(.6); } to { opacity: 1; transform: translateY(0) rotate(var(--r)) scale(1); } }
        .arrive-scene { animation: arriveScene 1.6s cubic-bezier(.22,1,.36,1) both; }
        .arrive-cover { animation: arriveCover .9s ease .1s both; }
        .arrive-rise { animation: arriveRise .9s cubic-bezier(.22,1,.36,1) both; }
        .arrive-stamp { animation: arriveStamp .8s cubic-bezier(.34,1.56,.64,1) both; }
        @media (prefers-reduced-motion: reduce) {
          .arrive-scene, .arrive-cover, .arrive-rise, .arrive-stamp { animation: none; }
          .arrive-cover { display: none; }
        }
      `}</style>

      {/* The same pixel scene, now with you "in" it. */}
      <div
        className="arrive-scene absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: "url(/images/scene-full.png)", imageRendering: "pixelated" }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#fff6e6]/10 via-transparent to-[#2a1650]/30" />

      <div className="relative flex h-full flex-col items-center justify-center px-6 text-center">
        <p
          className="arrive-rise text-sm uppercase tracking-[0.35em]"
          style={{ color: INK, animationDelay: ".7s" }}
        >
          4 – 13 December 2026
        </p>
        <h1
          className="arrive-rise mt-3 leading-none"
          style={{ fontFamily: "var(--font-cal)", fontSize: "clamp(48px, 8vw, 120px)", color: INK, animationDelay: ".85s" }}
        >
          Namma Bengaluru
        </h1>

        <div className="mt-10 flex items-end justify-center gap-6">
          {STAMPS.map((src, i) => (
            <span
              key={src}
              className="arrive-stamp block p-2 shadow-[0_10px_20px_rgba(38,24,12,.25)]"
              style={
                {
                  background: PAPER,
                  "--r": `${[-8, 3, 9][i]}deg`,
                  animationDelay: `${1.1 + i * 0.15}s`,
                } as CSSProperties
              }
            >
              <span
                className="block h-[120px] w-[90px] bg-cover bg-center"
                style={{ backgroundImage: `url(${src})` }}
              />
            </span>
          ))}
        </div>

        <p
          className="arrive-rise mt-10 max-w-md text-base text-white drop-shadow-[0_1px_2px_rgba(0,0,0,.4)]"
          style={{ animationDelay: "1.6s" }}
        >
          The diary of my ten days here is on its way.
        </p>
        <Link
          href="/"
          className="arrive-rise mt-4 text-sm text-white underline decoration-dotted underline-offset-4 drop-shadow-[0_1px_2px_rgba(0,0,0,.4)] hover:opacity-80"
          style={{ animationDelay: "1.8s" }}
        >
          ← back to the boardwalk
        </Link>
      </div>

      {/* Picks up where the ticket's cream wipe left off, then melts away. */}
      <div aria-hidden className="arrive-cover pointer-events-none absolute inset-0" style={{ background: PAPER }} />
    </main>
  );
}
