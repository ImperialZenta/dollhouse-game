# Buttonwood Dollhouse

A cozy landscape-tablet dollhouse for children ages 5-10. The public name is Buttonwood Dollhouse. A child designs a doll, explores a cutaway house, and, as the alpha grows, furnishes rooms and welcomes visitors - with no timers, ads, or pressure.

![Concept art of the finished pixel art dollhouse](docs/concept-art.jpg)

*Concept art: the target look once the pixel art assets are built. It's not in the build yet; today's build is a gray box.*

## What this is

The game started from watching a daughter play with a physical toy dollhouse, and with tablet games where she builds paper dolls and tells stories. The feeling to protect is that toy-like openness: a house that opens at the front, stacked levels, rooms to peek into, and a doll you can walk from floor to floor.

This repository is the grey-box alpha: coloured rectangles and simple shapes, played in a tablet browser, so the core loops can be tried before any production art. It is a work in progress. The first playable slice is a two-level cutaway house on a landscape tablet, a doll you design and walk around, and the beginnings of furniture and fame.

## What's in the build today

Play starts on a full-screen **Dress up** overlay. The standing doll is on the left. Three outfit tabs labelled 1, 2 and 3 start as copies of the current look. Choose a skin colour, then pick pieces for hair, top, dress, shoes, and an accessory from a grid, and dye named areas on the open piece. **Randomize** changes clothes and dyes on the open tab only, and leaves skin. The overlay doll updates at once. Tap **Done** to enter the house wearing the selected tab. That tab and the other two outfits are saved on this tablet. A reload opens the saved house and skips Dress up. Dress up in the plus menu opens the overlay on the saved tabs. A damaged save starts fresh. An older save that only stored one look copies that look into all three tabs. An older save that only stored skin, hair and dress colours still opens, with default pieces tinted from those colours.

The house is a two-level cutaway: Living room, Foyer and Kitchen downstairs, Bedroom, Upper Hall and a dimmed, locked Reading Nook upstairs. Room names, colours, sizes, the locked slot, and the stairway come from `src/data/rooms.json`. The house is wider than the screen.

- Drag one finger to scroll. A quick flick glides, then stops.
- Pinch two fingers to zoom from the whole house down to one room.
- The lock button in the bottom-right holds the room nearest the middle of the screen until you tap it again.
- Tap a floor spot and the doll walks there. Tap the other level and she walks to the 3-flight switchback stairs in the central foyer, climbs or descends, then walks to the spot. The front door sits on the back wall of the lower foyer. She can reach the Bedroom while the Reading Nook is still locked.
- Fame is a compact pill at the top left (a star and 0). A round plus button in the bottom-left opens Dress up, Furniture, Grow my house, and Settings. Fame stays put when the house scrolls or zooms. A change writes the total into the save on this tablet. A reload shows that same total. On a dev build, holding the fame display for three seconds adds 10 fame. A production build does not. With `?debug=1` in the address, a developer panel can set or top up fame. A child never sees that panel.
- Grow my house opens one card, Add the Reading Nook. The picture is a grey box in the nook's colour. The cost is `readingNookCost` in `src/data/fame.json` (30). The card also shows the fame you have. With less than the cost it says how many more, such as "30 more fame" at the start, and Buy is grey. Close hides the card. Buy spends the cost and opens the Reading Nook. The card then says you have it.
- Furniture opens a tray of illustrated pieces from `src/data/items.json` (bed, table, chair, sofa, lamp, bookshelf, stove, fridge, rug, plant, wardrobe, and desk). Swipe along the tray to see every piece. Tap a piece and the tray closes; tap a free floor spot and it stands there. A bad spot places nothing. Close, or tapping the same piece again, cancels. Placing, moving, colouring, or putting a piece away writes the save on this tablet. A reload puts each piece back in the same place and colour, and opens a bought Reading Nook. A visitor who was in the house is not put back, and her arrival countdown starts again. A small check mark flashes when a save lands. If the tablet will not store it, a note says progress cannot be saved here, once, and play continues.

