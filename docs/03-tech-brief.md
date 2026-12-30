# Buttonwood Dollhouse - Tech Brief for the Alpha

Drafted 26 November 2026, and updated the same day once the age range, landscape layout, and tablet targets were confirmed. This brief is for Cursor cloud agents and Grok Bot, and for Andrew steering them. Andrew is not expected to be an expert programmer. The first goal is a grey-box alpha that opens on a tablet and can be playtested with his daughter.

Facts below were checked against official or primary sources in November 2026. Licences and store rules change; confirm them before a commercial release.

## Recommendation

**Start the alpha as a web game in Phaser 4 and TypeScript, bundled with Vite, and play it in the tablet's browser.**

That is the shortest path to a playable loop. Andrew can open a local dev server or a simple static preview on a tablet with no App Store, Google Play, Xcode, or Android SDK setup. Test on both of his tablets (iPad and Android), with **Android (Chrome) as the primary test device**. Phaser 4 (current stable as of this writing is 4.2.1, released 9 July 2026) is an open-source HTML5 game framework with scenes, a scale manager, and pointer input that covers mouse and multi-touch. TypeScript is a comfortable language for agents, and game data can live in plain JSON.

The trade-off is later distribution. A browser game is not, by itself, an iOS app, an Android app, or a Steam game. When the loops feel right, there are two honest paths forward: wrap the web build in a tool such as Capacitor for store apps, or rebuild or port the game in Godot, which can export natively to iOS, Android, desktop, and (with extra Steamworks work) Steam. That decision can wait until after the alpha. Do not let store tooling slow down the first playable house.

## How the options compare

### Web build — Phaser 4 and TypeScript (recommended for the alpha)

Phaser is built for 2D games that run in the browser. It gives you a game loop, scenes, tweens, input, audio hooks, and scaling (for example, scale-to-fit and centre on a tablet screen). Official downloads and npm packages are at [phaser.io/download/stable](https://www.phaser.io/download/stable). Vite is a common, simple bundler for this setup.

**Why it fits now**

- Opens in Safari or Chrome on a tablet. "Add to Home Screen" can make it feel a little more like an app, if useful later.
- Agents can work in a ordinary TypeScript repo with a short README.
- Fast iteration: change something, refresh the tablet.
- Saves can use the browser's local storage. No server required.

**Limits**

- App Store, Play, and Steam still need a wrapper or a later port.
- Heavy 3D is not what Phaser is for (this game does not need that).
- Pinch-zoom and camera dragging must be implemented carefully so the browser's own page-zoom does not fight the game. Plan for that on day one (`touch-action`, a sensible viewport, and Phaser's scale mode).

