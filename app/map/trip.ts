// The trip, as data for the map: where each place is, and the order I went in.
// Places sit at the real centre of their area (not exact addresses), so distances and
// directions on the map are true. Source: design/trip-itinerary.md.

import type { IconName } from "./pixelIcons";

// The map is a grid of cells, each about 50 m on the ground. Bounds: lon 77.545–77.680, lat 12.865–13.000.
export const GRID = 300;
export const CELL = 8; // screen pixels per cell at zoom 1
export const WORLD = GRID * CELL;

const LON0 = 77.545;
const LAT0 = 13.0;
const PER_LON = 2170; // cells per degree of longitude at this latitude (108.5 km / 50 m)
const PER_LAT = 2212; // cells per degree of latitude (110.6 km / 50 m)

/** Real coordinates to map cells. */
export const toCell = (lat: number, lon: number) => ({ x: (lon - LON0) * PER_LON, y: (LAT0 - lat) * PER_LAT });
/** Real coordinates to world pixels at zoom 1. */
export const toWorld = (lat: number, lon: number) => {
  const c = toCell(lat, lon);
  return { x: c.x * CELL, y: c.y * CELL };
};

export type Place = {
  id: string;
  name: string;
  area: string;
  icon: IconName;
  /** World pixels. */
  x: number;
  y: number;
};

const P = (id: string, name: string, area: string, icon: IconName, lat: number, lon: number): Place => ({
  id,
  name,
  area,
  icon,
  ...toWorld(lat, lon),
});

export const PLACES: Place[] = [
  P("zoya", "Zoya", "Bannerghatta Road", "home", 12.886, 77.6),
  P("mesa", "Mesa School", "Bannerghatta Road", "school", 12.8895, 77.6045),
  P("sanjana", "Sanjana", "Bannerghatta Road", "pasta", 12.8925, 77.5965),
  P("calisthenics", "Calisthenics park", "Bannerghatta Road", "dumbbell", 12.8805, 77.5955),
  P("jollygunj", "Jollygunj", "JP Nagar", "disco", 12.9135, 77.5875),
  P("ccd", "Café Coffee Day", "JP Nagar", "coffee", 12.907, 77.5895),
  P("nenapu", "Nenapu", "JP Nagar", "croissant", 12.9045, 77.5795),
  P("phurr", "Phurr", "Jayanagar", "cloche", 12.9305, 77.586),
  P("hitw", "Hole in the Wall Café", "Koramangala", "cafe", 12.9335, 77.6305),
  P("nexus", "Nexus Mall · Decathlon", "Koramangala", "bag", 12.9345, 77.611),
  P("streets", "Street shopping", "Koramangala", "bags", 12.9395, 77.6225),
  P("babai", "Babai Tiffins", "HSR Layout", "leaf", 12.9115, 77.6415),
  P("lanes", "HSR lanes", "HSR Layout", "coconut", 12.9145, 77.6475),
  P("paperpie", "Paper and Pie", "HSR Layout", "book", 12.9085, 77.636),
  P("park", "A cute park", "HSR Layout", "tree", 12.905, 77.6455),
  P("mezzikki", "Mezzikki", "HSR Layout", "xmas", 12.9165, 77.6375),
  P("italian", "Light of Italy", "HSR Layout", "pizza", 12.9125, 77.6305),
  P("climbing", "Rock climbing", "near HSR Layout", "climb", 12.9005, 77.628),
  P("cubbon", "Cubbon Park", "Central Bangalore", "bigtree", 12.9765, 77.593),
  P("church", "Church Street", "Central Bangalore", "church", 12.9752, 77.6065),
  // Not to scale: the airport is ~36 km north, so it sits in the map's top-right corner.
  { id: "airport", name: "Kempegowda Airport", area: "Devanahalli · 36 km north", icon: "plane", x: 266 * CELL, y: 24 * CELL },
];

export const placeById = (id: string) => PLACES.find((p) => p.id === id)!;

export type Outfit =
  | "00-arrival"
  | "01-mesa"
  | "02-jollygunj"
  | "03-hole-in-the-wall"
  | "04-cubbon"
  | "05-ccd"
  | "06-phurr"
  | "07-babai"
  | "08-yashindu"
  | "09-rock-climbing"
  | "10-church-street"
  | "11-airport";

export const outfitSrc = (o: Outfit) => `/images/outfits/${o}.png`;

export type Stop = {
  place: string;
  day: number; // 1–10
  date: string;
  outfit: Outfit;
  /** How I got here from the stop before. */
  by: "auto" | "metro";
  notes: string[];
};

