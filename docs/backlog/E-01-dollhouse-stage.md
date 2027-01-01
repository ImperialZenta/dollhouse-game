# E-01 — The Dollhouse Stage

Render the dollhouse so the stage is set and players can explore it.

Back to [INDEX](INDEX.md) · [CONVENTIONS](CONVENTIONS.md)

## F-01.01 — House frame and setting

The project, and the overall cutaway frame and stacked levels the whole game sits inside.

### DH-001 — Open the game on the tablet

| | |
|---|---|
| **As a** | grown-up playtester |
| **I want** | to open the game in Chrome on my Android tablet over home Wi-Fi |
| **So that** | I can try every new build in my hands |

**Parent:** F-01.01 · **Priority:** Must · **State:** Done · **Estimate:** 2 · **Depends on:** none

**Estimate reason:** Low ambiguity, one system (tooling), familiar pattern, no feel, build and lint checks run automatically.

```gherkin
Feature: DH-001 Open the game on the tablet

  Scenario: Run on a computer
    Given a fresh checkout and the Node version named in the README
    When I run the install and dev commands from the README
    Then a dev server starts and prints a network address, not only localhost
    And a full-screen grey-box stage with a placeholder title fills the browser window

  Scenario: Open on the tablet
    Given the tablet and the computer are on the same Wi-Fi
    When I open that network address in Android Chrome
    Then the stage fills the screen in landscape
    And dragging or pinching on the stage does not scroll or zoom the web page itself

  Scenario: Project shape
    Given the repository after this story
    When I look at the project files
    Then it uses Phaser 4, strict TypeScript and Vite
    And JSON game data has a home in src/data
    And the production build command finishes with no errors
```

---

### DH-002 — See the two-level cutaway house

| | |
|---|---|
| **As a** | child |
| **I want** | to look into a toy-style dollhouse with its front open |
| **So that** | it feels like the real dollhouse I play with |

**Parent:** F-01.01 · **Priority:** Must · **State:** Done · **Estimate:** 2 · **Depends on:** DH-001

**Estimate reason:** Low ambiguity, one scene plus JSON data, a standard Phaser pattern, little feel, a screenshot check is partly automatic.

**Note:** Confirmed (FD-02): three playable rooms (Living room and Kitchen downstairs, Bedroom upstairs) plus a dimmed, locked fourth slot for the Reading Nook, which DH-027 unlocks. The starting layout must leave space for that locked slot.

**Playtest note (story gap):** Local dev-server setup follows the [README](../../README.md) Run it section (Node version, `npm install`, `npm run dev -- --host`). No extra setup tooling.

```gherkin
Feature: DH-002 See the two-level cutaway house

  Scenario: The house appears
    Given the game is open on the tablet in landscape
    When it finishes loading
    Then I see a side cutaway house with two levels stacked
    And Living room and Kitchen are on the lower level and Bedroom is on the upper level, each a coloured rectangle showing its name
    And the front of every room is open so I can see inside
    And a dimmed, locked slot the size of a room sits beside the Bedroom, clearly not a playable room yet, reserved for the Reading Nook

  Scenario: More house than screen
    Given the starting view is showing
    When I look at the edges of the screen
    Then part of the house runs off the screen, so there is somewhere to scroll to

  Scenario: Rooms come from data
    Given src/data/rooms.json lists each playable room and the locked fourth slot, with name, level, size, colour and whether it is locked
    When I change a playable room name and colour there and reload
    Then the house shows the change with no code edit
    And the locked Reading Nook slot is still reserved in the layout
```

---

## F-01.02 — Zoom and room focus

Pinch from the whole house into one room, and hold a room steady.

### DH-003 — Scroll around the dollhouse

| | |
|---|---|
| **As a** | child |
| **I want** | to slide the view across the house with one finger |
| **So that** | I can notice what is happening in another room and go look |

**Parent:** F-01.02 · **Priority:** Must · **State:** Done · **Estimate:** 3 · **Depends on:** DH-002

**Estimate reason:** Low ambiguity and one system (camera), but touch dragging fights the browser and the glide has to feel right; hard to check automatically.

**Playtest note (story gap):** Pulling the latest code and freeing a stuck dev-server port are covered under Troubleshooting in the [README](../../README.md) Run it section. No extra setup tooling.

```gherkin
Feature: DH-003 Scroll around the dollhouse

  Scenario: Drag pans the view
    Given the house is wider than the screen
    When I drag one finger across empty space in the house
    Then the view moves with my finger, the same distance
    And the web page itself does not scroll or bounce

  Scenario: The house has edges
    Given I have scrolled to the far left or right
    When I keep dragging in that direction
    Then the view stops a little beyond the edge of the house
    And I never see an empty void bigger than a quarter of a room

  Scenario: A flick glides to a stop
    Given I drag quickly and lift my finger
    When my finger leaves the screen
    Then the view glides for no more than half a second and stops
```

---

### DH-004 — Pinch to zoom in and out

