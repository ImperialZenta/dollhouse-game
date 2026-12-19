# E-03 — Furnishing the Home

Let the child arrange and recolour furniture so the house feels like theirs.

Back to [INDEX](INDEX.md) · [CONVENTIONS](CONVENTIONS.md)

## F-03.01 — Placing furniture

Browse, place, move, snap flush and put away about a dozen pieces.

### DH-011 — Browse furniture in a tray

| | |
|---|---|
| **As a** | child |
| **I want** | to open a tray showing the furniture I can use |
| **So that** | I can pick things for my house |

**Parent:** F-03.01 · **Priority:** Must · **State:** Done · **Estimate:** 3 · **Depends on:** DH-002

**Estimate reason:** Low ambiguity, one UI panel plus data, low novelty, little feel, the data check is automatic.

**Note:** items.json holds about 12 pieces: bed, table, chair, sofa, lamp, bookshelf, stove, fridge, rug, plant, wardrobe, desk. Each has a name, size, default colour and taste tags such as cozy, kitchen, books, sittable. Playtest (30 November 2026, America/Vancouver): on the Android tablet the Furniture button opens the tray; all pieces are visible and browsable; the house can still scroll and the doll can still walk while the tray is open (acceptable, not a defect); closing the tray works and the doll still moves afterwards. Reported by Andrew Rose in Grok Bot chat, Nov 30, 2026, 8:54 PM PT.

```gherkin
Feature: DH-011 Browse furniture in a tray

  Scenario: Open the tray
    Given the house is on screen
    When I tap the furniture button (at least 64 CSS px)
    Then a tray opens showing 12 pieces from src/data/items.json, each with a grey-box picture and a name
    And the house stays where it was

  Scenario: Browse the tray
    Given the tray is open
    When I swipe along it
    Then it scrolls so every piece can be reached
    And every piece is at least 64 CSS px across

  Scenario: Close the tray
    Given the tray is open
    When I tap the furniture button or the close button
    Then the tray closes

  Scenario: New pieces come from data
    Given the tray is working
    When I add a piece to src/data/items.json and reload
    Then the new piece appears in the tray with no code edit
```

---

### DH-012 — Place furniture in a room

| | |
|---|---|
| **As a** | child |
| **I want** | to tap a piece and then tap the spot where it should stand |
| **So that** | I can furnish my house |

**Parent:** F-03.01 · **Priority:** Must · **State:** Done · **Estimate:** 3 · **Depends on:** DH-011, DH-003

**Estimate reason:** Medium ambiguity (what fits where), input plus placement rules, dragging an item conflicts with the camera, feel-heavy.

**Note:** Furniture stands on the floor and pieces cannot overlap. Moved to Ready because it is a prerequisite of in-scope gray box stories. The estimate stays 3 and was already inside the locked 96-run baseline; it is frozen in TRACKING.md. Decided by Andrew Rose in Grok Bot chat, Nov 30, 2026, 7:05 PM PT. Playtest (5 December 2026, America/Vancouver): Andrew chose tap to place instead of drag from the tray. Tapping a piece closes the tray, and the next tap on a free floor spot stands the piece there. A bad spot does not place it. Close, or tapping that same piece again, cancels. The floor stays clear while choosing. Folded into the acceptance criteria. Playtest result (pass) on the Android tablet: tap-to-place furniture works. His 20 minutes was that playtest. Reported by Andrew Rose in Grok Bot chat, Dec 5, 2026, 10:19 PM PT. The acceptance criteria describe tap to place. The estimate reason still names the original drag-versus-camera conflict; the frozen estimate stays 3. Later stories were not rewritten and their estimates were not changed. DH-013 still moves a placed piece by press-and-drag, which is a different gesture from tap-to-place and still makes sense. DH-014 puts a piece away by tapping it and tapping Put away, not by dragging it back to the tray, so it still makes sense; a tap on a placed piece (the pop-up) has to stay distinct from a drag (DH-013). DH-017 says dragging a bed part moves like any other piece of furniture, and it depends on DH-012, not on DH-013, so that line assumes the drag-to-move model.

