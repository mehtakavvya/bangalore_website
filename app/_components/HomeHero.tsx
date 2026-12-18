"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import PostcardTrail from "./PostcardTrail";
import TicketButton from "./TicketButton";
import FoldTitle from "./FoldTitle";
import SceneBackdrop from "./SceneBackdrop";
import { attachHomeSound, playTick } from "./homeSound";

// Desktop design size, from the Figma frame "MacBook Pro 16" - 4".
const STAGE_W = 1728;
const STAGE_H = 1121;

// Caricature box in the frame (Figma node 3:26).
// Me waving, cut out of my video (design/make-wave-video.js, looped by design/make-wave-loop.js):
// I wave, rest with my hand down for about 3 seconds, and wave again. A see-through animation,
// sized and placed so I stand exactly where the old still pose stood.
const WAVE = { x: 784, y: 537, w: 434, h: 597 };

// The background image in Figma (node 3:25) is bigger than the frame; it reaches past every edge.
const SCENE = { x: -241, y: -33, w: 2368, h: 1184 };

const STAMPS = Array.from({ length: 11 }, (_, i) => `/images/stamps/stamp-${String(i + 1).padStart(2, "0")}.jpg`);

export default function HomeHero() {
  const stageRef = useRef<HTMLDivElement>(null);

  // The quiet sea, starting with the first click or tap (the corner button turns it on or off).
  useEffect(() => attachHomeSound(), []);

  // Fit the whole Figma frame in the window (nothing cut off), centred. The rest of the
  // background, which reaches past the frame, fills the leftover space at the edges.
  useEffect(() => {
    const fit = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      // Whole frame visible, but never so small that the background stops covering the screen.
      const s = Math.max(Math.min(vw / STAGE_W, vh / STAGE_H), vw / SCENE.w, vh / SCENE.h);
      let left = (vw - STAGE_W * s) / 2;
      let top = (vh - STAGE_H * s) / 2;
      // Keep the background covering every edge of the screen.
      left = Math.min(left, -SCENE.x * s);
      left = Math.max(left, vw - (SCENE.x + SCENE.w) * s);
      top = Math.min(top, -SCENE.y * s);
      top = Math.max(top, vh - (SCENE.y + SCENE.h) * s);
      if (stageRef.current) {
        stageRef.current.style.transform = `translate(${left}px, ${top}px) scale(${s})`;
      }
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  return (
    <main className="fixed inset-0 overflow-hidden bg-[#c9b6d8]">
      <div
        ref={stageRef}
        className="absolute left-0 top-0 origin-top-left"
        style={{ width: STAGE_W, height: STAGE_H }}
      >
        {/* The scene, in layers: drifting clouds and a sweeping lighthouse beam. */}
        <SceneBackdrop scene={SCENE} stageW={STAGE_W} stageH={STAGE_H} />
        {/* Everything else is clipped to the frame, as in Figma. */}
        <div className="absolute inset-0 overflow-hidden">
        <FoldTitle />
        <Image
          src="/images/me-wave.webp"
          alt="Me, with my suitcase, waving hello"
          width={480}
          height={660}
          unoptimized
          preload
          className="absolute max-w-none"
          style={{ left: WAVE.x, top: WAVE.y, width: WAVE.w, height: WAVE.h }}
        />
        {/* "Come along" (Figma node 3:28), as a ticket into Bangalore. */}
        <TicketButton left={1022} top={438} href="/bangalore" />
        </div>
      </div>

      {/* Photos from the trip, as postage stamps along the cursor's path (about half the default size). */}
      <PostcardTrail
        images={STAMPS}
        cardSize={110}
        borderWidth={7}
        notchSize={8}
        enterOffset={26}
        spawnDistance={90}
        shadowStrength={0.7}
        avoidSelector="[data-keep-clear]"
        onSpawn={playTick}
      />

      {/* Sea sounds and the trail's ticks: start with the first click or tap; this turns them off. */}
    </main>
  );
}
