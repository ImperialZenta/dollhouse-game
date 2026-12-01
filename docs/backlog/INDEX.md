# Backlog index

The registry agents traverse to find epics, features and stories. One row per item. Any status change updates the story in its epic file and this table in the same PR.

Limits: In Progress 1 · Testing 2. Pull rule: take the first Ready story in table order whose Depends on stories are all Done, and that is not blocked by a pending Foundational decision (FD-05 does not block).

Draft: 7 · Ready: 19 · In Progress: 0 · Testing: 0 · Done: 14 · Estimated runs: 96

Change-controlled additions (not in the 96-run baseline): Tranche 1 adds 13 funded runs (DH-035, DH-036, DH-037) and is complete (4 runs used, 9 returned). Tranche 2 holds 9 runs unfunded (DH-038, DH-039, DH-040) and stays Draft until Andrew's value review of tranche 1.

Running total (DH-001 to DH-010 and DH-034): 34 runs estimated, 11 actual, $64.23 list, 175 minutes of Andrew's time.

Added stories (DH-035, DH-036 and DH-037, wardrobe tranche 1, outside that baseline): 13 runs estimated, 4 actual, $17.28 list, 25 minutes of Andrew's time.

Combined (baseline plus added stories): 47 runs estimated, 15 actual, $81.51 list, 200 minutes of Andrew's time.

## Foundational decisions

Resolved 2026-11-28 (America/Vancouver). Story-specific questions live on the stories themselves, not here. If a new foundational decision is added later, it must be resolved before the stories it touches move to In Progress, unless it says it does not block.

### FD-01 — Save timing

**Status:** Resolved 2026-11-28 (America/Vancouver)

Saving is currently DH-028, late in the build. Until then every reload starts fresh. Should a basic save or persistence layer come earlier?

**Decision:** Keep saving late at DH-028. Until then every reload starts fresh. DH-028 may need to retrofit saving across earlier stories.

Touches: DH-010, DH-028, DH-029, DH-030

### FD-02 — Room structure

**Status:** Resolved 2026-11-28 (America/Vancouver)

Start with three rooms (Living room and Kitchen downstairs, Bedroom upstairs) plus one dimmed empty slot that the fame upgrade unlocks as the fourth (the Reading Nook). Is that the right shape?

**Decision:** Yes: three playable rooms plus a dimmed, locked fourth slot for the Reading Nook. The DH-002 layout must account for that locked slot from the start.

Touches: DH-002, DH-027

### FD-03 — Fame economy numbers

**Status:** Resolved 2026-11-28 (America/Vancouver)

First-pass numbers: 5 fame per liked piece a visitor used, 1 fame for a quiet visit, and 30 fame to buy the Reading Nook. Are these fine to start with?

**Decision:** Put the values in one tunable config file, src/data/fame.json, with defaults of 5 per liked piece, 1 per quiet visit, and 30 for the Reading Nook. Acceptance criteria reference the config. The first fame story, DH-019, creates the file.

Touches: DH-019, DH-024, DH-025, DH-026, DH-027

### FD-04 — Baseline set

**Status:** Resolved 2026-11-28 (America/Vancouver)

The estimation baseline is planned as the first two or three bare-AGENTS.md stories: DH-001, DH-002 and DH-003. Should pinch-zoom (DH-004) be added as a fourth baseline story?

**Decision:** The bare baseline is DH-001 to DH-004, including pinch-zoom, about 10 estimated runs. Verification skills and hooks come after these four.

Touches: DH-001, DH-002, DH-003, DH-004

### FD-05 — Pre-fill TRACKING.md at commit

**Status:** Resolved 2026-11-28 (America/Vancouver)

When the backlog files are first committed, should TRACKING.md be pre-filled with a row for every Ready story, with the estimates frozen at that moment?

**Decision:** Yes. Pre-fill TRACKING.md with a row for every Ready story at commit, with the estimate frozen then.

Touches: TRACKING.md and every story that is Ready at commit


## E-01 — The Dollhouse Stage ([file](E-01-dollhouse-stage.md))

