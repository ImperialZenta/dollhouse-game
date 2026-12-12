# E-02 — The Player’s Doll

Give the child a doll of their own who walks wherever they tap.

Back to [INDEX](INDEX.md) · [CONVENTIONS](CONVENTIONS.md)

## F-02.01 — Doll in the house

A doll stands in the house.

### DH-007 — See my doll standing in the house

| | |
|---|---|
| **As a** | child |
| **I want** | to see my doll standing in a room |
| **So that** | the house feels lived in and I know who I am playing |

**Parent:** F-02.01 · **Priority:** Must · **State:** Done · **Estimate:** 2 · **Depends on:** DH-002

**Estimate reason:** Low ambiguity, simple sprites on the existing scene, little feel, partly checkable by screenshot.

```gherkin
Feature: DH-007 See my doll standing in the house

  Scenario: A doll in the living room
    Given the house is on screen
    When the game starts
    Then one grey-box doll with a head, body and dress shape stands in the Living room
    And its feet rest on the floor line
    And it is about a third of the room height

  Scenario: It scales with the house
    Given the doll is on screen
    When I zoom in and out
    Then the doll scales with the house and keeps standing on the floor

  Scenario: It looks alive
    Given the doll is standing still
    When I watch for a few seconds
    Then it has a gentle idle movement
    And no hunger or other meters appear
```

---

## F-02.02 — Tap to walk

Tap a spot and the doll walks there, including between levels.

### DH-008 — Tap a spot and my doll walks there

| | |
|---|---|
| **As a** | child |
| **I want** | to tap a spot on the floor and watch my doll walk there |
| **So that** | I can tell stories by moving her around the house |

**Parent:** F-02.02 · **Priority:** Must · **State:** Done · **Estimate:** 3 · **Depends on:** DH-007, DH-003

**Estimate reason:** Low ambiguity, input plus movement, medium novelty, walking has to feel calm and right, path maths is unit-testable.

```gherkin
Feature: DH-008 Tap a spot and my doll walks there

  Scenario: Walk to a spot
    Given the doll is in the Living room
    When I tap a floor spot in the same room
    Then the doll turns toward the spot
    And she walks smoothly and stops on the spot
    And crossing a room takes about two to three seconds

  Scenario: Walk through to the next room on the same level
    Given the doll is in the Living room
    When I tap a floor spot in the Kitchen
    Then she walks through the doorway into the Kitchen and stops on the spot

  Scenario: Change my mind
    Given the doll is walking
    When I tap a different spot
    Then she changes direction smoothly with no jump

  Scenario: Taps that do not count
    Given the doll is standing
    When I tap a wall, a ceiling, or outside the house
    Then she does not move and no error appears

  Scenario: Scrolling is not walking
    Given the house is wider than the screen
    When I drag to scroll
    Then the doll does not start walking
```

---

### DH-009 — Walk up and down between levels

| | |
|---|---|
| **As a** | child |
| **I want** | my doll to climb the stairs when I tap a room on another level |
| **So that** | she can visit every room in the house |

**Parent:** F-02.02 · **Priority:** Must · **State:** Done · **Estimate:** 5 · **Depends on:** DH-008

**Estimate reason:** Medium ambiguity, four systems (levels, path graph, animation, input), a new kind of pathing, feel-heavy; the path graph is unit-testable.

**Note:** Decided after the DH-008 playtest (29 November 2026, America/Vancouver). The house has exactly one stairway, drawn in the Living room and connecting up to the Bedroom. It is the stairs connector in src/data/rooms.json. No other room has a stairway. Known test gap: to get CI green, commits 201fb4d and b31288a removed the jump check and loosened the lower-landing check, so the stairs smoke test no longer tightly guards mid-stair retarget. That behavior was verified by hand on the tablet.