| | |
|---|---|
| **As a** | child |
| **I want** | to pinch to zoom from the whole house into one room |
| **So that** | I can see the small details or the big picture |

**Parent:** F-01.02 · **Priority:** Must · **State:** Done · **Estimate:** 3 · **Depends on:** DH-003

**Estimate reason:** Low ambiguity, camera plus input, two-finger gestures are new to the codebase and conflict with browser zoom, feel-heavy, low automatic checking.

**Playtest note:** Andrew playtested pinch zoom on the Android tablet and it passed. His 20 minutes was testing only; the README troubleshooting from DH-003 removed the setup friction seen in DH-002 and DH-003.

```gherkin
Feature: DH-004 Pinch to zoom in and out

  Scenario: Zoom in
    Given the house is on screen
    When I pinch two fingers apart
    Then the view zooms in toward the point between my fingers
    And that point stays under my fingers while I pinch

  Scenario: Zoom out to the whole house
    Given I am zoomed in
    When I pinch two fingers together
    Then the view zooms out until the whole house is visible at once
    And it does not zoom out further than that

  Scenario: One room fills the screen
    Given I keep pinching apart
    When I reach the closest zoom
    Then one room fills most of the screen height
    And it does not zoom in further than that

  Scenario: Scrolling still works
    Given I have zoomed in
    When I drag one finger
    Then the view scrolls within the house edges
    And the browser page does not zoom or scroll
```

---

### DH-005 — Hold a room in frame

| | |
|---|---|
| **As a** | child |
| **I want** | to press a big lock button that keeps the view on one room |
| **So that** | my small fingers can poke at things without the view drifting |

**Parent:** F-01.02 · **Priority:** Must · **State:** Done · **Estimate:** 3 · **Depends on:** DH-003, DH-004

**Estimate reason:** Medium ambiguity (which room is held), camera plus one button, little novelty, medium feel, hard to check automatically.

**Note:** Assumption: the room nearest the middle of the screen is the one that is held.

**Playtest note:** Andrew playtested the room lock on the Android tablet and it passed. He can lock a room with the padlock icon, the room locks into the browser frame, and he cannot move it out of view once locked. His 10 minutes was the playtest.

```gherkin
Feature: DH-005 Hold a room in frame

  Scenario: A big lock button
    Given the house is on screen
    When I look at the corners of the screen
    Then a lock button at least 64 CSS px across is in a bottom corner a thumb can reach
    And it shows an open padlock

  Scenario: Lock a room
    Given a room is nearest the middle of the screen
    When I tap the lock button
    Then the view glides so that room fills the screen
    And the button shows a closed padlock
    And dragging or pinching no longer moves or zooms the view

  Scenario: Taps still work while locked
    Given the view is locked
    When I tap inside the room
    Then the room shows a brief highlight so I can see the tap landed

  Scenario: Unlock
    Given the view is locked
    When I tap the lock button again
    Then drag and pinch work again
    And the button shows an open padlock
```

---

## F-01.03 — Sideways tablet play

Landscape-only play, fullscreen on Android Chrome, a kind prompt on iPad.

### DH-006 — Play sideways in fullscreen

| | |
|---|---|
| **As a** | child |
| **I want** | the game to fill the tablet and ask me to hold it sideways |
| **So that** | I always see the house the right way round |

**Parent:** F-01.03 · **Priority:** Must · **State:** Done · **Estimate:** 3 · **Depends on:** DH-001

**Estimate reason:** Low ambiguity, but fullscreen and orientation APIs are new and behave differently per device, and they need a real tablet to check.

**Playtest note:** Andrew playtested sideways fullscreen on the Android tablet and it passed. He saw the turn-the-tablet message when upright, the dollhouse stayed locked in frame, scrolling and pinch zoom worked, and the room lock feature worked. His 10 minutes was the playtest.

```gherkin
Feature: DH-006 Play sideways in fullscreen

  Scenario: Tap to play
    Given Android Chrome opens the game in landscape
    When I tap the big Tap to play button (at least 64 CSS px)
    Then the game goes fullscreen and the address bar disappears
    And the game asks the browser to lock landscape

  Scenario: Please turn the tablet
    Given the game is running
    When I hold the tablet upright
    Then a Please turn your tablet sideways message with a turning-tablet picture covers the game
    And the game pauses behind it

  Scenario: Back to play
    Given the turn message is showing
    When I turn the tablet sideways
    Then the message goes away and the game carries on where it was

  Scenario: iPad Safari
    Given the game is open in Safari on an iPad, which cannot lock orientation
    When I hold the iPad upright
    Then the same turn message appears
    And no portrait layout is ever shown
```

---

## F-01.04 — Committed checks

Automatic proof that scroll, zoom and room lock still work, so later stories are checked by the build.

### DH-034 — Committed test harness (unit + touch smoke)

| | |
|---|---|
| **As a** | Andrew |
| **I want** | every build to prove scroll, zoom and room lock still work automatically |
| **So that** | agents stop building throwaway checks and regressions are caught before my tablet playtest |

**Parent:** F-01.04 · **Priority:** Must · **State:** Done · **Estimate:** 5 · **Depends on:** DH-005