Render the dollhouse so the stage is set and players can explore it.

| ID | Title | Parent | Pri | State | Est | Depends on |
|---|---|---|---|---|---|---|
| **F-01.01** | **House frame and setting** | E-01 | | | 4 | |
| DH-001 | Open the game on the tablet | F-01.01 | Must | Done | 2 | none |
| DH-002 | See the two-level cutaway house | F-01.01 | Must | Done | 2 | DH-001 |
| **F-01.02** | **Zoom and room focus** | E-01 | | | 9 | |
| DH-003 | Scroll around the dollhouse | F-01.02 | Must | Done | 3 | DH-002 |
| DH-004 | Pinch to zoom in and out | F-01.02 | Must | Done | 3 | DH-003 |
| DH-005 | Hold a room in frame | F-01.02 | Must | Done | 3 | DH-003, DH-004 |
| **F-01.03** | **Sideways tablet play** | E-01 | | | 3 | |
| DH-006 | Play sideways in fullscreen | F-01.03 | Must | Done | 3 | DH-001 |
| **F-01.04** | **Committed checks** | E-01 | | | 5 | |
| DH-034 | Committed test harness (unit + touch smoke) | F-01.04 | Must | Done | 5 | DH-005 |

## E-02 — The Player’s Doll ([file](E-02-players-doll.md))

Give the child a doll of their own who walks wherever they tap.

| ID | Title | Parent | Pri | State | Est | Depends on |
|---|---|---|---|---|---|---|
| **F-02.01** | **Doll in the house** | E-02 | | | 2 | |
| DH-007 | See my doll standing in the house | F-02.01 | Must | Done | 2 | DH-002 |
| **F-02.02** | **Tap to walk** | E-02 | | | 8 | |
| DH-008 | Tap a spot and my doll walks there | F-02.02 | Must | Done | 3 | DH-007, DH-003 |
| DH-009 | Walk up and down between levels | F-02.02 | Must | Done | 5 | DH-008 |
| **F-02.03** | **Design my doll** | E-02 | | | 3 | |
| DH-010 | Design my doll | F-02.03 | Must | Done | 3 | DH-007 |
| **F-02.04** | **Doll wardrobe** | E-02 | | | 22 | |
| DH-035 | Layered doll slots | F-02.04 | Should | Done | 5 | DH-010, DH-009 |
| DH-036 | Collection grid per slot | F-02.04 | Should | Done | 3 | DH-035 |
| DH-037 | Dye channels per piece | F-02.04 | Should | Done | 5 | DH-036 |
| DH-038 | Save my look | F-02.04 | Should | Draft | 3 | DH-028, DH-037 |
| DH-039 | Outfit tabs and randomize | F-02.04 | Could | Draft | 3 | DH-038 |
| DH-040 | Real art after layers are frozen | F-02.04 | Could | Draft | 3 | DH-035, DH-037, DH-038 |

F-02.04 is a change-controlled addition. Its 22 runs are not part of the locked 96-run baseline. Tranche 1 (DH-035, DH-036, DH-037) is 13 funded runs and is complete: 4 runs used, 9 returned. Tranche 2 (DH-038, DH-039, DH-040) is 9 runs, approved and not funded, and stays Draft until Andrew's value review of tranche 1.

## E-03 — Furnishing the Home ([file](E-03-furnishing-the-home.md))

Let the child arrange and recolour furniture so the house feels like theirs.

| ID | Title | Parent | Pri | State | Est | Depends on |
|---|---|---|---|---|---|---|
| **F-03.01** | **Placing furniture** | E-03 | | | 11 | |
| DH-011 | Browse furniture in a tray | F-03.01 | Must | Ready | 3 | DH-002 |
| DH-012 | Place furniture in a room | F-03.01 | Must | Draft | 3 | DH-011, DH-003 |
| DH-013 | Move a piece of furniture | F-03.01 | Must | Ready | 3 | DH-012 |
| DH-014 | Put furniture away | F-03.01 | Must | Ready | 2 | DH-012 |
| **F-03.02** | **Colour tint** | E-03 | | | 2 | |
| DH-015 | Change a piece’s colour | F-03.02 | Must | Ready | 2 | DH-014 |
| **F-03.03** | **Free role-play** | E-03 | | | 3 | |
| DH-016 | My doll sits on furniture | F-03.03 | Should | Ready | 3 | DH-008, DH-014 |
| **F-03.04** | **Take a bed apart (stretch)** | E-03 | | | 8 | |
| DH-017 | Take the bed apart | F-03.04 | Could | Draft | 5 | DH-012 |
| DH-018 | Put the bed back together | F-03.04 | Could | Draft | 3 | DH-013, DH-017 |