```gherkin
Feature: DH-009 Walk up and down between levels

  Scenario: Go upstairs
    Given the doll is in the Living room
    When I tap a floor spot in the Bedroom upstairs
    Then she walks to the stairs, climbs them smoothly, and walks to the spot

  Scenario: Go downstairs
    Given the doll is upstairs
    When I tap a floor spot in the Kitchen downstairs
    Then she walks to the stairs, descends, and walks to the spot

  Scenario: Change my mind on the stairs
    Given the doll is on the stairs
    When I tap a spot on the other level
    Then she carries on to the nearest end of the stairs and then heads there
    And she never floats through a floor or a wall

  Scenario: One stairway in the Living room
    Given the house is on screen
    Then exactly one stairway is drawn, in the Living room, connecting up to the Bedroom on the upper level
    And it is visibly drawn so a child can see how the doll gets upstairs
    And it is just slightly wider than the doll
    And it does not take up or change the space of any room that has not been placed yet
```

---

## F-02.03 — Design my doll

A very simple doll maker.

### DH-010 — Design my doll

| | |
|---|---|
| **As a** | child |
| **I want** | to choose a few looks for my doll when the game starts |
| **So that** | she is really mine |

**Parent:** F-02.03 · **Priority:** Must · **State:** Done · **Estimate:** 3 · **Depends on:** DH-007

**Estimate reason:** Medium ambiguity (which options), a new screen with big touch targets, low novelty, medium feel, hard to check automatically.

**Note:** The screen appears on every start until DH-028 and DH-029 save the doll. Saving stays late at DH-028 (FD-01); until then every reload starts fresh. Playtest (29 November 2026, America/Vancouver): on the Android tablet the game opened to a doll maker and Andrew chose dress and hair colours. It works as a very simple character configurator. The wardrobe expansion is F-02.04 (DH-035 to DH-040), and it is not part of DH-010.

#### Open questions

- [ ] Are three skin tones, four hair colours and four dress colours enough for a first pass? Default if unanswered: yes, use those counts. They are easy to change later in data.

```gherkin
Feature: DH-010 Design my doll

  Scenario: The doll maker
    Given a new game is starting
    When the game loads
    Then I see a Make your doll screen with my doll and three rows of colour buttons for skin, hair and dress
    And every button is at least 64 CSS px
    And one choice in each row is already selected

  Scenario: Choose looks
    Given the doll maker is showing
    When I tap a colour button
    Then the doll picture changes straight away
    And the chosen button shows it is selected

  Scenario: Finish
    Given I have chosen looks
    When I tap the big Done button
    Then the screen closes and the house appears
    And my doll stands in the Living room wearing my choices
```

---

## F-02.04 - Doll wardrobe

A kid-scaled wardrobe: separate slots, a collection grid, dyes, a saved look, and later real doll and clothing art. Room wall and background art is DH-042, not this feature.

Approved in two tranches. Reported by Andrew Rose in Grok Bot chat, Nov 29, 2026, 10:09 PM PT. Tranche 1 (DH-035, DH-036, DH-037) was funded from banked runs and is complete (30 November 2026): 4 runs used, 9 returned. Tranche 2 (DH-038, DH-039, DH-040) was approved and not funded. Value review result, decided by Andrew Rose in Grok Bot chat, Nov 30, 2026, 7:05 PM PT: not funded. The Gray box prototype done milestone is complete (11 December 2026, America/Vancouver), so the post-milestone deferral gate is lifted. Tranche 2 stays Draft and unfunded until Andrew decides.

### DH-035 - Layered doll slots

| | |
|---|---|
| **As a** | child |
| **I want** | my doll to be made of separate parts I can change one at a time |
| **So that** | I can mix a hairstyle with a top, a dress and shoes |

**Parent:** F-02.04 · **Priority:** Should · **State:** Done · **Estimate:** 5 · **Depends on:** DH-010, DH-009

**Funding:** Tranche 1 (funded Nov 29, 2026)

**Estimate reason:** Medium ambiguity on the slot set, touches figure, paint, walk, climb and the maker preview, new layering model, feel-heavy (layers must stay aligned), partly unit-testable.