**Estimate reason:** The prompt settles the tools and the gestures, but Vitest, Playwright and a CI browser are all new, across unit tests, a touch smoke, a dev-only hook, CI and docs, with little feel and the green run as the check.

**Note:** No epic covers tooling or quality. This story sits in E-01, beside the camera behaviour it guards (DH-003 to DH-005). It is its own feature so it stays out of the player-facing zoom stories. It is listed after DH-006, so the pull rule still takes DH-006 first.

**Playtest note:** Andrew ran npm install, npm test and npm run smoke locally on Windows and they passed. CI was green. His 10 minutes was that check.

```gherkin
Feature: DH-034 Committed test harness (unit + touch smoke)

  Scenario: Unit tests
    Given the pure modules under src/house
    When I run npm test
    Then Vitest runs the unit tests for those modules
    And the command passes

  Scenario: Touch smoke
    Given vite preview is serving the production build
    When I run npm run smoke
    Then a Playwright touch test performs a drag, a flick, a pinch, a lock tap and a drag while locked
    And the command passes

  Scenario: CI
    Given the check workflow on Node 24
    When lint and the production build have finished
    Then the workflow runs npm test and npm run smoke
    And both pass

  Scenario: README
    Given the repository after this story
    When I open the README
    Then it has a Testing section

  Scenario: No gameplay change
    Given the game on the tablet in landscape
    When I scroll, pinch to zoom and lock a room
    Then scroll, zoom and room lock behave as they do in DH-003, DH-004 and DH-005
```

### Agent prompt

```
Build DH-034 (Committed test harness). Follow AGENTS.md, including the sync step: git fetch origin main && git checkout -B main origin/main, read INDEX.md from that ref, and start only if dependencies are Done. Branch from main. Use Node 24 (nvm install 24 && nvm use 24); don't commit lockfile changes caused by a different Node version. Set the story to In Progress, then Testing when the PR opens, per CONVENTIONS.

1. Unit tests (Vitest): add Vitest and an `npm test` script. Test the pure modules in src/house/ (scroll.ts, zoom.ts, roomLock.ts, layout.ts and other pure helpers) against the DH-002 to DH-005 acceptance criteria: scroll bounds and flick momentum, pinch-zoom limits and the focal-point formula scrollX = worldX - w/2 - (screenX - w/2)/zoom, room lock/unlock framing. Test behaviour, not internals.
2. Touch smoke test (Playwright): add Playwright and an `npm run smoke` script. Start vite preview, use a touch-enabled landscape tablet context, perform a drag, a flick, a pinch zoom, a lock tap and a drag while locked. Assert camera state through a dev-only hook (e.g. window.__stage) that is absent from production gameplay logic. Save screenshots to a gitignored artifacts folder.
3. CI: in .github/workflows/check.yml run npm test and npm run smoke after lint and build on Node 24, installing Playwright Chromium.
4. Docs: add a Testing section to README.md. Add one line to AGENTS.md: "Verify stories with npm test and npm run smoke; add tests for new behaviour instead of throwaway scripts in /tmp."

Done when npm test and npm run smoke pass locally and in CI and the PR is open (don't merge). In the PR body list the tests added, CI time added, any src/ changes made for testability, the run log per AGENTS.md, and your agent id from cursor-cloud run-info. Finish with three steps Andrew can follow, including the exact commands for his Windows machine: git fetch origin; git checkout <branch>; npm install; npm test; npm run smoke. After CI is green, stop watching the PR.
```

---

## F-01.05 - Room backgrounds

Illustrated interiors and house trim for each room at 256 px/unit. This is house look-and-feel, separate from doll and clothing art (DH-040) and furniture art (DH-047).

### DH-042 - Illustrated room backgrounds and house trim (256 px/unit)

| | |
|---|---|
| **As a** | child |
| **I want** | to see a cozy illustrated room and house around my doll |
| **So that** | the dollhouse looks like a real toy home I can play in |

**Parent:** F-01.05 · **Priority:** Could · **State:** Done · **Estimate:** 5 · **Depends on:** DH-047

