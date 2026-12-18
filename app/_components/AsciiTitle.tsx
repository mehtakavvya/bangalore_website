"use client";

import { useEffect, useState } from "react";
import ASCIIText from "./ASCIIText";

// The "Bangalore" title on the home screen, drawn with the React Bits ASCII text effect:
// it decodes out of random characters on load, sways gently, tilts toward the cursor,
// scrambles under it, and sends a ring of characters out when clicked.
// The box sits where the old lettering was, in design px of the home-screen stage.
const BOX = { left: 160, top: 80, width: 1400, height: 560 };

export default function AsciiTitle() {
  // The ASCII canvas needs the real font name; next/font gives it to us through a CSS variable.
  // Cal Sans (the "Come along" font) is chunky enough for the letters to read in characters.
  const [font, setFont] = useState<string | null>(null);
  useEffect(() => {
    const family = getComputedStyle(document.documentElement).getPropertyValue("--font-cal").trim();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFont(family || "serif");
  }, []);

  return (
    <div className="absolute" style={BOX}>
      {font && (
        <ASCIIText
          text="BANGALORE"
          fontFamily={font}
          fontWeight={400}
          glyphFontFamily="Consolas, ui-monospace, Menlo, monospace"
          glyphFontWeight={700}
          textColor="#ffffff"
          colors={["#1b00ad", "#2a12c9", "#4b2fe0"]}
          asciiFontSize={10}
          textScale={1.1}
          blocks={0}
          waves={0.6}
          waveSpeed={0.8}
          chroma={0.8}
          tilt={0.6}
          hueShift={0.3}
          scramble={0.6}
          clickRipple
          intro
          idle
          interactive
        />
      )}
    </div>
  );
}
