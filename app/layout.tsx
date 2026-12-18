import type { Metadata } from "next";
import { Cal_Sans, Gaegu, Geist, Geist_Mono, Instrument_Serif, Pinyon_Script, Silkscreen, VT323 } from "next/font/google";
import "./globals.css";
import SoundToggle from "./_components/SoundToggle";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// The "Come along" lettering in the Figma design.
const calSans = Cal_Sans({
  variable: "--font-cal",
  weight: "400",
  subsets: ["latin"],
});

// The handwritten note on the banana leaf.
const gaegu = Gaegu({
  variable: "--font-gaegu",
  weight: "700",
  subsets: ["latin"],
});

// Pixel lettering on the trip map.
const silkscreen = Silkscreen({
  variable: "--font-pixel",
  weight: "400",
  subsets: ["latin"],
});

// Body text in the pixel hover boxes on the map.
const vt323 = VT323({
  variable: "--font-pixel-body",
  weight: "400",
  subsets: ["latin"],
});

// The "Bangalore" title on the home screen: a tall serif, with a curly script B.
const titleSerif = Instrument_Serif({
  variable: "--font-title",
  weight: "400",
  subsets: ["latin"],
});
const titleScript = Pinyon_Script({
  variable: "--font-title-script",
  weight: "400",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Bangalore, through my eyes",
  description: "A digital diary of my Bangalore trip.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${calSans.variable} ${gaegu.variable} ${silkscreen.variable} ${vt323.variable} ${titleSerif.variable} ${titleScript.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        {/* the sound on/off button, on every page */}
        <SoundToggle />
      </body>
    </html>
  );
}