The Gray box prototype done milestone is complete (11 December 2026, America/Vancouver), so the post-milestone deferral gate is lifted. Andrew Rose reviewed and approved the v3 room and house-trim mock on 19 December 2026 (America/Vancouver), noting that visual tweaks can come later, and moved DH-042 to Ready. Moved to In Progress on 19 December 2026 (America/Vancouver). Andrew asked to build DH-042. Moved to Testing on 19 December 2026 (America/Vancouver) after CI passed on PR #68. After the 19 December 2026 playtest, Andrew approved a central foyer redesign: slim outer walls, the front door on the lower foyer back wall, and a 3-flight switchback in the foyer so the Bedroom is reachable while the Reading Nook is locked. On 20 December 2026 (America/Vancouver) Andrew approved Option B: mirror-matched 3/4 interior doorways with the near jamb removed, and a 68 px cutaway seam pillar as the front jamb on all four interior seams. On 26 December 2026 (America/Vancouver) Andrew approved the tall Option B seam mockup: full-height angled side walls, about 790 px openings, shared baseboard miters, and the foyer front door seated on the back-wall/floor seam. On 27 December 2026 (America/Vancouver) Andrew playtested PR 68 and approved a doorway header rework: remove the flat wooden block, fill wallpaper to the ceiling, and add a sloping header beam on all four interior doorways. Close-out 27 December 2026 (America/Vancouver): Done. Playtest result (pass): "Test OK. The doors are showing better." Reported by Andrew Rose in Grok Bot chat, Dec 27, 2026 4:16 PM PT. Playtest time: 20 minutes overall across tests dialing in the look and feel of the foyer and doors. Actual runs 7, rework 6, gap 2. Cursor cost: $420.15 list / $0.00 charged, excluding this close-out run (worker bc-56f8cca1-04ba-565e-8231-51456bf978f4 $412.67 across 24 runs, plus matched coordinator launch/rework dispatch runs $7.47 across 18 runs). The frozen estimate stays 5. Unfunded. Outside the locked 96-run baseline and the 50-run Gray box prototype done milestone. Decided by Andrew Rose in Grok Bot chat, Dec 19, 2026 (America/Vancouver). This is illustrated room and house-trim art only. Doll and clothing art stays on DH-040. Furniture art stays on DH-047. DH-047 switches the world from 32 to 256 px per unit, so this story depends on DH-047.

**Estimate reason:** Medium ambiguity on painted floor alignment with 2.5D furniture, several systems (four rooms, stairs, front door, shell trim, locked overlay, fallback), new illustrated interiors, feel-heavy on a tablet, canvas sizes and fallback are checkable while look-clean needs the Android tablet.

**Note:** One cozy 2D illustrated interior per room at 256 px/unit, following `docs/04-art-standard.md`: `living-room` (`2560 x 1178`), `foyer` (`1434 x 1178`), `kitchen` (`1664 x 1178`), `bedroom` (`2560 x 1178`), `upper-hall` (`1434 x 1178`), and `reading-nook` (`1664 x 1178`). Every room paints a **118 px** visible wooden floor band and baseboard at the bottom, with `roomFloorLine` at `y = 1060` from the top of the 1178 px canvas, so 2.5D illustrated furniture legs and flat rugs sit on the floor surface rather than overlapping wallpaper. House width is 24.10 u (6170 px): slim outer side walls of 1.0 u (256 px), left rooms of 10.0 u, a central foyer of 5.60 u, and right rooms of 6.5 u. The illustrated front door (`public/assets/house/front-door.png`, about 256 x 495 with a fanlight and welcome mat) sits on the back wall of the lower foyer. The casing and threshold sit on the back-wall/floor seam, the welcome mat sits on the wooden floor, and about 78 px of clear yellow back wall stays between the Living Room stub wall and the door trim. The door stays tucked under the left mid-landing. Visitors enter and leave through that foyer door, then walk into the Living room or Kitchen. Illustrated stairs (`public/assets/house/stairs.png`) are a side-view 3-flight switchback with warm wooden steps, turned balusters, handrails, newel posts and two mid-landings: 27 risers of about 47 px, 423 px rise per flight. Flight 1 rises up-right from the lower foyer floor just right of the door. Flight 2 turns left to the landing above the door. Flight 3 rises up-right to the Upper Hall. The doll can reach the Bedroom while the Reading Nook is still locked. Include cutaway house shell trim (roof, outer side walls, floor slab). Keep doorway clearance (`495 px`) open between unlocked adjacent rooms, with open interior archways from the foyer into the side rooms. The locked Reading Nook keeps the existing dim overlay on the same canvas. Art authoring: Grok Bot generates and commits the room and house-trim PNGs under `public/assets/rooms/` and `public/assets/house/`. Phaser loads them with graceful fallback to the existing grey-box rectangles if any PNG is missing. Swappable wallpaper styles (3-4 styles per room plus a picker UI) are deferred to a later story or pack. Unfunded. A change-controlled addition outside the locked 96, not funded from banked runs, and not in the 20-story Gray box prototype done milestone.

