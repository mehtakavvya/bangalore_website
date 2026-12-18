// Where everything sits on the island map. Exported from the Figma frame
// "Compact tilted map" (node 96:11875): the stage is that frame, the world is the
// tilted island inside it, and every standing thing is a billboard on the island.

export const STAGE = { w: 1728, h: 1117, perspective: 2600 };

/** The tilted island, in stage pixels. The ground image has 40 px of padding on every side. */
export const WORLD = { x: -372, y: -274, w: 2207.66, h: 1692.54, z: -1049.55, tilt: 40, groundPad: 40 };

export type Art =
  | "zoya"
  | "mesa"
  | "sanjana"
  | "calisthenics"
  | "jollygunj"
  | "ccd"
  | "nenapu"
  | "phurr"
  | "hitw"
  | "nexus"
  | "streets"
  | "babai"
  | "lanes"
  | "paperpie"
  | "park"
  | "mezzikki"
  | "climbing"
  | "pizza"
  | "churchst"
  | "airport"
  | "auto"
  | "metro"
  | "tree";

export const artSrc = (a: Art) => `/images/map/${a}.webp`;

/** The 21 numbered stops, in the order of the key. `id` matches a place in trip.ts. */
export const KEY: { num: number; id: string; name: string }[] = [
  { num: 1, id: "zoya", name: "Zoya" },
  { num: 2, id: "mesa", name: "Mesa School" },
  { num: 3, id: "sanjana", name: "Sanjana" },
  { num: 4, id: "jollygunj", name: "Jollygunj" },
  { num: 5, id: "hitw", name: "Hole in the Wall" },
  { num: 6, id: "nexus", name: "Nexus Mall" },
  { num: 7, id: "cubbon", name: "Cubbon Park" },
  { num: 8, id: "ccd", name: "Cafe Coffee Day" },
  { num: 9, id: "streets", name: "Street shopping" },
  { num: 10, id: "phurr", name: "Phurr" },
  { num: 11, id: "babai", name: "Babai Tiffins" },
  { num: 12, id: "lanes", name: "HSR lanes" },
  { num: 13, id: "paperpie", name: "Paper & Pie" },
  { num: 14, id: "park", name: "A cute park" },
  { num: 15, id: "calisthenics", name: "Calisthenics park" },
  { num: 16, id: "mezzikki", name: "Mezzikki" },
  { num: 17, id: "climbing", name: "Rock climbing" },
  { num: 18, id: "italian", name: "Light of Italy" },
  { num: 19, id: "church", name: "Church Street" },
  { num: 20, id: "nenapu", name: "Nenapu" },
  { num: 21, id: "airport", name: "Kempegowda Airport" },
];

export const AIRPORT_NUM = 21;

/** A numbered place: its frame on the island, and its art inside the frame (the badge sits on top). */
export type Spot = {
  kind: "spot";
  num: number;
  art: Art;
  x: number;
  y: number;
  w: number;
  h: number;
  ix: number;
  iy: number;
  iw: number;
  ih: number;
};
export type Deco = { kind: "deco"; art: Art; x: number; y: number; w: number; h: number };

const S = (num: number, art: Art, x: number, y: number, w: number, h: number, ix: number, iw: number, ih: number): Spot => ({
  kind: "spot",
  num,
  art,
  x,
  y,
  w,
  h,
  ix,
  iy: 71.1,
  iw,
  ih,
});
const D = (art: Art, x: number, y: number, w: number, h: number): Deco => ({ kind: "deco", art, x, y, w, h });