**Note:** Placeholder shapes only. Skin stays a body colour, not a slot. Walking and climbing must keep working with the layers locked together. Playtest (30 November 2026, America/Vancouver): on the Android tablet the layered doll looked like one doll. She moved up and down the stairs (Andrew calls it the ladder) and all the layer components stayed on the doll. The first playtest found a redundant Tap to play box, fixed in run 2. Reported by Andrew Rose in Grok Bot chat, Nov 30, 2026, 2:34 PM PT. Run count corrected by Andrew Rose in Grok Bot chat, Nov 30, 2026, 2:42 PM PT.

#### Open questions

- [x] Are the five slots Hair, Top, Dress, Shoes and Accessory the right first set, or should Hair be Headgear and Dress be Dress or legs? Default if unanswered: use Hair, Top, Dress, Shoes and Accessory. Default accepted.

```gherkin
Feature: DH-035 Layered doll slots

  Scenario: The doll is drawn in layers
    Given I have finished the doll maker
    When my doll stands in the Living room
    Then she is drawn as separate layers for hair, top, dress, shoes and accessory, plus a body and face
    And each clothing layer is a simple placeholder shape
    And the layers line up so she still looks like one doll

  Scenario: Walking keeps the layers together
    Given the doll is in the Living room
    When I tap a floor spot and she walks there
    Then every layer moves with her
    And no layer lags, jumps or comes apart

  Scenario: Climbing keeps the layers together
    Given the doll is in the Living room
    When I tap a floor spot in the Bedroom and she climbs the stairs
    Then every layer stays aligned on the way up and after she stops

  Scenario: The maker preview uses the same layers
    Given the Make your doll screen is showing
    When I look at the preview
    Then it is the same layered doll I will see in the house
```

---

### DH-036 - Collection grid per slot

| | |
|---|---|
| **As a** | child |
| **I want** | to pick a piece from a few choices in each part of my doll's outfit |
| **So that** | I can mix and match without a long list |

**Parent:** F-02.04 · **Priority:** Should · **State:** Done · **Estimate:** 3 · **Depends on:** DH-035

**Funding:** Tranche 1 (funded Nov 29, 2026)

**Estimate reason:** Low to medium ambiguity, mainly maker UI plus data in the style of looks.json, familiar pattern, medium feel (64 CSS px tiles, few choices), hard to check automatically.

**Note:** Two or three placeholder pieces per slot, defined in data (extend or replace looks.json). One slot's grid is on screen at a time. Skin colour stays as it is in DH-010. Playtest (30 November 2026, America/Vancouver): on the Android tablet Andrew dressed the doll using the per-slot collection grids, then walked her around the house and up and down the stairs; everything worked as expected. Reported by Andrew Rose in Grok Bot chat, Nov 30, 2026, 4:44 PM PT.

```gherkin
Feature: DH-036 Collection grid per slot

  Scenario: Open a slot's collection
    Given the doll maker is showing
    When I tap one slot, such as Dress
    Then I see a grid of two or three placeholder pieces for that slot
    And every tile is at least 64 CSS px
    And one piece is already selected

  Scenario: Choose a piece
    Given a slot's grid is showing
    When I tap a different piece
    Then the doll preview changes that layer straight away
    And the other layers stay as they are
    And the tile I picked looks selected

  Scenario: Switch slots
    Given the Dress grid is showing
    When I tap Shoes
    Then the Dress grid is replaced by the Shoes grid
    And my Dress choice is kept

  Scenario: Finish
    Given I have picked a piece in at least one slot
    When I tap Done
    Then the house appears and my doll wears those pieces in the Living room
```

---

### DH-037 - Dye channels per piece

| | |
|---|---|
| **As a** | child |
| **I want** | to recolour parts of a piece I picked |
| **So that** | two dolls can wear the same dress in different colours |

**Parent:** F-02.04 · **Priority:** Should · **State:** Done · **Estimate:** 5 · **Depends on:** DH-036

**Funding:** Tranche 1 (funded Nov 29, 2026)