The game is landscape only. On Android Chrome, **Done** can fill the screen and ask the browser to lock landscape, and that tap hides **Tap to play**. Turn the tablet upright and a "Please turn your tablet sideways" message covers the house; turn it sideways again and play continues from where it was. iPad Safari cannot lock orientation, so that message is what keeps play sideways. The house is never rearranged into a portrait layout.

## Tech stack

- [Phaser](https://phaser.io) 4.2.1, TypeScript (strict), and Vite 7
- Tablet browser play stays the everyday path. Android Chrome is the primary test device; iPad Safari is also checked
- A Capacitor Android wrap of that same production build, for an offline test APK
- Game content lives in JSON under `src/data/`
- Vitest for unit tests, Playwright for touch smoke tests
- GitHub Actions (`.github/workflows/check.yml`) runs lint, build, unit tests, and smoke tests on Node 24
- No accounts, no analytics, no network calls for gameplay, and no personal data. Progress stays on this tablet, in one save. Nothing is sent off the device.

## How it's built

I'm Andrew Rose, a senior agile delivery leader and enterprise coach, not a traditional coder. I set the design, steer the work, and playtest every story on an Android tablet. AI coding agents in Cursor and Grok write the code.

The working agreement is in [`AGENTS.md`](AGENTS.md). Agents take one backlog story at a time, leave the game playable after every pull request, and never mark a story Done - only I do that, after a tablet playtest. Design intent lives in [`docs/01-game-concept.md`](docs/01-game-concept.md), the alpha slice in [`docs/02-alpha-scope.md`](docs/02-alpha-scope.md), and the stack choices in [`docs/03-tech-brief.md`](docs/03-tech-brief.md). The story backlog is in [`docs/backlog/INDEX.md`](docs/backlog/INDEX.md).

## Getting started

Start from a fresh clone of this repository on a computer that has **Node 24** installed and nothing else. `node -v` should report v24 or newer (the project asks for Node 24 or newer in `package.json`). npm comes with that Node. Node 24, including npm, is the only install this path needs.

Run every command below from the folder that contains this README. Leave each server running while you open it on a tablet. Stop a server with Ctrl+C in that terminal when you are finished with it.

```bash
npm install
npm run dev -- --host
```

`npm install` reads `package-lock.json` and installs the dependencies. The dev server stays on port **5173**. It prints a Local address and one or more Network addresses, for example:

```text
Local:   http://localhost:5173/
Network: http://192.168.1.20:5173/
```

On the tablet, open a **Network** address Vite printed. The Local address reaches the game only on the computer that is running the server. When Vite prints more than one Network address, use the address of the Wi-Fi network the tablet joined.

Vite stays on port 5173. If that port is already in use, the dev server exits. Stop the program that is using 5173, then run `npm run dev -- --host` again.

Dragging one finger slides the house. Pinch two fingers to zoom. The web page itself should not scroll, bounce, or zoom.

### Android over Wi-Fi

1. Join the tablet to the same Wi-Fi as the computer.
2. In Chrome, open the Network address the dev server printed (port 5173).
3. Hold the tablet sideways.
4. Design your doll and tap **Done**. That tap can fill the screen and ask Chrome to lock landscape.

If the tablet cannot open the page, allow Node through the computer's firewall for a private network, then try that same Network address again.

### iPad Safari and the Home Screen

1. Join the iPad to the same Wi-Fi as the computer.
2. In Safari, open the same Network address (port 5173).
3. Hold the iPad sideways. iPad Safari cannot lock orientation. If the iPad is upright, the game covers the house and asks you to turn it sideways.
4. To try the Home Screen: in Safari, tap Share, tap Add to Home Screen, then tap Add. Open the Dollhouse icon on the Home Screen. The Safari toolbar is hidden. Orientation still does not lock, so keep the iPad sideways.

### Build and preview

For a production-style check, the preview uses port 4173, so the dev server can stay up on port 5173:

```bash
npm run build
npm run preview -- --host
```

`npm run build` typechecks, then writes the static site to `dist/`. `npm run preview -- --host` serves that `dist/` folder on port **4173** and prints its own Local and Network addresses. On the tablet, open the preview **Network** address the same way: Android Chrome, then iPad Safari, then Add to Home Screen. If port 4173 is already in use, stop the program using it and run the preview command again.

`npm run lint` is the same TypeScript check the build runs first.

If the tablet shows an older house, pull the latest code, run `npm install` again, and restart the dev server.

### Android app (test APK)

The installed app is the same dollhouse, bundled so it can open with no browser address bar and no network. iOS is later work.

On a computer with Node 24, JDK 21, and the Android SDK (platform 37.0 and build-tools 37):

```bash
npm install
npm run android:apk
```

That writes a debug APK to `android/app/build/outputs/apk/debug/app-debug.apk`. GitHub Actions on this branch also builds that APK and keeps it as the `dollhouse-debug-apk` artifact.

To install it on the Android tablet:

1. Copy `app-debug.apk` onto the tablet, or download the `dollhouse-debug-apk` artifact from the pull request checks and copy that file.
2. Open the APK. If Android asks, allow installs from that source.
3. Open **Dollhouse** from the tablet's apps. There is no browser address bar.
4. Hold the tablet sideways. The house plays fullscreen. Hold it upright and the same "Please turn your tablet sideways" message covers the house.
5. Place furniture, earn fame, close the app, and open it again. The same house comes back. That save stays on this tablet, separate from a Chrome save of the browser game.

The browser path above still works. Use it when you want a quick refresh from the computer.

### Start fresh

The house is saved in the browser on that tablet. To start fresh, tap the plus button, then Settings, then press and hold **Start a new house** for three seconds. Dress up appears, the house is empty, and fame is 0. Lift your finger before three seconds and the saved house stays.

### Tests

These checks are for someone changing the game. A playtester opening the game on a tablet can skip them.

```bash
npm test
npm run smoke
```

`npm test` runs the Vitest unit tests. `npm run smoke` installs Playwright's Chromium browser if it is missing, builds the production site, and runs the touch tests (camera, sideways play, the doll maker, clothing layers, dyeing a piece, the standing doll, walking, stairs, the furniture tray, placing furniture, fame, the dev fame editor, the fame shop, buying the Reading Nook, and a privacy check that play only loads this game's files and that the browser keeps only the save record).

