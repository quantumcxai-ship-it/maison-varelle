# Maison Varelle, version 2

Version 1 lives in the folder above and is unchanged. Version 2 is a separate app that keeps the same brand, copy and photographs, and rebuilds the sections directly from the MotionSites references.

## Run (from this folder)

- `npm run dev` on http://localhost:5273
- `npm run build`, then `npm run preview` on http://localhost:4273
- `npm run test:e2e` builds both variants and runs the tests. `npm run build:subpath` makes the GitHub Pages build.

On the original computer, packages are shared with version 1 through the parent folder's `node_modules`. In a fresh copy, run `npm install` first.

## What came from where

| Section | Reference | Kept from it | Changed for this brand | File |
|---|---|---|---|---|
| Header | Halden | One glass panel that morphs in place, width and height; blur crossfade; glass phone menu | Espresso glass; hides on scroll down | `Header.tsx` |
| Hero | Qasr | Lantern with its measured falloff, three opposing layers, glowing cursor | Layers cut from the existing hero photograph | `Hero.tsx` |
| Story | Savarra | Line-drawn wordmark, shrinking hero, engraved landscape with birds, quote lit by letter | Smooth tapering lines rather than stepped cells | `Hero.tsx`, `lib/slat.ts` |
| Rooms | Aeris | Continuous zoom from one photograph into the next; next and size cards; ruler | The next room hangs on the wall as a framed picture and scrolling walks into it; scroll only, no drift; seven rooms with real wall space | `Dive.tsx`, `lib/frame.ts` |
| Tour | Dar Ambar | Pin, passage, room card, hotspots, question, summary | Starts over the hotel from the air, on pictures and short flights rendered in Blender from an original model (drag to turn, click to pin), then moves through photographs in place of its films; a way back to the map at every step; ends at the enquiry form | `Tour.tsx`, `AerialMap.tsx`, `lib/aerial.ts` (player), `public/map` (renders) |
| Dining, wellness, celebrations | Savarra | Growing title, tilted cards flying in, line bands between colours | Photographs arrive as engravings | `Dining.tsx`, `Slat.tsx` |
| Gallery | Weft | Four-sided corridor, opening rush, endless drift, story sliding over | Plain WebGL, no 3D library | `Weft.tsx` |
| Footer | Orris | Centred capitals, one underlined field, links beside a photograph | Leads to the preview-only form | `Footer.tsx` |

No reference images, films or code were used. MotionSites returned the written prompts, not the ready-made HTML.

## Motion

One character throughout: slow landings, no bounce, light rather than force. The rules are in `styles/motion.css`, the script in `lib/reveal.ts`, the parts in `components/Motion.tsx`.

- **Headings** use `<Say>`, which lets each word rise from behind an edge. Pass an array for fixed lines. Give it a `key` if its text can change.
- **Paragraphs, lists, facts, links and buttons** need nothing. They are found by selector (the `kinds` list in `lib/reveal.ts`), and new content is picked up when it appears. A test fails if any text on the checked pages is missed or left hidden.
- **Colour.** Text arrives in `--lamp`, the colour of lantern light, and cools to its own. For quieter motion, shorten the travel in the `word`, `lit` and `arrive` keyframes.
- **Page changes** play a curtain of slats. **Photographs** slide a little behind their frames with the scroll, in browsers with scroll timelines; elsewhere they stay still.
- Text is hidden only once the script is ready to show it, is shown at once if the keyboard reaches it, and stands still with reduced motion.

## Behaviour worth knowing

- The page always scrolls natively. Nothing captures the wheel.
- The five-bar button in the header pauses everything that moves by itself. With reduced motion the button is not needed and those scenes are still.
- WebGL scenes draw only near the screen. Without WebGL, text, links and photographs outside those scenes remain.
- The build writes the first screen of the homepage as plain HTML (`scripts/postbuild.mjs`). If the hero markup or tagline changes in `Hero.tsx`, change it there too. It also preloads the two main fonts.

If the tests report "No tests found", OneDrive has turned `tests/site.spec.ts` into a cloud placeholder. Open and save the file, or keep the project outside OneDrive.