export const STOPS: Stop[] = [
  {
    place: "zoya",
    day: 1,
    date: "Thu 4 Dec",
    outfit: "00-arrival",
    by: "auto",
    notes: ["Moved in: home for the next ten days", "The house party that night: everyone drunk, lots of photos"],
  },
  {
    place: "mesa",
    day: 2,
    date: "Fri 5 Dec",
    outfit: "01-mesa",
    by: "auto",
    notes: ["Talking to so many people", "Amazing food and coffee", "Mirror selfies in the washroom", "Lunchtime conversation with Icha"],
  },
  {
    place: "sanjana",
    day: 2,
    date: "Fri 5 Dec",
    outfit: "01-mesa",
    by: "auto",
    notes: ["Delicious pasta made by Prithvi", "The OG family ice cream", "Really nice photos"],
  },
  {
    place: "jollygunj",
    day: 2,
    date: "Fri 5 Dec",
    outfit: "02-jollygunj",
    by: "auto",
    notes: ["My first official party", "The lore from that night"],
  },
  {
    place: "hitw",
    day: 3,
    date: "Sat 6 Dec",
    outfit: "03-hole-in-the-wall",
    by: "auto",
    notes: ["With Shubham, my brother", "Such an aesthetic café", "Really good food, and pictures"],
  },
  {
    place: "nexus",
    day: 3,
    date: "Sat 6 Dec",
    outfit: "03-hole-in-the-wall",
    by: "auto",
    notes: ["Decathlon and random photos", "Got a fridge magnet"],
  },
  {
    place: "cubbon",
    day: 4,
    date: "Sun 7 Dec",
    outfit: "04-cubbon",
    by: "auto",
    notes: ["The whole morning, till about 1 p.m.", "Photos, and the reels"],
  },
  {
    place: "ccd",
    day: 4,
    date: "Sun 7 Dec",
    outfit: "05-ccd",
    by: "metro",
    notes: [
      "Took the metro here",
      "An amazing conversation with the barista",
      "Finished my editing",
      "The mirror flex",
      "Really good Vietnamese iced coffee",
    ],
  },
  {
    place: "streets",
    day: 4,
    date: "Sun 7 Dec",
    outfit: "05-ccd",
    by: "auto",
    notes: ["Street shopping with friends at night", "A photo together"],
  },
  {
    place: "mesa",
    day: 5,
    date: "Mon 8 Dec",
    outfit: "06-phurr",
    by: "auto",
    notes: ["Studying and working all day with Nupur"],
  },
  {
    place: "phurr",
    day: 5,
    date: "Mon 8 Dec",
    outfit: "06-phurr",
    by: "auto",
    notes: ["Dinner with Shubham and Nupur", "Amazing food and photos", "Our second meetup"],
  },
  {
    place: "babai",
    day: 6,
    date: "Tue 9 Dec",
    outfit: "07-babai",
    by: "auto",
    notes: ["Breakfast with Shubham", "Really good South Indian food", "Juice, and custard"],
  },
  {
    place: "lanes",
    day: 6,
    date: "Tue 9 Dec",
    outfit: "07-babai",
    by: "auto",
    notes: ["Walking and talking through the lanes", "Coconut water"],
  },
  {
    place: "paperpie",
    day: 6,
    date: "Tue 9 Dec",
    outfit: "07-babai",
    by: "auto",
    notes: ["A book café", "More editing work", "Really nice photos"],
  },
  {
    place: "park",
    day: 6,
    date: "Tue 9 Dec",
    outfit: "07-babai",
    by: "auto",
    notes: ["A really cute park"],
  },
  {
    place: "calisthenics",
    day: 6,
    date: "Tue 9 Dec",
    outfit: "07-babai",
    by: "auto",
    notes: ["About 1 km from Zoya", "Photos and videos"],
  },
  {
    place: "mesa",
    day: 7,
    date: "Wed 10 Dec",
    outfit: "08-yashindu",
    by: "auto",
    notes: ["Up on stage, singing", "A really good sunset"],
  },
  {
    place: "mezzikki",
    day: 7,
    date: "Wed 10 Dec",
    outfit: "08-yashindu",
    by: "auto",
    notes: ["Dinner with Yashendu", "Really good food", "Christmas decorations everywhere"],
  },
  {
    place: "zoya",
    day: 7,
    date: "Wed 10 Dec",
    outfit: "08-yashindu",
    by: "auto",
    notes: ["Came home to a drunk Nupur", "A really fun night in"],
  },
  {
    place: "climbing",
    day: 8,
    date: "Thu 11 Dec",
    outfit: "09-rock-climbing",
    by: "auto",
    notes: ["Rock climbing with Pranjul, my content-creator friend"],
  },
  {
    place: "italian",
    day: 8,
    date: "Thu 11 Dec",
    outfit: "09-rock-climbing",
    by: "auto",
    notes: ["Pizza at a lovely Italian place"],
  },
  {
    place: "church",
    day: 9,
    date: "Fri 12 Dec",
    outfit: "10-church-street",
    by: "auto",
    notes: ["The whole day, till evening", "Really good food, things to see", "Met Veer, my school friend"],
  },
  {
    place: "nenapu",
    day: 9,
    date: "Fri 12 Dec",
    outfit: "10-church-street",
    by: "auto",
    notes: ["Night out with Prithvi"],
  },
  {
    place: "airport",
    day: 10,
    date: "Sat 13 Dec",
    outfit: "11-airport",
    by: "auto",
    notes: ["Beautifully decorated", "Met an amazing lady at the lounge", "Such nice colours in the plane"],
  },
];

/** Neighbourhood names, drawn on the map. */
export const AREAS: { name: string; lat: number; lon: number }[] = [
  { name: "JP NAGAR", lat: 12.9, lon: 77.588 },
  { name: "JAYANAGAR", lat: 12.9265, lon: 77.5735 },
  { name: "KORAMANGALA", lat: 12.9445, lon: 77.627 },
  { name: "HSR LAYOUT", lat: 12.9035, lon: 77.659 },
  { name: "BTM LAYOUT", lat: 12.9175, lon: 77.611 },
  { name: "BANNERGHATTA RD", lat: 12.8725, lon: 77.611 },
  { name: "LALBAGH", lat: 12.9575, lon: 77.586 },
  { name: "MG ROAD", lat: 12.9705, lon: 77.62 },
  { name: "INDIRANAGAR", lat: 12.9775, lon: 77.645 },
];
