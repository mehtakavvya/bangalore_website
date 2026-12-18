# Bangalore, through my eyes

A little interactive diary of my ten days in Bangalore (4–13 December). Instead of a photo dump, the trip becomes a tiny world you can walk through: you board a flight, serve yourself a South Indian meal, and land on a hand-drawn island with every place I went, each with its own photo postcard.

## The journey

1. **Home** (`/`)
   - A pixel-art seaside scene with a lighthouse, drifting clouds and a quiet sea.
   - My caricature stands in the middle with a suitcase, waving.
   - Moving the mouse leaves a trail of photo stamps from the trip.
   - The "Come along" flight ticket gets punched and torn, and a plane takes off.
2. **Namma Bengaluru!** (`/bangalore`)
   - Dishes float around a banana leaf; drag each one onto the leaf to serve the meal.
   - A full leaf opens the map. "skip to the map" goes straight there.
3. **The map** (`/map`)
   - An island version of Bangalore with 21 numbered places, from Zoya (home) to Kempegowda Airport.
   - Roads, autos, people and a key down the side.
   - Tap a number to open its postcards: a photo, a handwritten note, the date, and the outfit I wore that day.
   - Pull the light bulb to switch to night, and the island turns Christmassy:
     - String lights on the buildings.
     - Baubles on the trees.
     - A big town tree with presents.
     - Santa on a roof and a sleigh across the sky.
     - A soft music-box tune.

Every sound is made live in the browser with the Web Audio API; there are no audio files. A sound on/off button sits in the corner of every page, and the choice is remembered.

## Running it

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

```bash
npm run build   # production build
npm start       # serve the build
npm run lint
```

## Built with

- [Next.js](https://nextjs.org) 16 (App Router), React 19 and TypeScript.
- [Tailwind CSS](https://tailwindcss.com) 4.
- [GSAP](https://gsap.com) for some of the motion.
- The Web Audio API for every sound effect and the music.
- Designs sketched in Figma first.

## Where things live

| Path | What's in it |
| --- | --- |
| `app/page.tsx`, `app/_components/HomeHero.tsx` | The home scene |
| `app/_components/PostcardTrail.tsx` | The trail of photo stamps behind the cursor |
| `app/_components/TicketButton.tsx` | The "Come along" ticket and plane |
| `app/_components/sfx.ts` | The sound kit: every effect and the Christmas tune |
| `app/_components/homeSound.ts` | The sea ambience on the home screen |
| `app/_components/SoundToggle.tsx` | The sound on/off button, shown on every page |
| `app/bangalore/` | The banana-leaf meal screen |
| `app/map/IslandMap.tsx` | The island map and the postcard viewer |
| `app/map/islandLayout.ts` | Where each place, road and tree sits on the island |
| `app/map/trip.ts` | The trip itself: places, days, outfits and notes |
| `app/map/postcards.ts` | The photo postcards and their handwritten lines |
| `app/map/christmas.tsx`, `app/map/bulb.tsx` | Night mode: the pull bulb and the Christmas decorations |
| `public/images/` | All the artwork, photos and outfits |
| `design/` | One-off scripts that prepared the artwork (see below) |

## Editing the trip

- **A postcard's words:** edit `lines` (a headline, then the lines under it) or the optional `ps` in `app/map/postcards.ts`.
- **A new photo postcard:** put the photo in `public/images/postcards/<place>/` as a `.webp`, then add an entry under that place in `postcards.ts` with its width and height. A place's photo postcards replace its plain notes from `trip.ts`.
- **Place names, days and outfits:** `app/map/trip.ts`.

## Design scripts

These run with Node and the `sharp` image library; the video ones also need [ffmpeg](https://ffmpeg.org). You only need them to remake artwork.

- `design/make-wave-video.js` removes the background from the waving video, frame by frame, and steadies it.
- `design/make-wave-loop.js` turns those frames into a loop that waves, rests about 3 seconds, and waves again. Encode the result to `public/images/me-wave.webp` with ffmpeg.
- `design/make-clouds.js` splits the home scene into sky, clouds and foreground so the clouds can drift.
- `design/make-xmas.js` finds the roof lines and tree shapes on the map art and writes `app/map/xmasShapes.ts` for the Christmas lights.

---

Made with love for Namma Bengaluru. 🛺
