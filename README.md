# dollhouse-game

A cozy landscape tablet dollhouse for children ages 5–10, where a child designs a house, dresses a doll, and welcomes visitors without timers, ads, or pressure.

This is the grey-box alpha. The screen shows a two-level cutaway house: Living room and Kitchen downstairs, Bedroom upstairs, and a dimmed locked Reading Nook beside the Bedroom. The house is wider than the screen. Drag one finger across the house and the view slides with your finger. A quick flick glides for a moment, then stops. The view stops a little past either side of the house. Pinch two fingers apart to zoom in until one room fills most of the screen, or pinch them together until the whole house fits. The view does not zoom further than either of those. A lock button in the bottom-right corner holds the room nearest the middle of the screen: the view glides until that room fills the screen, and dragging or pinching stays still until the lock is tapped again. A slim menu on the left holds a fame display, a star and 0, and a Furniture button. The fame display stays put when the house scrolls or zooms. On a dev build, holding it for three seconds adds 10 fame. A production build does not. Fame starts over on every reload until saving arrives. The Furniture button opens a tray of grey-box pieces from `src/data/items.json`. Swipe along the tray to see every piece. Tap Furniture again, or Close, to put the tray away. The house stays where it was. Room names, colours, sizes and which slot is locked come from `src/data/rooms.json`. That file also lists the one stairway, a connector in the Living room. Tap a floor spot and she walks there. Tap the other level and she walks to those stairs, climbs or descends, then walks to the spot.

## Run it

Use **Node 24** (`node -v` should report 24 or newer).

```bash
npm install
npm run dev -- --host
```

The dev server prints a **Network** address, such as `http://192.168.1.20:5173`, as well as localhost. On the Android tablet, join the same Wi-Fi, open that network address in Chrome, and hold the tablet sideways. Tap the big **Tap to play** button. On Android Chrome that fills the screen, the address bar goes away, and the game asks the browser to lock landscape. Dragging one finger slides the house. Pinch two fingers to zoom in and out. Tap the lock in the bottom-right corner to hold one room still. The web page itself should not scroll, bounce, or zoom.

Turn the tablet upright and the message "Please turn your tablet sideways" covers the house, with a picture of a tablet turning. The house waits behind that message. Turn it sideways again and play continues from where it was. iPad Safari cannot lock orientation, so the same message is what keeps the house sideways. The house is never rearranged into a portrait layout.

For a production-style check:

```bash
npm run build
npm run preview -- --host
```

`npm run lint` is a strict TypeScript check. `npm run build` runs that check, then writes the static site to `dist/`.

### Troubleshooting

If the tablet shows an older house, pull the latest code and install again, then start the dev server:

```bash
git pull
npm install
npm run dev -- --host
```

If the dev server says port 5173 is already in use, a previous Vite process is still holding it. The config sets `strictPort`, so Vite will not switch ports on its own. Find that process and stop it:

```bash
lsof -nP -iTCP:5173 -sTCP:LISTEN
kill <pid>
```

Or leave it and start on a different port, then open the Network address that command prints:

```bash
npm run dev -- --host --port 5174
```

## Testing

`npm test` runs the Vitest unit tests for scroll, zoom, room lock, sideways play, the house layout and the furniture tray.

`npm run smoke` installs Playwright's Chromium browser if it is missing, builds the production site, serves it with `vite preview`, and runs the touch tests. One taps Tap to play, then performs a drag, a flick, a pinch, a lock tap, and a drag while that room is locked. Another checks that an upright window shows the turn message, pauses the house, and hides it again when the window is sideways. Another checks that fame and Furniture sit in the side menu, that the fame display shows 0 and stays put while the house moves, and that holding it does not add fame in the production build. Screenshots from the camera test are written to `artifacts/`, which git ignores.

```bash
npm test
npm run smoke
```

## Design docs

- [Game concept](docs/01-game-concept.md)
- [Alpha scope](docs/02-alpha-scope.md)
- [Tech brief](docs/03-tech-brief.md)
- [Alpha backlog](docs/backlog/INDEX.md) and [agent guide](AGENTS.md)