PixiJS v8 ([pixijs.com](https://pixijs.com)) is a strong open-source 2D renderer (WebGL / WebGPU, sprites, pointer events, TypeScript types), but it is not a full game framework. You would have to add scenes, camera controls, and more of the game structure by hand. For this alpha, Phaser's extra structure is worth it. Do not start in PixiJS unless there is a clear reason to leave Phaser.

### Godot (best later path for phones, tablets, and Steam)

Godot 4 is a free, MIT-licensed game engine ([licence](https://godotengine.org/license/)): no engine royalties, and your game remains yours. It has a dedicated 2D workflow, a visual editor, and official export for Android, iOS, desktop, and the web. Official export notes:

- Android export is documented at [docs.godotengine.org](https://docs.godotengine.org/en/latest/tutorials/export/exporting_for_android.html) (SDK setup, and an AAB for Google Play).
- iOS export requires a Mac with Xcode, plus Apple bundle ID and team setup: [exporting for iOS](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_ios.html).
- Web export exists, but official docs still say Godot 4 projects written in C# cannot be exported to the web. GDScript is the usual language for a web export.
- Steam is possible as a desktop export; talking to Steamworks usually means a community integration such as GodotSteam, not something built into the engine.

**Why it is attractive**

- One project can eventually ship on iOS, Android, and Steam without wrapping a browser.
- The editor makes rooms and objects easier to lay out by hand later.
- Licence is simple and free.

**Why not for the very first alpha**

- Getting a touchable build onto a physical tablet still means export templates and, for iOS, Apple tooling.
- Agents are often faster in TypeScript web repos than in GDScript, though they can work in Godot.
- A Godot web export is a valid preview path, but it is heavier than a Phaser page and has language constraints.

If the alpha were starting today with "store build on day one" as the main goal, Godot would be the leading choice. That is not this alpha's main goal.

### Unity

Unity is a widely used commercial engine with a large ecosystem and official export to iOS, Android, desktop, and more. Unity Personal is free for individuals and small teams under Unity's current revenue and funding threshold. Unity's own Personal product page states that threshold as **US$200,000 in the most recent 12 months**; above it, a paid plan is required. Always re-check [unity.com/products/unity-personal](https://unity.com/products/unity-personal) and the editor terms before relying on that.

**Why someone might choose it**

- Huge number of tutorials, plugins, and hired specialists.
- Mature mobile and console export paths.

**Why it is a weaker fit here**

- Heavier editor and project for a grey-box 2D dollhouse.
- Licence and seat rules to track if the game ever earns serious money.
- Web builds tend to be larger and slower to iterate than a Phaser page.
- More moving parts than this team needs for an agent-built alpha.

Unity is not recommended for this alpha.

## Suggested repo layout

Keep the game data out of the code wherever you can. A starting shape:

```
dollhouse-game/
  README.md
  package.json
  index.html
  vite.config.ts
  tsconfig.json
  src/
    main.ts
    game/
      scenes/
      systems/          # camera, placement, walking, visits, fame
      ui/
    data/               # see below
    types/
  public/
    assets/             # placeholder shapes and colours
```

Put items, visitor types, needs, rooms, and the one upgrade in JSON under `src/data/`, for example:

- `items.json` — id, display name, size, default colour, tags (kitchen, cozy, books, and so on)
- `visitors.json` — id, display name, the tags or items they like, fame granted on a good visit
- `rooms.json` — id, level, size, starting items
- `upgrades.json` — the one purchasable room or upgrade and its fame cost

Agents should add new furniture or a new visitor by editing JSON first, not by hard-coding a special case. That keeps later content from turning into a rewrite.

## Touch, camera, devices, and saving

- Design for **touch first**, with large hit targets suited to ages **5–10**. Meet at least the usual 44–48 CSS pixel minimum used on touch platforms, and prefer larger targets for furniture, buttons, and the room-lock control. Mouse support on a computer is fine for Andrew and for agents, but the playtest devices are tablets.
- The game is **landscape only**. Letterbox cleanly if the aspect ratio differs. On Android Chrome, request fullscreen from a user tap, then call `screen.orientation.lock("landscape")` (a lock typically requires the page to be in fullscreen). Even on Android, a lock may not hold on every large tablet, so still detect an upright device and show a clear "please hold the tablet sideways" prompt. Do not ship a portrait layout.
- **Target both iPad and Android**, with **Android (Chrome) as the primary test device** for the web alpha. Fullscreen and orientation lock are more reliable there, and sideloading a later wrapped or native build is simpler (no Apple developer account or Xcode required for a first Android package).
- **iPad Safari notes** (checked November 2026): the Fullscreen API for ordinary page elements, not only video, is available on iPadOS 16.4 and later, though with quirks such as an overlay control and swipe-down to exit. (The "video only" fullscreen limit applies to iPhone Safari, not iPad.) `screen.orientation.lock()` is not supported in Safari, including Home Screen web apps, and the web app manifest `orientation` field is ignored, so the iPad will still rotate with the device. "Add to Home Screen" is the practical workaround for a more app-like, chrome-free play, but it does not lock orientation. Always include the sideways prompt, and test on the iPad as well as on Android.
- Implement **pan, pinch-zoom, and room lock** as first-class controls. Disable the browser's default pinch-zoom and scroll on the game canvas so they do not fight the camera.
- **Save to local storage** (or the equivalent on-device store): house layout, item colours, doll position, fame, and whether the upgrade has been bought. No account and no cloud save in the alpha.
- A visible "start fresh" control helps during playtests.

## Privacy (kids' games)

The alpha must collect **no personal data**. That means:

- No sign-in, no email, no player name that leaves the device, no analytics SDK, no advertising ID, no crash reporter that uploads traces by default, and no third-party script that profiles the child.
- Progress stays on the device.
- Do not add a chat, friend list, or any real-world social feature.

This is both the right default for a kids' game and a practical way to stay on the right side of rules such as COPPA in the United States and Canadian privacy law when a store release eventually happens. A full privacy policy and store checklist belong to a later release, not this alpha — but the alpha should not paint the project into a corner by collecting data now.

When monetization is added in a later version, every real-money purchase needs a **parent gate**, and the shop must not be pushed during play.

## Instructions for agents

Follow these unless Andrew explicitly changes them:

1. **Build only what is in `02-alpha-scope.md`.** If a feature is listed as out of scope, do not sneak it in.
2. **Keep the game playable after every change.** Prefer a series of small pull requests (or equivalently small commits) that each leave a runnable build. Do not sit on a long, unrunnable branch.
3. **Update the README as you go.** It must say how to install, how to run a local dev server, how to build a static preview, and how to open that preview on a tablet (same Wi-Fi, or a trusted tunnel / static host). Include the expected Node version.
4. **Data over code.** New items, visitors, and rooms go in JSON. Code reads that data.
5. **Grey-box is enough.** Coloured rectangles and simple shapes. Do not spend time on production art or audio.
6. **Touch and tablet first, landscape only.** Test at a landscape tablet-sized viewport, with hit targets comfortable for ages 5–10. Do not assume a keyboard. The primary test browser is Chrome on Android; also verify in iPad Safari, and as an iPad Home Screen web app.
7. **No personal data, no network calls for gameplay, no accounts.**
8. **TypeScript strictly enough to be safe.** Do not leave `any` all over the game state.
9. **If you must choose between a clever abstraction and something Andrew can try tonight, choose the thing he can try tonight.**
10. When a task is unclear, read `01-game-concept.md` for intent, then ask or write a short note rather than inventing a new loop.

## How to run on a tablet (README should spell this out)

A typical flow the README should document, once the project exists:

1. Install dependencies and start the Vite dev server so it is reachable on the local network, not only `localhost`.
2. On the tablet, open the computer's local IP and port in the browser (both devices on the same Wi-Fi). Start with **Android Chrome** as the primary test device, then repeat on the **iPad** (Safari, and once as a Home Screen web app).
3. Alternatively, deploy the static `build` output to a simple preview host and open that URL on the tablet.
4. On Android Chrome, a first tap can enter fullscreen and lock landscape. On iPad, use Add to Home Screen for a more app-like, chrome-free play; remind the child to hold the tablet sideways, because iPad Safari cannot lock orientation.

(Use whatever output folder Vite is configured to emit. Do not tell Andrew to keep source files in a throwaway build folder.)

## After the alpha

If the playtest says the loops work, the next engineering conversation is not "rewrite everything." It is: tighten what the playtest revealed, then choose the next slice from the concept (likely the bed assembly if it was skipped, or a little more visitor variety). The Phaser-versus-Godot question can be reopened when you are genuinely preparing an App Store, Play, or Steam build.
