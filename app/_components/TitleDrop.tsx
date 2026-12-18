"use client";

// The "Bangalore" title, one letter at a time. Each letter is cut from title.png and sits at
// its own spot in that image, so together they look exactly like the original. On load the
// letters fall in one after another, land with a little squash, and settle.

// Position of each letter inside title.png (1680 x 945).
const LETTERS = [
  { id: "b", x: 205, y: 278, w: 376, h: 309 },
  { id: "a", x: 507, y: 373, w: 133, h: 194 },
  { id: "n", x: 640, y: 373, w: 106, h: 194 },
  { id: "g", x: 746, y: 373, w: 115, h: 194 },
  { id: "a2", x: 861, y: 373, w: 125, h: 194 },
  { id: "l", x: 986, y: 373, w: 82, h: 194 },
  { id: "o", x: 1068, y: 371, w: 133, h: 198 },
  { id: "r", x: 1201, y: 373, w: 94, h: 194 },
  { id: "e", x: 1295, y: 373, w: 105, h: 194 },
];

const START = 250; // ms before the first letter falls
const GAP = 110; // ms between letters
const FALL = 900; // ms for one letter to fall and settle

export default function TitleDrop({ left, top }: { left: number; top: number }) {
  return (
    <div role="img" aria-label="Bangalore" className="absolute" style={{ left, top, width: 1680, height: 945 }}>
      {LETTERS.map((l, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={l.id}
          src={`/images/title/${l.id}.png`}
          alt=""
          draggable={false}
          className="title-letter absolute select-none"
          style={{
            left: l.x,
            top: l.y,
            width: l.w,
            height: l.h,
            animationDelay: `${START + i * GAP}ms`,
            // The B is big and curly, so it lands a touch more gently.
            ["--tilt" as string]: `${i % 2 ? 6 : -6}deg`,
          }}
        />
      ))}
      <style>{`
        @keyframes letterDrop {
          0%   { transform: translateY(-620px) rotate(var(--tilt)); opacity: 0; }
          12%  { opacity: 1; }
          55%  { transform: translateY(0) rotate(0deg) scale(1, 1); animation-timing-function: ease-out; }
          66%  { transform: translateY(0) scale(1.12, .8); }
          78%  { transform: translateY(-26px) scale(.96, 1.05); animation-timing-function: ease-in; }
          90%  { transform: translateY(0) scale(1.04, .95); }
          100% { transform: translateY(0) scale(1, 1); opacity: 1; }
        }
        .title-letter {
          transform-origin: 50% 100%;
          opacity: 0;
          animation: letterDrop ${FALL}ms cubic-bezier(.55, 0, .9, .45) both;
        }
        @media (prefers-reduced-motion: reduce) {
          .title-letter { animation: none; opacity: 1; }
        }
      `}</style>
    </div>
  );
}