/** Back to front (sorted by where each one stands), so nearer things cover farther ones. */
export const ITEMS: (Spot | Deco)[] = [
  D("tree", 317, 140, 56, 68),
  D("tree", 401, 149, 58, 71),
  D("tree", 249, 159, 62, 76),
  D("tree", 1229, 167, 60, 73),
  D("tree", 1513, 171, 57, 70),
  D("tree", 449, 182, 72, 88),
  D("tree", 1086, 205, 62, 76),
  D("tree", 205, 200, 70, 85),
  D("churchst", 749, 250, 90, 45),
  D("streets", 878, 252, 76, 43),
  D("tree", 1749, 239, 47, 58),
  D("tree", 1321, 230, 66, 80),
  D("tree", 480, 252, 60, 73),
  S(7, "tree", 265.7, 148, 208.5, 192, 49, 110, 134),
  D("tree", 1036, 268, 60, 73),
  D("tree", 188, 270, 64, 78),
  D("tree", 479, 312, 52, 63),
  S(19, "churchst", 759, 235, 190, 146, 8, 175, 88),
  D("streets", 756, 346, 72, 41),
  D("churchst", 874, 343, 88, 44),
  D("tree", 1928, 321, 56, 68),
  D("tree", 1742, 336, 54, 65),
  D("tree", 1833, 372, 55, 67),
  D("tree", 1117, 388, 63, 76),
  D("churchst", 751, 430, 86, 43),
  D("streets", 879, 431, 74, 42),
  D("tree", 281, 416, 56, 68),
  D("tree", 1816, 450, 45, 55),
  D("tree", 568, 549, 53, 65),
  D("tree", 217, 582, 56, 68),
  S(9, "streets", 1141, 533, 220.8, 173, 9, 203, 115),
  D("tree", 653, 659, 45, 55),
  S(6, "nexus", 870, 492, 214.6, 233, 9, 197, 175),
  S(10, "phurr", 316, 530, 202.4, 213, 8, 186, 155),
  S(5, "hitw", 1418, 541, 196.2, 202, 8, 181, 144),
  D("tree", 579, 700, 55, 67),
  D("tree", 819, 706, 59, 71),
  S(12, "lanes", 1728, 734, 165.6, 234, 7, 152, 176),
  S(4, "jollygunj", 277, 773, 202.4, 213, 8, 186, 155),
  S(16, "mezzikki", 1239, 774, 202.4, 212, 8, 186, 154),
  D("tree", 1800, 1022, 62, 76),
  D("tree", 722, 1045, 50, 61),
  S(20, "nenapu", 189, 1003, 202.4, 206, 8, 186, 148),
  S(8, "ccd", 476, 958, 196.2, 251, 8, 181, 193),
  D("tree", 1782, 1146, 59, 71),
  S(18, "pizza", 1238, 1000, 184, 219, 7, 169, 161),
  S(11, "babai", 1529, 1008, 208.5, 211, 8, 192, 153),
  D("tree", 976, 1149, 59, 72),
  D("tree", 712, 1142, 66, 81),
  D("tree", 1904, 1179, 55, 67),
  S(3, "sanjana", 415, 1210, 202.4, 205, 8, 186, 147),
  S(14, "park", 1647, 1220, 208.5, 195, 8, 192, 137),
  S(13, "paperpie", 1288, 1209, 202.4, 215, 8, 186, 157),
  S(2, "mesa", 942, 1225, 245.3, 246, 10, 226, 188),
  S(1, "zoya", 699, 1252, 202.4, 293, 8, 186, 235),
  S(15, "calisthenics", 215, 1402, 190.1, 172, 8, 175, 114),
  S(17, "climbing", 1658, 1332, 147.2, 250, 6, 135, 192),
];

/** The airport sits on its own little islet in the sky, top right of the stage (flat, not tilted). */
export const ISLET = { x: 1161, y: 51, w: 250, h: 170 };

/** The key card, in stage pixels. */
export const KEY_BOX = { x: 1451, y: 366, w: 241 };

/** What each place had in store: the hover summary, written from my notes in trip.ts. */
export const ABOUT: Record<number, string> = {
  1: "Home for the ten days. A house party on the first night, and a fun night in with Nupur later on.",
  2: "Meeting so many people, great food and coffee, studying all day with Nupur, and singing on stage at sunset.",
  3: "Delicious pasta made by Prithvi, the OG family ice cream, and really nice photos.",
  4: "My first official party, and the lore from that night.",
  5: "With my brother Shubham at such an aesthetic café. Really good food, and pictures.",
  6: "Decathlon, random photos, and a fridge magnet to take home.",
  7: "The whole Sunday morning, till about 1 p.m. Photos, and the reels.",
  8: "Took the metro here. A great chat with the barista, finished my editing, and Vietnamese iced coffee.",
  9: "Street shopping with friends at night, and a photo together.",
  10: "Dinner with Shubham and Nupur, our second meetup. Amazing food and photos.",
  11: "Breakfast with Shubham: really good South Indian food, juice and custard.",
  12: "Walking and talking through the lanes, with coconut water.",
  13: "A book café. More editing work, and really nice photos.",
  14: "A really cute park.",
  15: "About 1 km from Zoya. Photos and videos.",
  16: "Dinner with Yashendu, really good food, and Christmas decorations everywhere.",
  17: "Rock climbing with Pranjul, my content-creator friend.",
  18: "Pizza at a lovely Italian place.",
  19: "The whole day, till evening: really good food, things to see, and meeting Veer, my school friend.",
  20: "A night out with Prithvi.",
  21: "Beautifully decorated. Met an amazing lady at the lounge, and such nice colours in the plane.",
};