## E-04 — Visitors and Fame ([file](E-04-visitors-and-fame.md))

Visiting dolls with tastes make the child’s furnishing choices matter, and pay out fame.

| ID | Title | Parent | Pri | State | Est | Depends on |
|---|---|---|---|---|---|---|
| **F-04.01** | **Fame bar** | E-04 | | | 2 | |
| DH-019 | See my fame | F-04.01 | Must | Ready | 2 | DH-002 |
| **F-04.02** | **Visiting dolls** | E-04 | | | 13 | |
| DH-020 | A visitor arrives at the front door | F-04.02 | Must | Draft | 3 | DH-009 |
| DH-021 | A visitor goes to the things they like | F-04.02 | Must | Ready | 5 | DH-020, DH-012 |
| DH-022 | A visitor shows how the visit feels | F-04.02 | Must | Ready | 3 | DH-021 |
| DH-023 | A visitor says goodbye and leaves | F-04.02 | Must | Ready | 2 | DH-022 |
| **F-04.03** | **Earning fame** | E-04 | | | 5 | |
| DH-024 | A happy visit earns fame | F-04.03 | Must | Ready | 3 | DH-023, DH-019 |
| DH-025 | A quiet visit is still a kind visit | F-04.03 | Should | Ready | 2 | DH-024 |

## E-05 — Growing the House ([file](E-05-growing-the-house.md))

Spend fame on a new room so the child sees progress in the house.

| ID | Title | Parent | Pri | State | Est | Depends on |
|---|---|---|---|---|---|---|
| **F-05.01** | **Spend fame on a room** | E-05 | | | 7 | |
| DH-026 | See what fame can buy | F-05.01 | Must | Ready | 2 | DH-019 |
| DH-027 | Add a new room with fame | F-05.01 | Must | Ready | 5 | DH-026, DH-024 |

## E-06 — Ready for the Playroom ([file](E-06-ready-for-the-playroom.md))

Save progress and make the alpha safe and simple to hand to a child.

| ID | Title | Parent | Pri | State | Est | Depends on |
|---|---|---|---|---|---|---|
| **F-06.01** | **Saved progress** | E-06 | | | 7 | |
| DH-028 | Progress saves on this tablet | F-06.01 | Must | Ready | 3 | DH-013, DH-015, DH-027 |
| DH-029 | Pick up where I left off | F-06.01 | Must | Ready | 2 | DH-028 |
| DH-030 | Start a new house | F-06.01 | Should | Ready | 2 | DH-028 |
| **F-06.02** | **Playtest readiness** | E-06 | | | 4 | |
| DH-031 | Comfortable for small fingers | F-06.02 | Should | Ready | 2 | DH-027, DH-030 |
| DH-032 | Private by design | F-06.02 | Must | Ready | 1 | DH-001 |
| DH-033 | Rebuild from a clean install | F-06.02 | Must | Ready | 1 | DH-031, DH-032 |

## Later (names only, not in the alpha)

- Secondhand houses, parts and repair
- Wardrobe and outfit synergy. The first slice is now F-02.04 Doll wardrobe.
- Doll party, doll shelf and skills
- Adventures and rehoming
- Stories in old houses (notes and found dolls)
- Optional errands
- Crafted goods market and second currency
- Monetization (fame cap, full unlock, parent gate, packs)
- Art direction, animation, music and sound
- App store packaging and Steam port
- Accounts, online features and analytics