```gherkin
Feature: DH-042 Illustrated room backgrounds and house trim (256 px/unit)

  Scenario: Illustrated rooms and central foyer
    Given DH-047 has switched the world to 256 pixels per unit
    And the house is open on the tablet in landscape
    When I look at each room
    Then the Living room shows one illustrated interior from public/assets/rooms/living-room.png at 2560 x 1178
    And the Foyer shows one illustrated interior from public/assets/rooms/foyer.png at 1434 x 1178
    And the Kitchen shows one illustrated interior from public/assets/rooms/kitchen.png at 1664 x 1178
    And the Bedroom shows one illustrated interior from public/assets/rooms/bedroom.png at 2560 x 1178
    And the Upper Hall shows one illustrated interior from public/assets/rooms/upper-hall.png at 1434 x 1178
    And the Reading Nook, once unlocked, shows one illustrated interior from public/assets/rooms/reading-nook.png at 1664 x 1178

  Scenario: Floor band and baseboard
    Given an illustrated room is on screen
    When I look at the bottom of that room
    Then a visible wooden floor band and baseboard about 118 px tall sits along the bottom
    And roomFloorLine is at y = 1060 from the top of the 1178 px canvas
    And illustrated furniture legs and a flat rug sit on that floor surface
    And those pieces do not overlap the wallpaper

  Scenario: Locked Reading Nook keeps the dim overlay
    Given the Reading Nook is still locked
    When I look at that slot
    Then the illustrated Reading Nook canvas is still 1664 x 1178
    And the existing locked dim overlay is still drawn on top

  Scenario: Stairs, front door and house trim
    Given the house is on screen
    When I look at the cutaway
    Then illustrated stairs from public/assets/house/stairs.png show a side-view 3-flight switchback staircase with wooden steps, balusters, handrails, newel posts and two mid-landings in the central foyer
    And that staircase has 27 risers of about 47 px each, connecting the lower foyer floor to the Upper Hall
    And the Living room floor stays open, with no staircase inside the Living room
    And the illustrated front door from public/assets/house/front-door.png sits on the back wall of the lower foyer, with its casing and threshold on the back-wall/floor seam and the welcome mat on the wooden floor
    And visitors enter and leave at that foyer doorway
    And on a fresh house with the Reading Nook locked, tapping the Bedroom floor makes the doll climb the central staircase and reach the Bedroom
    And tapping the locked Reading Nook still blocks entry
    And the roof, slim outer side walls and floor slab show illustrated house trim
    And a doorway clearance of 495 px stays open between unlocked adjacent rooms

  Scenario: Missing art falls back
    Given a room or house-trim PNG is missing from public/assets/rooms/ or public/assets/house/
    When I open the house
    Then that missing piece still shows the existing grey-box rectangle
    And the rest of the house still draws

  Scenario: Checks stay green
    Given the illustrated rooms and house trim are in the build
    When I run npm test and npm run smoke
    Then both commands pass
```

---

### DH-054 - Set back furniture and doll floor depth line

| | |
|---|---|
| **As a** | child |
| **I want** | furniture and my doll to sit further back on the floor, not on the front lip of the house |
| **So that** | the rooms look like they have a real floor I can play on |

**Parent:** F-01.05 · **Priority:** Could · **State:** Done · **Estimate:** 2 · **Depends on:** DH-042

Requested by Andrew Rose after the DH-042 playtest on 27 December 2026 (America/Vancouver). Moved to Ready on 27 December 2026 (America/Vancouver). Estimate 2. Unfunded. Outside the locked 96-run baseline. Andrew asked to build DH-054. Moved to In Progress on 27 December 2026 (America/Vancouver). Moved to Testing on 27 December 2026 (America/Vancouver) after PR #73 opened and own checks passed. Close-out 28 December 2026 (America/Vancouver): Done. Playtest result (pass): "DH-054 is working as intended". Reported by Andrew Rose in Grok Bot chat, Dec 28, 2026, 1:40 PM PT. Earlier pass report at 11:39 AM PT. Playtest time: 25 minutes, including the server-URL troubleshooting time. Actual runs 1, rework 0, gap -1. Cursor cost: $21.41 list / $0.00 charged, excluding this close-out run. The frozen estimate stays 2.

**Estimate reason:** Low-medium ambiguity now that the about 1/3 floor depth is named, furniture placement, doll walk, visitors and tests, a familiar floor-line change, medium feel on a tablet, the depth line is partly checkable while look-clean needs the Android tablet.

**Note:** Move the line where furniture sits and where the doll walks back from the front edge of the house. The floor depth line sits about 1/3 back from the front edge toward the back baseboard, consistent across rooms, so furniture and the doll sit clearly on the floorboards without crowding the back wall or baseboard. The living-room sofa, doll, and plant currently sit on the front lip. Reference screenshot from the close-out: living-room sofa, doll, and plant on that front lip. Unfunded. A change-controlled addition outside the locked 96, not funded from banked runs, and not in the 20-story Gray box prototype done milestone.

#### Open questions

Resolved:

- [x] How far back should the furniture and doll floor depth line sit between the front edge and the back wall? Resolved 27 December 2026 (America/Vancouver): the floor depth line sits about 1/3 back from the front edge toward the back baseboard, consistent across rooms, so furniture and the doll sit clearly on the floorboards without crowding the back wall or baseboard. Folded into the acceptance criteria.

```gherkin
Feature: DH-054 Set back furniture and doll floor depth line

  Scenario: Furniture and the doll sit back from the front lip
    Given the house is open on the tablet in landscape
    And a sofa and a plant are placed in the Living room
    When I look at the Living room floor
    Then the sofa, the plant, and the doll sit on a floor depth line about 1/3 back from the front edge toward the back baseboard
    And they sit clearly on the floorboards
    And they do not crowd the back wall or the baseboard
    And they do not sit on the front lip of the house

  Scenario: The same floor depth line holds across rooms
    Given the house is open on the tablet in landscape
    When I look at each unlocked room floor
    Then furniture and the doll in that room sit on a floor depth line about 1/3 back from the front edge toward the back baseboard
    And that about 1/3 depth is consistent across rooms
```

