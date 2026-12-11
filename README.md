# Dollhouse

A cozy landscape-tablet dollhouse for children ages 5-10. A child designs a doll, explores a cutaway house, and, as the alpha grows, furnishes rooms and welcomes visitors - with no timers, ads, or pressure.

![Concept art of the finished pixel art dollhouse](docs/concept-art.jpg)

*Concept art: the target look once the pixel art assets are built. It's not in the build yet; today's build is a gray box.*

## What this is

The game started from watching a daughter play with a physical toy dollhouse, and with tablet games where she builds paper dolls and tells stories. The feeling to protect is that toy-like openness: a house that opens at the front, stacked levels, rooms to peek into, and a doll you can walk from floor to floor.

This repository is the grey-box alpha: coloured rectangles and simple shapes, played in a tablet browser, so the core loops can be tried before any production art. It is a work in progress. The first playable slice is a two-level cutaway house on a landscape tablet, a doll you design and walk around, and the beginnings of furniture and fame.

## What's in the build today

Play starts on a **Make your doll** screen. Choose a skin colour, then pick pieces for hair, top, dress, shoes, and an accessory from a grid, and dye named areas on the open piece. Tap **Done** to enter the house. That choice is saved on this tablet. A reload opens the saved house and skips Make your doll. A damaged save starts fresh.

The house is a two-level cutaway: Living room and Kitchen downstairs, Bedroom upstairs, and a dimmed, locked Reading Nook beside the Bedroom. Room names, colours, sizes, the locked slot, and the stairway come from `src/data/rooms.json`. The house is wider than the screen.

- Drag one finger to scroll. A quick flick glides, then stops.
- Pinch two fingers to zoom from the whole house down to one room.
- The lock button in the bottom-right holds the room nearest the middle of the screen until you tap it again.
- Tap a floor spot and the doll walks there. Tap the other level and she walks to the stairs in the Living room, climbs or descends, then walks to the spot.
- A slim menu on the left shows fame (a star and 0), a Furniture button, and Grow my house. Fame stays put when the house scrolls or zooms. A change writes the total into the save on this tablet. A reload shows that same total. On a dev build, holding the fame display for three seconds adds 10 fame. A production build does not. With `?debug=1` in the address, a developer panel can set or top up fame. A child never sees that panel.
- Grow my house opens one card, Add the Reading Nook. The picture is a grey box in the nook's colour. The cost is `readingNookCost` in `src/data/fame.json` (30). The card also shows the fame you have. With less than the cost it says how many more, such as "30 more fame" at the start, and Buy is grey. Close hides the card. Buy spends the cost and opens the Reading Nook. The card then says you have it.
- Furniture opens a tray of grey-box pieces from `src/data/items.json` (bed, table, chair, sofa, lamp, bookshelf, stove, fridge, rug, plant, wardrobe, and desk). Swipe along the tray to see every piece. Tap a piece and the tray closes; tap a free floor spot and it stands there. A bad spot places nothing. Close, or tapping the same piece again, cancels. Placing, moving, colouring, or putting a piece away writes the save on this tablet. A reload puts each piece back in the same place and colour, and opens a bought Reading Nook. A visitor who was in the house is not put back, and her arrival countdown starts again. A small check mark flashes when a save lands. If the tablet will not store it, a note says progress cannot be saved here, once, and play continues.

The game is landscape only. On Android Chrome, **Done** can fill the screen and ask the browser to lock landscape, and that tap hides **Tap to play**. Turn the tablet upright and a "Please turn your tablet sideways" message covers the house; turn it sideways again and play continues from where it was. iPad Safari cannot lock orientation, so that message is what keeps play sideways. The house is never rearranged into a portrait layout.

## Tech stack

- [Phaser](https://phaser.io) 4.2.1, TypeScript (strict), and Vite 7
- Web build only, for a tablet browser. Android Chrome is the primary test device; iPad Safari is also checked
- Game content lives in JSON under `src/data/`
- Vitest for unit tests, Playwright for touch smoke tests
- GitHub Actions (`.github/workflows/check.yml`) runs lint, build, unit tests, and smoke tests on Node 24
- No accounts, no analytics, no network calls for gameplay, and no personal data. Progress stays on this tablet, in one browser save. Nothing is sent off the device.

## How it's built

I'm Andrew Rose, a senior agile delivery leader and enterprise coach, not a traditional coder. I set the design, steer the work, and playtest every story on an Android tablet. AI coding agents in Cursor and Grok write the code.

The working agreement is in [`AGENTS.md`](AGENTS.md). Agents take one backlog story at a time, leave the game playable after every pull request, and never mark a story Done - only I do that, after a tablet playtest. Design intent lives in [`docs/01-game-concept.md`](docs/01-game-concept.md), the alpha slice in [`docs/02-alpha-scope.md`](docs/02-alpha-scope.md), and the stack choices in [`docs/03-tech-brief.md`](docs/03-tech-brief.md). The story backlog is in [`docs/backlog/INDEX.md`](docs/backlog/INDEX.md).

## Getting started

Use **Node 24** (`node -v` should report 24 or newer).

```bash
npm install
npm run dev -- --host
```

The dev server prints a **Network** address, such as `http://192.168.1.20:5173`, as well as localhost. On the Android tablet, join the same Wi-Fi, open that network address in Chrome, and hold the tablet sideways. Design your doll and tap **Done**. Dragging one finger slides the house. Pinch two fingers to zoom. The web page itself should not scroll, bounce, or zoom.

For a production-style check:

```bash
npm run build
npm run preview -- --host
```

`npm run lint` is a strict TypeScript check. `npm run build` runs that check, then writes the static site to `dist/`.

If the tablet shows an older house, pull the latest code, run `npm install` again, and restart the dev server. If port 5173 is already in use, the Vite config sets `strictPort`, so Vite will not switch ports on its own. Stop the process holding that port, or start on another one:

```bash
npm run dev -- --host --port 5174
```

### Tests

```bash
npm test
npm run smoke
```

`npm test` runs the Vitest unit tests. `npm run smoke` installs Playwright's Chromium browser if it is missing, builds the production site, and runs the touch tests (camera, sideways play, the doll maker, clothing layers, dyeing a piece, the standing doll, walking, stairs, the furniture tray, placing furniture, fame, the dev fame editor, the fame shop, buying the Reading Nook, and a privacy check that play only loads this game's files and that the browser keeps only the save record).

## What's next

The current milestone is a complete grey-box prototype (see the backlog). A reload picks up the saved house on this tablet. The gear at the bottom of the left menu opens a panel; holding Start a new house for three seconds clears that save and opens Make your doll. Letting go early leaves the house as it was.

Work planned for after that prototype - high-fidelity art, a deeper wardrobe, and later systems from the concept doc - waits until the grey-box loops feel right.

## Follow along

I'm posting about the build at [@ATAMOPodcast](https://x.com/ATAMOPodcast).
