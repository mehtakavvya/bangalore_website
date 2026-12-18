"use client";

import FoldText from "./FoldText";

// The "Bangalore" title on the home screen, with the React Bits FoldText effect:
// each letter swings open like folded paper on load, and letters near the cursor
// fold partly away and ease back as it passes.
// Same look and place as the original lettering (blue serif, script B).
export default function FoldTitle({ left = 115, top = 92 }: { left?: number; top?: number }) {
  return (
    <div className="fold-title absolute select-none" style={{ left, top }}>
      <FoldText
        text="BANGALORE"
        foldStyle="paper"
        splitBy="char"
        hinge="top"
        trigger="mount"
        foldAngle={92}
        duration={0.9}
        stagger={0.09}
        staggerFrom="start"
        ease="power3.out"
        hoverRefold
        refoldRadius={160}
        refoldAngle={45}
        perspective={900}
        creaseShading={0.55}
        fontSize={273}
        fontWeight={400}
        color="#1b00ad"
      />
      <style>{`
        .fold-title .fold-text {
          font-family: var(--font-title), serif;
          line-height: 1;
          letter-spacing: -0.078em;
          white-space: nowrap;
          cursor: default;
        }
        .fold-title .fold-text-word { display: inline-flex; align-items: baseline; }
        .fold-title .fold-text-word > .fold-text-segment:first-child {
          font-family: var(--font-title-script), cursive;
          font-size: 1.82em;
          margin-right: 0.08em; /* clean gap between the B and the A */
          position: relative;
          z-index: 1;
        }
      `}</style>
    </div>
  );
}