---

### DH-055 - Foyer staircase visual art update

| | |
|---|---|
| **As a** | child |
| **I want** | the central foyer staircase to look like a cozy toy stair |
| **So that** | climbing between floors feels like playing in a real dollhouse |

**Parent:** F-01.05 · **Priority:** Could · **State:** Done · **Estimate:** 3 · **Depends on:** DH-042

Requested by Andrew Rose after the DH-042 playtest on 27 December 2026 (America/Vancouver). Moved to Ready on 27 December 2026 (America/Vancouver). Estimate 3. Unfunded. Outside the locked 96-run baseline. Moved to In Progress on 27 December 2026 (America/Vancouver). Andrew asked to build DH-055. Moved to Testing on 27 December 2026 (America/Vancouver) after CI passed on PR #72. Moved back to In Progress on 28 December 2026 (America/Vancouver) for the preview rework: remove the Upper Hall railing left of the stair top and keep the single newel post. Moved to Testing on 28 December 2026 (America/Vancouver) after CI passed on the railing rework. Close-out 28 December 2026 (America/Vancouver): Done. Playtest result (pass) on the Android tablet (origin/cursor/dh-055-foyer-staircase-d114, head b000e6f): "The stairway one is now complete. I tested it, took five minutes." Reported by Andrew Rose in Grok Bot chat, Dec 28, 2026, 4:02 PM PT. Playtest time: 5 minutes. Actual runs 2, rework 1, gap -1. Cursor cost: $65.54 list / $0.00 charged, excluding this close-out run. The frozen estimate stays 3.

**Estimate reason:** Medium ambiguity on blending the illustrated staircase into the foyer, stairs art plus a tintable runner layer, door clearance and doll climb, a new illustrated look, feel-heavy on a tablet, door clearance and foot contact are partly checkable while look-clean needs the Android tablet.

**Note:** Update the visual look and art of the central foyer staircase. Functionally it works: the doll can climb from the lower foyer to the Upper Hall, including while the Reading Nook is locked. Keep the existing 3-flight switchback path, 2 mid-landings, and Bedroom reachability. Andrew Rose approved Option B from the Dec 27, 2026 mockups: warm illustrated wood matching the house trim, blending seamlessly into the foyer scene with no slapped-on overlay look; a woven fabric stair runner down the center of the treads and across both landings, defaulting to soft sage green, built as a separate tintable and swappable layer so the runner color can be changed; and clean door clearance so the mid-landings and stair flights do not intersect or overlap the interior doorways or the front door. Andrew's two Dec 27, 2026 notes still apply: (a) the staircase art must blend seamlessly with the foyer scene instead of looking slapped on as an overlay, and (b) include a test or check that the doll's feet actually touch the stairs while traveling up and down instead of floating. Unfunded. A change-controlled addition outside the locked 96, not funded from banked runs, and not in the 20-story Gray box prototype done milestone.

#### Open questions

Resolved:

- [x] What should the new foyer staircase look like? Resolved 27 December 2026 (America/Vancouver): Option B from the Dec 27 mockups. Warm illustrated wood 3-flight switchback staircase (2 mid-landings) matching the house trim, blending seamlessly into the foyer scene, with no slapped-on overlay look. A woven fabric stair runner down the center of the treads and across both landings, defaulting to soft sage green, built as a separate tintable and swappable layer so the runner color can be changed. Clean door clearance: the mid-landings and stair flights must not intersect or overlap the interior doorways or the front door. Doll stair-contact check: include a test or verification that the doll's feet actually touch the stairs while traveling up and down instead of floating. Folded into the acceptance criteria.

```gherkin
Feature: DH-055 Foyer staircase visual art update

  Scenario: The foyer staircase looks finished and still works
    Given the house is open on the tablet in landscape
    When I look at the central foyer
    Then the 3-flight switchback staircase with 2 mid-landings uses warm illustrated wood matching the house trim
    And the staircase blends seamlessly into the foyer scene
    And the staircase does not look slapped on as an overlay
    And the doll can still climb from the lower foyer to the Upper Hall
    And on a fresh house with the Reading Nook locked, tapping the Bedroom floor still reaches the Bedroom

  Scenario: The stair runner is a separate tintable layer
    Given the house is open on the tablet in landscape
    When I look at the central foyer staircase
    Then a woven fabric stair runner runs down the center of the treads and across both landings
    And the runner defaults to soft sage green
    And the runner is a separate tintable and swappable layer
    And the runner color can be changed

  Scenario: Stairs keep clear of the doorways
    Given the house is open on the tablet in landscape
    When I look at the central foyer
    Then the mid-landings and stair flights do not intersect or overlap the interior doorways
    And the mid-landings and stair flights do not intersect or overlap the front door

  Scenario: The doll's feet touch the stairs
    Given the house is open on the tablet in landscape
    When the doll travels up and down the foyer staircase
    Then the doll's feet actually touch the stairs
    And the doll does not float above the treads or landings
    And a test or verification checks that stair contact
```