/** Street lamps along the roads, in world pixels (where each post stands). */
export const LAMPS: [number, number][] = [
  [1069, 768], [1339, 749], [1470, 848], [1638, 796], [1497, 1036], [1433, 1248], [1230, 1305],
  [1281, 1468], [1499, 1503], [970, 1491], [697, 1528], [426, 1450], [481, 1259], [1904, 871],
  // Church Street lanes
  [740, 318], [968, 318], [740, 462], [968, 462],
];

/** Road curves as quadratic beziers [x0, y0, cx, cy, x1, y1], in world pixels: for walkers. */
export const ROADS: number[][] = [
  [977, 737, 952, 617, 911, 502], [977, 737, 1070, 743, 1161, 737], [977, 737, 1086, 841, 1207, 928],
  [1251, 718, 1341, 718, 1430, 730], [1251, 718, 1268, 815, 1298, 909], [1516, 755, 1446, 828, 1387, 909],
  [1516, 755, 1625, 816, 1723, 891], [1340, 998, 1348, 1076, 1344, 1154], [1340, 998, 1498, 1014, 1655, 1008],
  [1330, 1231, 1340, 1302, 1360, 1370], [1330, 1231, 1431, 1217, 1532, 1217], [1330, 1231, 1253, 1327, 1165, 1411],
  [1389, 1436, 1279, 1437, 1171, 1452], [1389, 1436, 1461, 1356, 1542, 1288], [1389, 1436, 1511, 1473, 1625, 1525],
  [1633, 1231, 1704, 1156, 1763, 1072], [1065, 1483, 980, 1520, 892, 1545], [800, 1557, 712, 1500, 617, 1457],
  [800, 1557, 635, 1544, 472, 1553], [516, 1427, 526, 1356, 545, 1287], [516, 1427, 440, 1470, 371, 1523],
  [516, 1427, 450, 1348, 375, 1279], [574, 1221, 480, 1234, 385, 1234], [574, 1221, 498, 1156, 433, 1081],
  [310, 1586, 286, 1465, 280, 1344], [290, 1221, 330, 1151, 359, 1076], [1811, 980, 1955, 738, 2047, 478],
];

/** The Church Street lanes [x0, y0, x1, y1] and the Cubbon walking loop [cx, cy, rx, ry]. */
export const LANES: number[][] = [
  [684, 393, 1024, 393], [704, 303, 1004, 303], [704, 478, 1004, 478],
  [734, 278, 734, 503], [854, 278, 854, 503], [974, 278, 974, 503],
];
export const CUBBON_LOOP = [370, 300, 110, 55];

/** Busy spots: roads near these get more people. [x, y] in world pixels. */
export const HUBS: [number, number][] = [
  [854, 393], // Church Street
  [1251, 706], // street shopping
  [1065, 1471], // Mesa
  [1811, 968], // HSR lanes
  [800, 1545], // Zoya
];

/**
 * Every street lamp on the island: the hand-placed ones, plus a lamp every so often on
 * alternate sides of each road, kept off the buildings, trees and each other.
 */
export const ALL_LAMPS: [number, number][] = (() => {
  const out: [number, number][] = [...LAMPS];
  const blocked = (x: number, y: number) =>
    ITEMS.some((it) =>
      it.kind === "spot"
        ? x > it.x - 6 && x < it.x + it.w + 6 && y > it.y + 50 && y < it.y + it.h + 14
        : x > it.x - 4 && x < it.x + it.w + 4 && y > it.y + it.h - 22 && y < it.y + it.h + 8,
    );
  let side = 1;
  for (const [x0, y0, cx, cy, x1, y1] of ROADS) {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.max(1, Math.round(len / 80));
    for (let k = 1; k <= n; k++) {
      const t = k / (n + 1);
      const px = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * cx + t * t * x1;
      const py = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * cy + t * t * y1;
      const dx = 2 * (1 - t) * (cx - x0) + 2 * t * (x1 - cx);
      const dy = 2 * (1 - t) * (cy - y0) + 2 * t * (y1 - cy);
      const L = Math.hypot(dx, dy) || 1;
      side = -side;
      const x = Math.round(px - (dy / L) * 26 * side);
      const y = Math.round(py + (dx / L) * 26 * side);
      if (blocked(x, y) || out.some(([lx, ly]) => Math.hypot(lx - x, ly - y) < 68)) continue;
      out.push([x, y]);
    }
  }
  return out;
})();
