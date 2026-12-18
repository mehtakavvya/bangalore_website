"use client";

// Cursor Trail, ported from the Framer component (framer.com/m/CursorTrail-ZCJA.js)
// to plain React, without Framer's runtime. Squares (or circles) snap to an invisible
// grid behind the cursor and fade away. It covers the page as a click-through layer.

import { startTransition, useEffect, useRef, useState } from "react";

type Props = {
  shape?: "square" | "circle";
  squareSize?: number; // px
  fadeDuration?: number; // ms
  color?: string;
  maxSquares?: number;
};

type Square = { x: number; y: number; key: number; created: number };

export default function CursorTrail({
  shape = "square",
  squareSize = 32,
  fadeDuration = 700,
  color = "#222",
  maxSquares = 30,
}: Props) {
  const [squares, setSquares] = useState<Square[]>([]);
  const keyRef = useRef(0);

  // Add a square at the grid cell under the cursor.
  useEffect(() => {
    const handle = (e: MouseEvent) => {
      const x = Math.floor(e.clientX / squareSize) * squareSize;
      const y = Math.floor(e.clientY / squareSize) * squareSize;
      const now = Date.now();
      startTransition(() => {
        setSquares((prev) => {
          const last = prev[prev.length - 1];
          if (last && last.x === x && last.y === y) return prev; // same cell
          return [...prev, { x, y, key: keyRef.current++, created: now }].slice(-maxSquares);
        });
      });
    };
    window.addEventListener("mousemove", handle);
    return () => window.removeEventListener("mousemove", handle);
  }, [squareSize, maxSquares]);

  // Re-render every frame so squares fade, and drop the old ones.
  useEffect(() => {
    let raf = 0;
    const clean = () => {
      const now = Date.now();
      startTransition(() => {
        setSquares((prev) => prev.filter((sq) => now - sq.created < fadeDuration));
      });
      raf = requestAnimationFrame(clean);
    };
    raf = requestAnimationFrame(clean);
    return () => cancelAnimationFrame(raf);
  }, [fadeDuration]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
      {squares.map((sq) => {
        const age = Date.now() - sq.created;
        const opacity = 1 - Math.min(1, age / fadeDuration);
        return (
          <div
            key={sq.key}
            style={{
              position: "absolute",
              left: sq.x,
              top: sq.y,
              width: squareSize,
              height: squareSize,
              background: color,
              opacity,
              borderRadius: shape === "circle" ? "50%" : 0,
              transition: "opacity 0.2s linear",
              willChange: "opacity",
            }}
          />
        );
      })}
    </div>
  );
}