**Estimate reason:** Medium ambiguity (how many channels, and how a child picks them), touches paint, piece data and the maker, new to this codebase (regions, not a flat tint like DH-015), feel-heavy, hard to check automatically.

**Note:** This is not a second copy of DH-015. Each wardrobe piece has one or two named dye areas in data. The single dress-colour row in DH-010 moves into this. Skin stays a separate colour row, not a dye channel. Playtest (30 November 2026, America/Vancouver): on the Android tablet each dye swatch recoloured only its area; dye stayed on a piece when switching to another dress and back, and when switching to Shoes and back; the Living room doll wore the same pieces and colours as the preview. Reported by Andrew Rose in Grok Bot chat, Nov 30, 2026, 5:37 PM PT.

#### Open questions

- [x] How many dye channels should a piece have in the first pass? Default if unanswered: one or two named areas per piece, for example a dress bodice and hem. Default accepted.

```gherkin
Feature: DH-037 Dye channels per piece

  Scenario: Recolour a piece
    Given I have selected a dress in the maker
    When I tap a dye colour for one of its areas
    Then only that area of the dress changes
    And the other area, if it has one, keeps its colour
    And every dye button is at least 64 CSS px

  Scenario: Dye stays with the piece
    Given I have dyed a dress
    When I switch to another dress and back
    Then the first dress still has the colours I picked

  Scenario: The house doll matches
    Given I have dyed my pieces and tapped Done
    When my doll stands in the Living room
    Then she wears the same pieces and colours as the preview
```

---

### DH-038 - Save my look

| | |
|---|---|
| **As a** | child |
| **I want** | my outfit to be there when I come back |
| **So that** | I do not have to make my doll again |

**Parent:** F-02.04 · **Priority:** Should · **State:** Draft · **Estimate:** 3 · **Depends on:** DH-028, DH-037

**Funding:** Tranche 2 - approved, not funded. Value review result: not funded.

The Gray box prototype done milestone is complete (11 December 2026, America/Vancouver), so the post-milestone deferral gate is lifted. State stays Draft. Tranche 2, not funded until Andrew decides. It waits for hi-fi doll, clothing and house. Decided by Andrew Rose in Grok Bot chat, Nov 30, 2026, 7:05 PM PT.

**Estimate reason:** Low ambiguity if it only extends DH-028, but the payload grows and an upgrade from the DH-010 colour save is needed, low feel, the record is unit-testable.

**Note:** Do not add a second store. DH-028 already saves my doll's looks in one browser-storage record, and DH-029 already restores looks and skips the maker. This story only widens that looks field from the DH-010 colours (skin, hair, dress) to slots, pieces and dyes, and upgrades an older colour save so the game does not start fresh or crash. Outfit tabs are saved in DH-039. This story may later move to F-06.01 without changing its ID.

#### Open questions

- [ ] How does a child reopen the maker after the house is on screen and a look is saved? Default if unanswered: a single Change my doll button, at least 64 CSS px, opens the maker on the current look.

```gherkin
Feature: DH-038 Save my look

  Scenario: The existing save holds the wardrobe look
    Given DH-028 is saving on this tablet
    And I have chosen pieces and dyes and tapped Done
    When a change happens
    Then the same single save record stores my slots, pieces and dyes
    And no second store is created
    And nothing is sent off the tablet

  Scenario: Reload keeps the outfit
    Given my wardrobe look is in the save
    When I reload the page
    Then the Make your doll screen is not shown
    And my doll stands wearing the same pieces and colours

  Scenario: An older colour save still loads
    Given the save was written with the earlier skin, hair and dress colours
    When I open the game
    Then it upgrades that look into the slotted model without crashing
    And my doll is wearable, using default pieces tinted from those colours if needed

  Scenario: I can change my look later
    Given my look is saved and I am in the house
    When I tap the Change my doll button (at least 64 CSS px)
    Then the doll maker opens on my current look
    And the house stays as I left it when I tap Done
```

---

### DH-039 - Outfit tabs and randomize

| | |
|---|---|
| **As a** | child |
| **I want** | a few saved outfits and a surprise button |
| **So that** | I can switch looks quickly and try a new mix |