---

### DH-060 - Install Option C single-door seam art across the dollhouse

| | |
|---|---|
| **As a** | child |
| **I want** | each room join to show one doorway, with the next room hinted through it |
| **So that** | walking between rooms feels like moving through a real dollhouse |

**Parent:** F-01.05 · **Priority:** Could · **State:** Done · **Estimate:** 3 · **Depends on:** DH-042, DH-027

The Option C single-door seam art landed on branch `cursor/option-c-seam-art-prep-8c00`. Six room backgrounds were replaced in place, and `public/assets/rooms/upper-hall-nook-open.png` was added. Moved to Ready on 31 December 2026 (America/Vancouver). Estimate 3 frozen at Ready. Depends on DH-042 and DH-027. Unfunded. Outside the locked 96-run baseline. Andrew approved the build on 31 December 2026 at 3:20 PM PT (America/Vancouver). Moved to In Progress on 31 December 2026 (America/Vancouver). Moved to Testing on 31 December 2026 (America/Vancouver) after CI passed on PR #85. Playtest result (pass): "The new art works. I tested for 5 minutes." Reported by Andrew Rose on 31 December 2026, 4:50 PM PT (America/Vancouver). Playtest time: 5 minutes. No rework. PR 85 merged on 31 December 2026, 5:27 PM PT (America/Vancouver), merge commit 7bf07a298d7e71982e3c0ac8c155e440c502dde0. Close-out 31 December 2026 (America/Vancouver): Done. Actual runs 1, rework 0, gap -2. Cursor cost: $18.13 list / $0.00 charged (build worker bc-a42334eb-9aa4-5455-8312-ae9ec25b650c 1767.2004 cents across all its runs + coordinator launch run run-ac48a20f 45.65 cents = 1812.8504 cents; playtest-note relay run-6206b1c8 and close-out excluded). Cycle time ~1.5 hours, from build start Dec 31 3:20 PM PT to the pass report at 4:50 PM PT. The frozen estimate stays 3. Unfunded. Outside the locked 96-run baseline.

**Estimate reason:** Low ambiguity because the approved Option C PNGs and the unlock-hint patch are already in the repo, room art plus a small upper-hall texture swap, a familiar DH-042 art path, medium feel on four seams and the locked or unlocked nook hint, PNG sizes are checkable while look-clean needs the Android tablet.

**Note:** Option C keeps only the doorway on the left of each 68 px cutaway pillar. The room on the right of the pillar uses that room's own wallpaper, baseboard and floor, filled without mirroring. The kept doorway shows a darkened hint of the next room. Seam pillar and threshold sprites stay unchanged. Room PNG sizes stay 2560/1434/1664 x 1178, RGBA, origin 0,0. The later build loads `upper-hall-nook-open` in `loadHouseTextures` and draws it for upper-hall when the reading nook is unlocked. That texture is not added to `ROOM_ART_IDS`. The reference patch is `docs/art/option-c-seams/reference/nook-unlock-hint.patch`. This art-prep PR does not apply that code change. Unfunded. A change-controlled addition outside the locked 96, not funded from banked runs, and not in the 20-story Gray box prototype done milestone.

#### Open questions

Resolved:

- [x] Has the Option C single-door seam art landed in `public/assets/rooms/`? Resolved 31 December 2026 (America/Vancouver): yes. The six replacement backgrounds and `upper-hall-nook-open.png` landed on branch `cursor/option-c-seam-art-prep-8c00`.

```gherkin
Feature: DH-060 Install Option C single-door seam art across the dollhouse

  Scenario: Each interior seam shows one doorway
    Given the house is open on the tablet in landscape
    When I look at the four interior seams listed in src/house/seams.ts
    Then each seam shows exactly one doorway, on the left of the pillar
    And the right side of each pillar is that room's wallpaper, with baseboard and floor continuing to the pillar
    And no mirrored sprig pair sits beside a pillar

  Scenario: Kept doorways hint the next room
    Given the house is open on the tablet in landscape
    And the Reading Nook is still locked
    When I look through each kept doorway
    Then the bedroom doorway shows a darkened hint of the upper hall
    And the living room doorway shows a darkened hint of the foyer
    And the foyer doorway shows a darkened hint of the kitchen
    And the upper hall doorway shows a darkened hint of the grey locked nook

  Scenario: Buying the nook updates the upper-hall hint
    Given the Reading Nook is locked
    When I buy the Reading Nook
    Then the upper-hall hint shows the blue nook wallpaper

  Scenario: Unchanged house pieces and room sizes
    Given the Option C room art is in the build
    When I look at the foyer, the seams and the room files
    Then the foyer stairs and front door are unchanged
    And the seam pillar and threshold sprites are unchanged
    And the room PNG sizes stay 2560, 1434 or 1664 by 1178

  Scenario: Checks stay green
    Given the Option C seam art is in the build
    When I run npm test and npm run smoke
    Then both commands pass
```