## What's next

The current milestone is a complete grey-box prototype (see the backlog). A reload picks up the saved house on this tablet. To clear that save, follow Start fresh above.

Work planned for after that prototype - high-fidelity art, a deeper wardrobe, and later systems from the concept doc - waits until the grey-box loops feel right.

## Follow along

I'm posting about the build at [@ATAMOPodcast](https://x.com/ATAMOPodcast).

## Out of scope checklist

Confirm none of these, from [docs/02-alpha-scope.md](docs/02-alpha-scope.md), have landed in the build:

- [ ] Real illustration, animation polish, music, and sound design
- [ ] A deep crafting and repair loop (dirty or broken furniture, brush, glue, scissors, raw materials, buying a whole secondhand house)
- [ ] Outfit synergy, a growing wardrobe shop, and paper-doll dressing beyond the simple starting clothes
- [ ] A doll party of several player characters, the doll shelf, skills, and learning by shadowing
- [ ] Adventures / a mission table, crystals, and rehoming
- [ ] Narrative notes and found dolls who teach systems
- [ ] Optional errands (such as making breakfast)
- [ ] A market for selling crafted items, and a second currency
- [ ] Monetization (the fame cap, the full-game unlock, packs, a parent gate, a shop UI)
- [ ] Accounts, sign-in, online features, analytics, and anything that talks to a server
- [ ] Steam, app-store packaging, and native iOS or Android wrappers