#### Open questions

- [ ] Should the tray give unlimited copies of each piece, or only one of each? Default if unanswered: unlimited copies.

```gherkin
Feature: DH-012 Place furniture in a room

  Scenario: Choose a piece
    Given the tray is open
    When I tap a piece
    Then the tray closes
    And the floor stays clear

  Scenario: Tap a free spot
    Given I have tapped a piece and the tray is closed
    When I tap an empty floor spot in a room
    Then the piece stands on that room's floor
    And I can choose that piece again from the tray

  Scenario: Tap a bad spot
    Given I have tapped a piece and the tray is closed
    When I tap a spot that is taken or off the floor
    Then nothing is placed
    And no error message appears

  Scenario: Cancel
    Given I have tapped a piece and have not placed it
    When I tap Close, or I open the tray and tap that same piece
    Then the piece is no longer waiting for a spot

  Scenario: Choosing does not move the house
    Given the house is on screen
    When I tap a piece and the tray closes
    Then the view stays where it was
```

---

### DH-013 — Move a piece of furniture

| | |
|---|---|
| **As a** | child |
| **I want** | to pick up a piece and set it down somewhere else |
| **So that** | I can try different arrangements |

**Parent:** F-03.01 · **Priority:** Must · **State:** Done · **Estimate:** 3 · **Depends on:** DH-012

**Estimate reason:** Medium ambiguity (drag on a piece versus drag to scroll), input plus placement, high feel, hard to check automatically.

