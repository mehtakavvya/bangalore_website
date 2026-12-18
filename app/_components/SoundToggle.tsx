"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useTall } from "./useTall";
import { SOUND_EVENT, setSoundOn, soundLive, soundOn } from "./sfx";

// A small paper button in the corner of every page: turns all the site's sounds on or off.
// Sound starts with the first click or tap anywhere, as browsers require. It sits under any
// open overlay (like the postcards), so it never covers their buttons.
export default function SoundToggle() {
  const [state, setState] = useState<"on" | "off" | "waiting">("waiting");
  const wasRunning = useRef(false);
  // Bottom-right, except on the wide map, where the key card fills that corner: there it goes
  // top-right. (On tall screens the map's key sits lower down, so bottom-right is free.)
  const tall = useTall();
  const corner = usePathname() === "/map" && !tall ? "top-5 right-5" : "bottom-5 right-5";

  useEffect(() => {
    const read = () => setState(!soundOn() ? "off" : soundLive() ? "on" : "waiting");
    read();
    window.addEventListener(SOUND_EVENT, read);
    return () => window.removeEventListener(SOUND_EVENT, read);
  }, []);

  const label = state === "on" ? "sound on" : state === "off" ? "sound off" : "tap for sound";

  return (
    <button
      type="button"
      data-keep-clear
      aria-pressed={state === "on"}
      aria-label={state === "on" ? "Turn sound off" : "Turn sound on"}
      // Remember whether sound was already playing before this press unlocked it.
      onPointerDown={() => (wasRunning.current = soundLive())}
      onClick={() => {
        if (state === "off") setSoundOn(true);
        else if (wasRunning.current) setSoundOn(false);
        else setSoundOn(true); // this press just let sound start
      }}
      className={`fixed ${corner} z-20 flex items-center gap-2 rounded-md px-3 py-2 text-[13px] uppercase tracking-wider transition-transform hover:-translate-y-0.5`}
      style={{
        background: "#fdf6e7",
        color: "#1b00ad",
        fontFamily: "var(--font-pixel), monospace",
        boxShadow: "0 3px 0 rgba(27,0,173,0.18), 0 8px 18px rgba(60,30,90,0.18)",
      }}
    >
      <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges">
        <path d="M2 6h3l4-3v10l-4-3H2z" fill="currentColor" />
        {state === "on" ? (
          <path d="M11 5h1v1h1v4h-1v1h-1v-1h1V6h-1zM13 3h1v1h1v8h-1v1h-1v-1h1V4h-1z" fill="currentColor" />
        ) : (
          <path d="M11 6h1v1h1V6h1v1h-1v1h1v1h-1V8h-1v1h-1V8h1V7h-1z" fill="currentColor" />
        )}
      </svg>
      {label}
    </button>
  );
}