---

## F-01.06 - Fixed pixel-art world scale

Keep the Phaser world at 32 pixels per world unit so later sprite stories can drop art in at native size. This is stage prep for pixel art, separate from room background art (DH-042).

### DH-046 - Fixed 32 px/unit world scale (prep for pixel art)

| | |
|---|---|
| **As a** | child |
| **I want** | the house, doll and furniture to share one pixel size |
| **So that** | later drawings look sharp and stay the same size when I zoom |

**Parent:** F-01.06 · **Priority:** Could · **State:** Done · **Estimate:** 5 · **Depends on:** DH-002, DH-003, DH-004, DH-005

Andrew asked to build this on 18 December 2026 (America/Vancouver). Estimate 5. Unfunded. Not counted in the locked 96-run baseline or in the 50-run Gray box prototype done milestone. This is prep for pixel art, not a look-and-feel pass of its own. Rooms, door, stairs, floor and furniture follow `docs/04-art-standard.md` at 32 px per unit. The camera zooms that 32 px world so the house still fills the tablet and still overflows.

Close-out 18 December 2026 (America/Vancouver): Done. Playtest result (pass) on the Android tablet: "Tested DH-046 for 10 min. Everything checks out for me." His 10 minutes was that playtest. Reported by Andrew Rose in Grok Bot chat, Dec 18, 2026, 10:15 PM PT. Tablet checks: (1) open the house sideways - rooms, door, stairs, doll, and names look clean, part of the house sits off screen, drag, pinch, and lock a room; (2) place a chair under finger, drag, snap, sit, tint, walk, and use the stairs; (3) visitor at the front door, change something, reload, and the house comes back. Actual runs 1, rework 0, gap -4. Estimate 5 vs actual 1 returns 4 runs. That returned run count was never taken from the bank, so spendable does not rise. The frozen estimate stays 5. Unfunded. Not counted in the locked 96.

**Estimate reason:** Medium-high ambiguity on the starting camera zoom, many systems (layout, camera, hit tests, doll, furniture, stairs, visitors, tests), a new fixed 32 PPU world, grey-box play and text must stay clean, and 32 PPU is unit-checkable while look-clean needs the Android tablet.

**Note:** Today `placeHouse` in `src/house/layout.ts` fits the grey-box house to the tablet view, so on-screen pixels-per-unit changes with the screen. `docs/04-art-standard.md` sets PPU = 32. This story refactors `placeHouse` and `StageScene` camera fitting (`unitScale`, zoom, scroll, room lock, placement and drag hit tests) so the Phaser world coordinate space is always fixed at 32 pixels per world unit, and the Phaser camera handles viewport fitting, zoom and pan. Enable `pixelArt: true` and `roundPixels: true` in `src/main.ts`, and verify existing grey-box shapes, the doll and text still look clean on Android Chrome landscape. Verify `public/assets/` is served cleanly by Vite so later sprite stories (DH-047, DH-040, DH-042) drop directly into the 32 PPU world with zero per-sprite scaling. All existing grey-box play (walking, stairs, room lock, furniture placement, dragging, snapping, sitting and tinting, visitors, save and reload) and `npm test` plus `npm run smoke` continue to pass unchanged. Unfunded. A change-controlled addition outside the locked 96, not funded from banked runs, and not in the 20-story Gray box prototype done milestone.

```gherkin
Feature: DH-046 Fixed 32 px/unit world scale (prep for pixel art)

  Scenario: World space stays at 32 pixels per unit
    Given the house is open on the tablet in landscape
    When I look at the placed house
    Then the Phaser world uses 32 pixels per world unit
    And a room that is 10 units wide is 320 world pixels wide
    And a chair that is 1 unit wide is 32 world pixels wide

  Scenario: The camera fits the tablet
    Given the house is on screen
    When the game starts
    Then the camera fits the house to the landscape view
    And part of the house still runs off the screen, so there is somewhere to scroll to

  Scenario: Scroll, zoom and room lock still work
    Given the house is on screen
    When I drag empty space, pinch to zoom, and tap the lock button
    Then the view still pans, zooms and holds a room as in DH-003, DH-004 and DH-005
    And placement and drag hit tests still land on the piece or floor under my finger

  Scenario: Pixel-art flags
    Given the game is running
    When I look at the Phaser config in src/main.ts
    Then pixelArt is true
    And roundPixels is true
    And existing grey-box shapes, the doll and text still look clean on Android Chrome landscape

  Scenario: Assets folder is served
    Given the Vite dev server or preview is running
    When I request a file under public/assets/
    Then Vite serves that file
    And a later sprite can drop into the 32 PPU world with no per-sprite scaling

  Scenario: Grey-box play is unchanged
    Given the current grey-box game
    When I walk, climb stairs, lock a room, place, drag, snap, sit on and tint furniture, wait for a visitor, and save and reload
    Then that play still works as it does today
    And npm test and npm run smoke still pass
```

---