**Note:** Playtest (6 December 2026, America/Vancouver): on the Android tablet he moved pieces and liked the gravity drop. Pieces bounce when dropped close beside each other. That became the new story DH-043, not a DH-013 defect. Playtest result (pass). His 10 minutes was that playtest. Reported by Andrew Rose in the Grok Build client, Dec 6, 2026, about 6:05 PM PT. Merged 6 December 2026, 10:00 PM PT (PR #32). Actual runs 1, rework 0, gap -2. Estimate 3 vs actual 1 returns 2 runs. The frozen estimate stays 3.

```gherkin
Feature: DH-013 Move a piece of furniture

  Scenario: Pick it up
    Given a piece is standing in a room
    When I press on it and drag
    Then it lifts slightly with a shadow and follows my finger
    And the view does not scroll

  Scenario: Set it down
    Given I am dragging a placed piece over a free floor spot, in any room
    When I lift my finger
    Then the piece settles on the floor of the room under my finger

  Scenario: Bad spot
    Given I am dragging a placed piece over a bad spot
    When I lift my finger
    Then it slides back to where it was

  Scenario: Empty space still scrolls
    Given the house is on screen
    When I drag starting on empty space
    Then the view scrolls and no piece moves
```

---

### DH-014 — Put furniture away

| | |
|---|---|
| **As a** | child |
| **I want** | to put a piece back in the tray |
| **So that** | I can tidy up or change my mind |

**Parent:** F-03.01 · **Priority:** Must · **State:** Done · **Estimate:** 2 · **Depends on:** DH-012

**Estimate reason:** Low ambiguity, a small pop-up that DH-015 and DH-016 reuse, low novelty, low feel, partly automatic.

**Note:** Tapping a placed piece opens a small pop-up beside it. This story adds its Put away button; DH-015 adds colours and DH-016 adds Sit. Playtest (6 December 2026, America/Vancouver): a quick tap shows Put away, and he put a piece away. Playtest result (pass) on the Android tablet. His 20 minutes was that playtest. Reported in the Grok Build client, Dec 6, 2026, about 11:12 PM PT. Merged 8 December 2026, 4:48 PM PT (PR #31). Actual runs 1, rework 0, gap -1. Estimate 2 vs actual 1 returns 1 run. The frozen estimate stays 2. DH-014 waited while DH-013 was merged and its branch was rebased, so the cycle time of about 5.6 hours includes that wait.

```gherkin
Feature: DH-014 Put furniture away

  Scenario: Open the pop-up
    Given a piece is standing in a room
    When I tap it
    Then a ring shows it is selected
    And a small pop-up appears beside it with a Put away button at least 48 CSS px

  Scenario: Put it away
    Given the pop-up is open
    When I tap Put away
    Then the piece disappears from the room
    And it can be placed again from the tray

  Scenario: Close the pop-up
    Given the pop-up is open
    When I tap empty space
    Then the pop-up and ring go away
```

---

### DH-043 - Snap pieces flush beside each other

| | |
|---|---|
| **As a** | child |
| **I want** | a piece I set down really close to another piece to sit flush beside it |
| **So that** | I can arrange furniture close together without the pieces bouncing apart |

**Parent:** F-03.01 · **Priority:** Should · **State:** Done · **Estimate:** 2 · **Depends on:** DH-013

**Estimate reason:** Low ambiguity after the playtest, one placement rule on the existing drag, medium feel because the magnet must stay weak, snap and release are partly unit-testable. New estimate, not frozen from the baseline.

**Note:** Playtest of moving furniture, reported by Andrew Rose, 6 December 2026, 10:54 PM PT. He likes the gravity drop. When a dragged piece gets close to another piece it bounces away, which makes it hard to set pieces beside each other. He wants a snap so pieces can sit close, flush beside each other, including along an edge, instead of bouncing. A child would get frustrated by the bounce. A drop that is not near another piece still lands on the open floor. A spot that does not fit still slides back. The same night, before this story was finished, he added: the snap must not be aggressive. Pieces act like weak magnets. If a dragged piece gets really close to another, it can snap flush with a little space between them. If the child pulls it just a little apart, the snap lets go and the piece sits apart. The child must be able to pull away once they see it is about to snap. Grey-box only. No save: until DH-028, reload starts fresh (FD-01). Depends on DH-013. DH-013 and DH-014 were not rewritten, and their estimates were not changed. Not deferred: this is gray-box behaviour, not high-fidelity art. Estimate 2 is new. It is not a number frozen from the locked 96-run baseline. It is recorded in TRACKING.md. Close-out 9 December 2026 (America/Vancouver): Done. Playtest result (pass): snap pieces flush beside each other works. His 5 minutes was that playtest. Reported in the Grok Build client, Dec 8, 2026, about 6:14 PM PT. Merged 8 December 2026, 8:42 PM PT (PR #33). Actual runs 1, rework 0, gap -1. Estimate 2 vs actual 1 returns 1 run. That returned run was never taken from the bank, so spendable does not rise for it. The frozen estimate stays 2. DH-043 is not one of the 20 Gray box prototype done stories.

```gherkin
Feature: DH-043 Snap pieces flush beside each other

  Scenario: Gravity drop on open floor
    Given a table is standing on the Living room floor
    And I am dragging a chair that is not really close to the table or to any other piece
    When I lift my finger over open floor
    Then the chair drops onto that floor
    And it does not move toward the table

  Scenario: Weak snap when really close
    Given a table is standing on the Living room floor
    And I am dragging a chair
    When the chair gets really close to the table, including along an edge
    Then it acts like a weak magnet and eases flush beside the table
    And a little space stays between them
    And it does not bounce away
    And it does not jump across a wide gap

  Scenario: Pull away as it starts to snap
    Given the chair is really close to the table and is about to snap flush
    When I pull the chair just a little apart
    Then the snap lets go
    And I can set the chair down apart from the table

  Scenario: A spot that does not fit
    Given I am dragging the chair over a spot that does not fit
    When I lift my finger
    Then the chair slides back to where it was

  Scenario: Nothing is saved
    Given I have set the chair flush beside the table
    When I reload the game
    Then that arrangement is gone
    And the snap is not saved

  Scenario: Grey-box only
    Given the chair has snapped flush beside the table
    When I look at the two pieces
    Then both are still simple coloured shapes
```

---

## F-03.02 — Colour tint

Tint any piece from a small palette.

### DH-015 — Change a piece’s colour

| | |
|---|---|
| **As a** | child |
| **I want** | to pick a new colour for a piece of furniture |
| **So that** | my house looks the way I imagine it |

**Parent:** F-03.02 · **Priority:** Must · **State:** Done · **Estimate:** 2 · **Depends on:** DH-014

**Estimate reason:** Low ambiguity, tinting plus a swatch row, low novelty, small amount of feel, tint values are checkable.

**Note:** The eight swatches are the tints list in items.json: red, orange, yellow, green, teal, blue, purple and pink. A tap changes that piece's fill at once. The rectangle and its dark outline stay. The colour is not saved: until DH-028, reload starts fresh (FD-01). Built while DH-014 was still Testing, because Andrew asked for it on 8 December 2026. DH-014 is now Done. The frozen estimate stays 2. Playtest (8 December 2026, America/Vancouver): he tapped placed pieces and changed their colour with the colour swatch. Playtest result (pass) on the Android tablet. His 5 minutes was that playtest. Reported in the Grok Build client, Dec 8, 2026, about 9:03 PM PT. Merged 8 December 2026, 10:32 PM PT (PR #34). Actual runs 1, rework 0, gap -1. Estimate 2 vs actual 1 returns 1 run.

```gherkin
Feature: DH-015 Change a piece’s colour

  Scenario: Swatches
    Given the pop-up for a piece is open
    When I look at the pop-up
    Then a row of eight colour swatches is shown
    And every swatch is at least 48 CSS px

  Scenario: Tint a piece
    Given the swatches are showing
    When I tap a swatch
    Then the piece takes that colour straight away
    And its shape and outline stay the same

  Scenario: Colour stays
    Given I have tinted a piece
    When I tap empty space
    Then the pop-up closes and the new colour stays
```

---

## F-03.03 — Free role-play

The doll can sit down and just play.

### DH-016 — My doll sits on furniture

| | |
|---|---|
| **As a** | child |
| **I want** | my doll to sit on a chair, sofa or bed |
| **So that** | I can act out a quiet moment in the house |

**Parent:** F-03.03 · **Priority:** Should · **State:** Done · **Estimate:** 3 · **Depends on:** DH-008, DH-014

Andrew asked to build this on 11 December 2026 (America/Vancouver), so the deferral after Gray box prototype done was lifted for this story only. At that moment DH-017, DH-018, DH-038, DH-039, DH-040 and DH-042 were still waiting on that gate. The gate was lifted later the same day, and those stories stay Draft. The frozen estimate stays 3.

**Note:** Moved to Testing on 11 December 2026 (America/Vancouver). Tap a chair, sofa or bed, then Sit. She walks to it and sits, facing the front of the room. Tap a floor spot and she stands and walks there. Put that piece away while she sits and she stands on the floor beside where it was. Sit is not shown on other pieces. The save record still stores her room, along and facing, and does not add a sitting field, so a reload stands her on the floor at that spot. Recorded by bc-9fd7400e-e279-5c06-a44a-4c0a438de6a0 (https://cursor.com/agents/bc-9fd7400e-e279-5c06-a44a-4c0a438de6a0). Close-out 11 December 2026 (America/Vancouver): Done. Playtest result (pass) on the tablet: the character is sitting on the furniture that allows the character to sit on the furniture, as expected. Also, putting away furniture underneath the doll when the doll is sitting on it just makes the doll stand up again, as expected. His 10 minutes was that playtest. Reported by Andrew Rose in Grok Bot chat, Dec 11, 2026, 2:01 PM PT. Actual runs 1, rework 0, gap -2. Estimate 3 vs actual 1 returns 2 runs. It is a baseline story outside the Gray box prototype done milestone, which stays 19 of 20.

**Estimate reason:** Medium ambiguity (what counts as sittable), doll plus furniture plus state, low novelty, medium feel, hard to check automatically.

```gherkin
Feature: DH-016 My doll sits on furniture

  Scenario: Sit down
    Given a chair, sofa or bed is in a room
    When I tap it and tap Sit in the pop-up
    Then my doll walks to it and sits, facing the front of the room

  Scenario: Stand up
    Given my doll is sitting
    When I tap a floor spot
    Then she stands and walks there

  Scenario: Furniture goes away
    Given my doll is sitting on a piece
    When I put that piece away
    Then she stands up beside where it was
    And she never floats in the air
```

---

## F-03.04 — Take a bed apart (stretch)

Optional stretch: take one bed apart into parts and put it back together. Both stories are Cut from this version.

### DH-017 — Take the bed apart

| | |
|---|---|
| **As a** | child |
| **I want** | to take a bed apart into legs, frame, mattress and covers |
| **So that** | I can see how furniture is made and move the parts |

**Parent:** F-03.04 · **Priority:** Could · **State:** Cut · **Estimate:** 5 · **Depends on:** DH-012

**Note:** Cut, not Done. Andrew decided to cut DH-017 and DH-018 from this version to stay focused on art, dress-up, and shipping. Decided by Andrew Rose in Grok Bot chat, Dec 19, 2026 (America/Vancouver). Actual runs 0. The estimate stays 5. DH-017 is inside the locked 96-run baseline. Cutting it returns 5 estimated runs to spendable, the same rule used when DH-031 was cut. Together with DH-018, spendable goes from 41 to 49. Reserve stays 8. The baseline stays 96. Banked on Done baseline stories stays 52 (86 - 34).

**Estimate reason:** High ambiguity (how it starts, how the parts look), new behaviour, several systems; Draft until the design is settled.

#### Open questions

Resolved:

- [x] Keep this optional bed take-apart stretch in the alpha as Draft, or drop it from the alpha? Resolved 19 December 2026 (America/Vancouver): cut it from this version to stay focused on art, dress-up, and shipping.
- [ ] How is disassembly started, and does the doll do it? Default if unanswered: the child taps Take apart in the piece pop-up; the doll does not perform the action.

```gherkin
Feature: DH-017 Take the bed apart

  Scenario: Take it apart
    Given a bed is standing in a room
    When I tap it and tap Take apart in the pop-up
    Then it separates into four named parts: legs, frame, mattress and covers
    And the parts rest on the floor as separate pieces

  Scenario: Move a part
    Given the parts are on the floor
    When I drag one
    Then it moves like any other piece of furniture, including into another room
```

---

### DH-018 — Put the bed back together

| | |
|---|---|
| **As a** | child |
| **I want** | to put the bed parts back together in another room |
| **So that** | I can move a whole bed by taking it apart |

**Parent:** F-03.04 · **Priority:** Could · **State:** Cut · **Estimate:** 3 · **Depends on:** DH-013, DH-017

**Note:** Cut, not Done. Andrew decided to cut DH-017 and DH-018 from this version to stay focused on art, dress-up, and shipping. Decided by Andrew Rose in Grok Bot chat, Dec 19, 2026 (America/Vancouver). Actual runs 0. The estimate stays 3. DH-018 is inside the locked 96-run baseline. Cutting it returns 3 estimated runs to spendable, the same rule used when DH-031 was cut. Together with DH-017, spendable goes from 41 to 49. Reserve stays 8. The baseline stays 96. Banked on Done baseline stories stays 52 (86 - 34).

**Estimate reason:** High ambiguity (how parts join), builds on DH-017, one new interaction; Draft until DH-017 is designed.

#### Open questions

Resolved:

- [x] Keep this optional bed reassembly stretch in the alpha as Draft, or drop it together with DH-017? Resolved 19 December 2026 (America/Vancouver): cut it from this version together with DH-017.

```gherkin
Feature: DH-018 Put the bed back together

  Scenario: Build the bed
    Given all four parts are in one room
    When I tap Build bed, which appears beside them
    Then the parts join into one bed standing in that room

  Scenario: Parts missing
    Given only some of the parts are in the room
    When I look at the room
    Then no Build bed button appears
    And a hint names the missing parts
```

---

## F-03.05 - Furniture art

2D illustrated furniture for the 12 catalog pieces at 256 px/unit. This is furniture look-and-feel, separate from doll and clothing art (DH-040) and room background art (DH-042). Stand-alone relative to those two stories.

### DH-047 - 2D illustrated furniture for all 12 items (256 px/unit)

| | |
|---|---|
| **As a** | child |
| **I want** | to see drawings of the furniture I place, and to colour them |
| **So that** | my house looks like a toy home I can decorate |

**Parent:** F-03.05 · **Priority:** Could · **State:** Done · **Estimate:** 5 · **Depends on:** DH-046, DH-012, DH-013, DH-015

Andrew asked to build this on 18 December 2026 (America/Vancouver). Estimate 5. Unfunded. Not counted in the locked 96-run baseline or in the 50-run Gray box prototype done milestone. Stand-alone relative to DH-040 and DH-042: this story does not depend on them. The art standard moved from 32 px/unit pixel art to 256 px/unit smooth illustrated 2D on 18 December 2026. This story also folds in the small config switch that DH-046 left at 32: `PIXELS_PER_UNIT` from 32 to 256, `pixelArt: false`, `roundPixels: false`, and smooth `<img>` tray thumbnails. No separate prep story is needed.

**Estimate reason:** Medium-high ambiguity on two-layer tint and missing-art fallback, many systems (world scale, Phaser loading, tray thumbnails, placement, drag, tint, save), illustrated furniture is new to this codebase, look depends on native 256 PPU placement, and smoke plus unit checks cover the files while the tablet playtest covers the look.

DH-047 moved to Testing on 18 December 2026 (America/Vancouver). The world uses 256 pixels per world unit. pixelArt and roundPixels are off. The tray shows smooth pictures of the 12 catalog pieces. Placed and dragged pieces use the illustrated art at native size, feet on the floor line. A swatch multiplies onto the tint mask so wood and metal keep their material. A missing PNG falls back to the grey-box rectangle. The rug keeps the current catalog hitbox. The HUD lock button keeps the previous screen-pixel padlock drawing. Unfunded.

Close-out 19 December 2026 (America/Vancouver): Done. Playtest result (pass) on the Android tablet: Andrew tested for 10 minutes. Thumbnails look good, chair placement works, colouring changes and tinting work, and the HUD padlock icon issue found during testing was fixed in the extra follow-up round (`4ad16cbbb`). Reported by Andrew Rose in Grok Bot chat, Dec 19, 2026, 12:41 PM PT. Actual runs 2, rework 1, gap -3. Estimate 5 vs actual 2 returns 3 runs. That returned run count was never taken from the bank, so spendable stays 41. Reserve stays 8. Banked stays 52. The frozen estimate stays 5. Unfunded. Not counted in the locked 96. Cycle time ~12.7 hours.

**Note:** Covers all 12 catalog items in `src/data/items.json`: `bed`, `table`, `chair`, `sofa`, `lamp`, `bookshelf`, `stove`, `fridge`, `rug`, `plant`, `wardrobe`, `desk`. Art authoring: Grok Bot generates all 12 furniture PNG pairs (`public/assets/furniture/<id>.png` plus `public/assets/furniture/<id>-tint.png`, following `docs/04-art-standard.md`: exact W x H canvases at 256 PPU, bottom-center `(0.5, 1.0)` anchor with zero transparent bottom rows, clean anti-aliased transparent PNGs, warm dark-brown illustrated outlines, and seat cushion tops aligned to 140 px for `chair` and `sofa` and 151 px for `bed`) and commits them to the branch. World scale and rendering: change `PIXELS_PER_UNIT` from 32 to 256, retune the matching runtime pixel clamps, set `pixelArt: false` and `roundPixels: false` in `src/main.ts`, and keep grey-box play working at the new scale. Phaser loading and rendering: add `preload()` in `StageScene` to load all 12 furniture sprites and tint masks from `public/assets/furniture/`, with graceful fallback to the existing grey-box rectangle if any PNG is missing. Render placed pieces (`paintAllStanding`, keeping `furniture-<id>` naming and depth 4) and dragged carry ghosts (`syncCarryGraphics`, depth 12) at native 256 PPU size, with no per-sprite scaling. Untinted pieces show their natural art colours. When the player selects one of the 8 swatches (`tintSelected`), multiply the swatch onto `<id>-tint.png` over the fixed base layer so wood, metal and outlines keep their natural material. Keep the current rug hitbox as-is. Furniture tray (`src/furniture/trayView.ts`): replace the coloured CSS blocks with smooth `<img>` thumbnails showing each piece's actual art, with no `image-rendering: pixelated` CSS, and update the matching checks in `tests/smoke/furniture.spec.ts` while keeping `readPieces` colour reporting and `npm test` plus `npm run smoke` green. Unfunded. A change-controlled addition outside the locked 96, not funded from banked runs, and not in the 20-story Gray box prototype done milestone.

```gherkin
Feature: DH-047 2D illustrated furniture for all 12 items (256 px/unit)

  Scenario: World scale and smooth rendering
    Given the house is on screen
    When I look at the Phaser world and src/main.ts
    Then the world uses 256 pixels per world unit
    And pixelArt is false
    And roundPixels is false

  Scenario: Tray shows the real art
    Given the house is on screen
    When I tap the furniture button (at least 64 CSS px)
    Then the tray shows 12 pieces from src/data/items.json
    And each piece is a smooth illustrated picture of that furniture, not a coloured CSS block
    And the tray thumbnails do not use image-rendering: pixelated
    And every piece is at least 64 CSS px across

  Scenario: Place a piece and see its art
    Given I have tapped a piece in the tray
    When I tap an empty floor spot in a room
    Then the piece stands on that room's floor as a drawing at native 256 PPU size
    And it is not scaled on its own to fit the room
    And its feet sit on the floor line

  Scenario: All 12 catalog pieces
    Given src/data/items.json lists bed, table, chair, sofa, lamp, bookshelf, stove, fridge, rug, plant, wardrobe and desk
    When I place each of those pieces
    Then each one shows its own drawing from public/assets/furniture/

  Scenario: Untinted natural colours
    Given a piece is standing in a room and I have not chosen a swatch
    When I look at that piece
    Then it shows its natural art colours

  Scenario: Tint keeps wood and metal
    Given the pop-up for a piece is open
    When I tap one of the eight colour swatches
    Then the tintable parts of that piece take the swatch colour
    And wood, metal and outlines keep their natural material
    And its shape stays the same

  Scenario: Drag still carries the drawing
    Given a piece is standing in a room
    When I press on it and drag
    Then the carry ghost follows my finger as that piece's drawing
    And the view does not scroll

  Scenario: Missing art falls back
    Given a furniture PNG is missing from public/assets/furniture/
    When I open the tray or place that piece
    Then that piece still shows the existing grey-box rectangle
    And the game still runs

  Scenario: Rug hitbox stays as it is
    Given a rug is standing in a room
    When I tap or drag the rug
    Then the rug still uses the current hitbox
    And I can still select it, move it and put it away

  Scenario: Checks stay green
    Given the furniture art is in the game
    When I run npm test and npm run smoke
    Then both commands pass
    And readPieces still reports each piece's colour
```

---