**Parent:** F-02.04 · **Priority:** Could · **State:** Draft · **Estimate:** 3 · **Depends on:** DH-038

**Funding:** Tranche 2 - approved, not funded. Value review result: not funded.

The Gray box prototype done milestone is complete (11 December 2026, America/Vancouver), so the post-milestone deferral gate is lifted. State stays Draft. Tranche 2, not funded until Andrew decides. Randomize is not a must-have. Decided by Andrew Rose in Grok Bot chat, Nov 30, 2026, 7:05 PM PT.

**Estimate reason:** Medium ambiguity (how many tabs, and what randomize covers), new maker controls plus a save field, medium feel, hard to check automatically.

**Note:** Kid-scaled: two or three outfit tabs, tiles at least 64 CSS px, one Randomize button. Randomize picks from the starter pieces and dyes, not a hidden catalogue.

#### Open questions

- [ ] How many outfit tabs in the first pass, and does Randomize change every slot or only the open slot? Default if unanswered: three tabs, and Randomize changes every slot.

```gherkin
Feature: DH-039 Outfit tabs and randomize

  Scenario: Switch outfit tabs
    Given I am in the doll maker with three outfit tabs
    And I have dressed tab 1
    When I tap tab 2, change a piece, then tap tab 1 again
    Then tab 1 still has the first outfit
    And every tab is at least 64 CSS px

  Scenario: Randomize
    Given the doll maker is showing
    When I tap Randomize
    Then each slot receives a starter piece and dye at random
    And I can go back to a tab I already liked, or pick pieces again

  Scenario: Tabs survive a reload
    Given I have filled two tabs and tapped Done
    When I reload and reopen the maker
    Then both tabs still have the outfits I saved
```

---

### DH-040 - Real doll and clothing art after layers are frozen

| | |
|---|---|
| **As a** | child |
| **I want** | my doll to wear real drawings once they are ready |
| **So that** | she looks like the character I imagined |

**Parent:** F-02.04 · **Priority:** Could · **State:** Draft · **Estimate:** 3 · **Depends on:** DH-035, DH-037, DH-038

**Funding:** Tranche 2 - approved, not funded. Value review result: not funded.

The Gray box prototype done milestone is complete (11 December 2026, America/Vancouver), so the post-milestone deferral gate is lifted. State stays Draft. Tranche 2, not funded until Andrew decides. Split decision: this half is doll and clothing art only. Room wall and background art is DH-042. Decided by Andrew Rose in Grok Bot chat, Nov 30, 2026, 7:05 PM PT.

**Estimate reason:** Medium ambiguity on the spec, mostly a folder convention and a drop-in proof, low code novelty once layers are frozen, feel comes later when art is reviewed, the pipeline is checkable with one swapped piece.

**Note:** Do not commission a full wardrobe in this story. Art starts only after layers, walk and climb (already Done), dye channels and save are settled, so drawings are made once. This story writes the slot, layer and dye spec, a folder convention beside the data files, and swaps one piece as a proof. It covers doll and clothing art only. High-fidelity room backgrounds are DH-042. A wider art pass stays in Later (Art direction, animation, music and sound). The Gray box prototype done milestone is complete, and this story stays Draft and unfunded until Andrew decides.

```gherkin
Feature: DH-040 Real doll and clothing art after layers are frozen

  Scenario: A spec for artists
    Given the layered slots, dye channels and save format are done
    When I open the art brief in the repo
    Then it names each slot, layer order, size, anchor and dye area
    And it says where to drop files so a piece can be added in data without code changes

  Scenario: One real piece drops in
    Given a single drawn piece is added in the agreed folder and listed in data
    When I open the doll maker and pick that piece
    Then it appears on the preview and on the doll in the house
    And its dye areas still recolour
    And walking and climbing still keep the layers together

  Scenario: Placeholders remain for the rest
    Given only one real piece has been added
    When I look at the other slots
    Then they still use placeholder shapes and the game still runs
```

---
