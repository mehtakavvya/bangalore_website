// Tiny pixel-art drawings for the map: one character per pixel, "." is empty.
// Drawn as crisp SVG rectangles so they stay sharp at any size.

const PALETTE: Record<string, string> = {
  k: "#2b1d5c", // ink outline
  w: "#fff6e6", // cream
  W: "#ffffff",
  r: "#e4573d", // red
  p: "#f4a6bd", // pink
  P: "#e07a9a",
  y: "#f5c242", // yellow
  o: "#f08a3c", // orange
  g: "#4f9a2c", // green
  G: "#2f6b25", // dark green
  b: "#2f5fd0", // blue
  l: "#9cc3ff", // light blue
  n: "#8a5a3b", // brown
  c: "#5a3620", // dark brown
  e: "#b9b2c8", // grey
  v: "#7b5fd6", // violet
};

export const ICONS = {
  home: [
    "............",
    ".kkkkkkk....",
    ".kpppppk....",
    ".kpwpwpk....",
    ".kpppppk....",
    ".kpwpwpk....",
    ".kpppppk.k.k",
    ".kpwpwpk.kkk",
    ".kpppppk.kyk",
    ".kppnppk.kkk",
    ".kppnppk.kkk",
    "kkkkkkkkkkkk",
  ],
  school: [
    ".....kr.....",
    ".....krr....",
    ".....k......",
    "....kkk.....",
    "...kyyyk....",
    "..kyyyyyk...",
    ".kkkkkkkkk..",
    ".kwbwkwbwk..",
    ".kwwwkwwwk..",
    ".kwbwnwbwk..",
    ".kwwwnwwwk..",
    "kkkkkkkkkkk.",
  ],
  pasta: [
    "............",
    "............",
    "...y.yy.y...",
    "..yyyyyyyy..",
    ".yyryyyyryy.",
    "kkkkkkkkkkkk",
    "kwwwwwwwwwwk",
    ".kwpwwwwpwk.",
    "..kwwwwwwk..",
    "...kkkkkk...",
  ],
  disco: [
    ".....k......",
    ".....k......",
    "...kkkkk....",
    "..kwlwlwk...",
    ".kwlwlwlwk..",
    ".klwlwlwlk..",
    ".kwlwlwlwk..",
    "..klwlwlk...",
    "...kkkkk....",
    "y.........y.",
    "..y.....y...",
  ],
  coffee: [
    "...W..W.....",
    "....W..W....",
    "...W..W.....",
    ".kkkkkkkk...",
    ".krrrrrrkkk.",
    ".krwwwwrk.k.",
    ".krrrrrrk.k.",
    ".krrrrrrkkk.",
    "..krrrrk....",
    "..kkkkkk....",
    "kkkkkkkkkk..",
  ],
  cafe: [
    "rwrwrwrwrwrw",
    "rwrwrwrwrwrw",
    "kkkkkkkkkkkk",
    "kppppppppppk",
    "kpkkkpkkkkpk",
    "kpkllpkwwkpk",
    "kpkllpkwwkpk",
    "kpkkkpkwwkpk",
    "kppppppwwppk",
    "kkkkkkkkkkkk",
  ],
  bag: [
    "....kkkk....",
    "...k....k...",
    "...k....k...",
    ".kkkkkkkkkk.",
    ".kbbbbbbbbk.",
    ".kbbwwwwbbk.",
    ".kbbwbbwbbk.",
    ".kbbwwwwbbk.",
    ".kbbbbbbbbk.",
    ".kkkkkkkkkk.",
  ],
  bags: [
    "...kkk......",
    "..k...k.kkk.",
    "..k...kk...k",
    "kkkkkkkkk..k",
    "kooooookkkkk",
    "koooooookppk",
    "koowwoookppk",
    "kooooookkppk",
    "kooooookppkk",
    "kkkkkkkkkkk.",
  ],
  tree: [
    "....gggg....",
    "..gggggggg..",
    ".ggGgggggGg.",
    ".gggggGgggg.",
    "ggGgggggggGg",
    ".gggggGgggg.",
    "..gggggggg..",
    "....knnk....",
    ".....nn.....",
    "...gGnnGg...",
  ],
  bigtree: [
    "...gggg.gg..",
    ".ggggggggggg",
    "ggGgggGggggg",
    "gggggggggGgg",
    ".ggGggggggg.",
    "..ggggGgggg.",
    "...gg.nngg..",
    "......nn....",
    ".p..y.nn..p.",
    "GgGgGgnnGgGg",
  ],
  dumbbell: [
    "............",
    ".kk......kk.",
    "kbbk....kbbk",
    "kbbkkkkkkbbk",
    "kbbkeeeekbbk",
    "kbbkkkkkkbbk",
    "kbbk....kbbk",
    ".kk......kk.",
  ],
  leaf: [
    "..gggggggg..",
    ".gGgggggggg.",
    "gggyyyyyygGg",
    "ggyyoyyyyygg",
    "gGgyyyyyyggg",
    "ggggwwggwwgg",
    ".ggwwwggwwg.",
    "..gggggggg..",
  ],
  coconut: [
    "......r.....",
    "....G.rG....",
    ".....GG.....",
    "...kkkkk....",
    "..kgggggk...",
    ".kgggGgggk..",
    ".kggwgggggk.",
    ".kgggggggk..",
    "..kgggggk...",
    "...kkkkk....",
  ],
  book: [
    ".kkkkk.kkkkk",
    ".kwwwkkkwwwk",
    ".kwkkwkwkkwk",
    ".kwwwwkwwwwk",
    ".kwkkwkwkkwk",
    ".kwwwwkwwwwk",
    ".kwwwwkwwwwk",
    ".kkkkkkkkkkk",
    "..rr........",
  ],
  pizza: [
    ".nnnnnnnnnn.",
    ".nyyyyyyyyn.",
    "..yryyyryy..",
    "..yyyyyyy...",
    "...yyryy....",
    "...yyyyy....",
    "....yry.....",
    "....yy......",
    ".....y......",
  ],
  climb: [
    "kkkkkkkkkkkk",
    "keeeeeeeeeek",
    "keereeeeyeek",
    "keeeeeeeeeek",
    "keeeebeeeeek",
    "keyeeeeeeerk",
    "keeeeeeeeeek",
    "keeereeeyeek",
    "kebeeeeeeeek",
    "keeeeeeereek",
    "kkkkkkkkkkkk",
  ],
  church: [
    ".....k......",
    "....kkk.....",
    ".....k......",
    "....kwk.....",
    "...kwwwk....",
    "..kwwwwwk...",
    ".kkkkkkkkk..",
    ".kwwwwwwwk..",
    ".kwwlwlwwk..",
    ".kwwwnwwwk..",
    ".kwwwnwwwk..",
    "kkkkkkkkkkk.",
  ],
  croissant: [
    "............",
    "...oooooo...",
    "..oyoyoyoo..",
    ".ooyoyoyoyo.",
    "oonoooooonoo",
    "o..........o",
  ],
  cloche: [
    ".....kk.....",
    "....kyyk....",
    "...kyyyyk...",
    "..kyywyyyk..",
    ".kyyyyyyyyk.",
    ".kyyyyyyyyk.",
    "kkkkkkkkkkkk",
    "kwwwwwwwwwwk",
    ".kkkkkkkkkk.",
  ],
  xmas: [
    ".....y......",
    "....yyy.....",
    ".....g......",
    "....ggg.....",
    "...grggg....",
    "....ggg.....",
    "...ggggy....",
    "..gyggggr...",
    "...ggggg....",
    "..ggrgggyg..",
    ".ggggggggggg",
    ".....nn.....",
  ],
  plane: [
    ".....k......",
    "....kwk.....",
    "....kbk.....",
    "..kkkwkkk...",
    "kkwwwwwwwkk.",
    ".kkkkwkkkk..",
    "....kwk.....",
    "...kkwkk....",
    "....kkk.....",
  ],
  // Bangalore's green-and-yellow auto-rickshaw, facing right.
  auto: [
    "...kkkkkkkkk....",
    "..kyyyyyyyyyk...",
    ".kyk.......kyk..",
    ".kyk.......kykk.",
    "kyk.........kwk.",
    "kgggggggggggggk.",
    "kgggggGgggggggk.",
    "kgggggGggggggggk",
    "kkkgggkkkkkkgkkk",
    "..kcck.....kcck.",
    "...kk.......kk..",
  ],
  // A purple Namma Metro carriage.
  metro: [
    "kkkkkkkkkkkkkkkk",
    "kvvvvvvvvvvvvvvk",
    "kvlllvlllvlllvvk",
    "kvlllvlllvlllvlk",
    "kvvvvvvvvvvvvvvk",
    "kyyyyyyyyyyyyyyk",
    "kkkkkkkkkkkkkkkk",
    ".kk..kk..kk..kk.",
  ],
} as const;

export type IconName = keyof typeof ICONS;

/** Draws a pixel icon; `px` is the size of one pixel in screen pixels. */
export function PixelIcon({ name, px = 4, className, style }: { name: IconName; px?: number; className?: string; style?: React.CSSProperties }) {
  const rows = ICONS[name];
  const w = Math.max(...rows.map((r) => r.length));
  const h = rows.length;
  const rects: React.ReactElement[] = [];
  rows.forEach((row, y) => {
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === ".") {
        x++;
        continue;
      }
      // Merge runs of the same colour into one rectangle.
      let end = x + 1;
      while (end < row.length && row[end] === ch) end++;
      rects.push(<rect key={`${y}-${x}`} x={x} y={y} width={end - x} height={1} fill={PALETTE[ch] ?? "#000"} />);
      x = end;
    }
  });
  return (
    <svg
      width={w * px}
      height={h * px}
      viewBox={`0 0 ${w} ${h}`}
      shapeRendering="crispEdges"
      className={className}
      style={style}
      aria-hidden
    >
      {rects}
    </svg>
  );
}
