# Backlog index

The registry agents traverse to find epics, features and stories. One row per item. Any status change updates the story in its epic file and this table in the same PR.

Limits: In Progress 1 · Testing 2. Pull rule: take the first Ready story in table order whose Depends on stories are all Done, and that is not blocked by a pending Foundational decision (FD-05 does not block). The Gray box prototype done milestone is complete (11 December 2026, America/Vancouver), so the post-milestone deferral gate is lifted. Stories that were waiting on that gate stay Draft until Andrew funds them or moves them to Ready. DH-031, DH-017 and DH-018 are Cut and are not taken. Testing is not Done. Take exactly one story.

## Potential later version

Andrew Rose, 11 December 2026 (America/Vancouver), after DH-025 merged: the remaining open work is a potential later version. Furniture building can come later. He wants pick and place complete first, then UI and polishing passes once the core stories are done. Recorded by bc-c61ae6fc-5c80-5ce4-9e36-72a0ef1f3fa7 (https://cursor.com/agents/bc-c61ae6fc-5c80-5ce4-9e36-72a0ef1f3fa7). Rebased onto main after DH-031 was Cut and the Gray box prototype done milestone was already complete. This note leaves those as they are.

- Core now: pick and place. Those stories are already Done (browse DH-011, place DH-012, move DH-013, put away DH-014, snap DH-043, colour DH-015, sit DH-016). Do not reopen them.
- Cut from this version, furniture building: DH-017 Take the bed apart and DH-018 Put the bed back together. Andrew cut them to stay focused on art, dress-up, and shipping. They are inside the locked 96. Cutting them returns 8 runs to spendable, which goes from 41 to 49.
- Later version, show-only shops, still unestimated: DH-044 doll apparel and DH-045 furnishings and decoration. They stay parked as later-version Drafts. Not this version.
- UI and polishing: DH-053 Collapsible radial action menu (Done, estimate 3), DH-038 Save my look (Done, estimate 3, depends on DH-053), DH-039 Outfit tabs and randomize (Draft, depends on DH-052), DH-040 Real doll and clothing art (512 px/unit) (Done, estimate 5, after Andrew Rose approved the generated art on 19 December 2026, America/Vancouver), DH-042 Illustrated room backgrounds and house trim (256 px/unit) (Done, estimate 5, after Andrew Rose approved the v3 mock on 19 December 2026, America/Vancouver), DH-052 Full-screen paper-doll dress-up overlay (Draft, waits for DH-040 art). Swappable wallpaper styles (3-4 styles per room plus a picker UI) are deferred to a later story or pack. DH-031 stays Cut.
- DH-046 Fixed 32 px/unit world scale is Done and merged (estimate 5, unfunded, not counted in the 96).
- Illustrated furniture: DH-047 2D illustrated furniture for all 12 items (256 px/unit) is Done (estimate 5, unfunded, not counted in the 96).
- DH-048 Native app shell (Capacitor Android) is Testing, estimate 5, unfunded, not counted in the 96. iOS moves to a later story. DH-049 Pack and entitlement data model, DH-050 Kids Category Parental Gate and DH-051 In-App Purchases and Restore Purchases stay Draft placeholders, unestimated and unfunded.

Draft: 7 · Ready: 0 · In Progress: 0 · Testing: 2 · Done: 44 · Cut: 3 · Estimated runs: 96

Change-controlled additions (not in the 96-run baseline): Tranche 1 adds 13 funded runs (DH-035, DH-036, DH-037) and is complete (4 runs used, 9 returned). Tranche 2 (DH-038, DH-039, DH-040) was 9 runs at the value review, not funded. DH-038 is Done. DH-039 stays Draft. DH-040 is Done, estimate 5 after the Dec 19, 2026 rewrite, still unfunded, and is not counted in the 96. DH-056 is estimate 5, unfunded, Testing, and is not counted. DH-041 adds 1 funded run, taking spendable banked runs from 11 to 10; reserve stays 8. DH-042 is Done, estimate 5, unfunded, and is not counted. DH-054 is Done, estimate 2, unfunded, and is not counted. DH-055 is Done, estimate 3, unfunded, and is not counted. DH-052 is estimate 3, unfunded, and is not counted. DH-053 is estimate 3, unfunded, Done, and is not counted. DH-044 and DH-045 are unestimated, unfunded Drafts and are not counted. DH-046 is estimate 5, unfunded, Done, and is not counted in the 96. DH-047 is estimate 5, unfunded, Done, and is not counted. DH-048 is estimate 5, unfunded, Testing, and is not counted. DH-049, DH-050 and DH-051 are unestimated, unfunded Draft placeholders and are not counted. DH-043 adds 2 runs and is Done (1 actual against that estimate of 2). That estimate is new (6 December 2026, America/Vancouver) and is not frozen from the 96-run baseline. It was not funded from the bank, so its returned 1 run does not increase spendable. DH-046 adds 5 runs and is Done (1 actual against that estimate of 5). It was not funded from the bank, so its returned 4 runs do not increase spendable. TRACKING.md has spendable 49 and reserve 8 after cutting DH-017 and DH-018 (41 after cutting DH-031: 39 after the DH-025 close-out: 13 after the DH-012 close-out, plus 6 runs returned by DH-013, DH-014, DH-015 and DH-020, plus 4 runs returned by DH-021, plus 2 runs returned by DH-022, which is 23 plus 2; DH-023 returns 0 runs (estimate 2, actual 2) so spendable stays 25; DH-024 returns 2 runs (estimate 3, actual 1) so spendable goes from 25 to 27; DH-041 was funded from banked runs and returns 0 runs (estimate 1, actual 1) so spendable stays 27; DH-026 returns 1 run (estimate 2, actual 1) so spendable goes from 27 to 28; DH-027 returns 4 runs (estimate 5, actual 1) so spendable goes from 28 to 32; DH-028 returns 2 runs (estimate 3, actual 1) so spendable goes from 32 to 34; DH-029 returns 1 run (estimate 2, actual 1) so spendable goes from 34 to 35; DH-030 returns 1 run (estimate 2, actual 1) so spendable goes from 35 to 36; DH-032 returns 0 runs (estimate 1, actual 1) so spendable stays 36; DH-033 returns 0 runs (estimate 1, actual 1) so spendable stays 36; DH-016 returns 2 runs (estimate 3, actual 1) so spendable goes from 36 to 38; DH-025 returns 1 run (estimate 2, actual 1) so spendable goes from 38 to 39; cutting DH-031 returns 2 runs (estimate 2, cut, 0 actual) so spendable goes from 39 to 41; cutting DH-017 returns 5 runs (estimate 5, cut, 0 actual) so spendable goes from 41 to 46; cutting DH-018 returns 3 runs (estimate 3, cut, 0 actual) so spendable goes from 46 to 49). Reserve stays 8. The baseline stays 96. Banked on Done baseline stories stays 52 (86 - 34). Combined Done totals are 133 estimated, 56 actual, $770.14 list plus unknown for DH-046 and DH-047, 500 minutes. Story estimates in the tables sum to 159, plus DH-044, DH-045, DH-049, DH-050 and DH-051 unestimated: 96 locked baseline, 32 wardrobe (F-02.04, including DH-040 at 5, DH-052 at 3 and DH-056 at 5), 3 for DH-053, 1 for DH-041, 2 for DH-043, 5 for DH-046, 5 for DH-042, 5 for DH-047, 5 for DH-048, 2 for DH-054, 3 for DH-055.

Running total (DH-001 to DH-016, plus DH-019, DH-020, DH-021, DH-022, DH-023, DH-024, DH-025, DH-026, DH-027, DH-028, DH-029, DH-030, DH-032, DH-033 and DH-034): 86 runs estimated, 34 actual, $185.76 list, 375 minutes of Andrew's time. Cutting DH-031, DH-017 and DH-018 does not change this Done total. Banked on Done baseline stories stays 52 (86 - 34).

Added stories (DH-035, DH-036, DH-037, DH-043, DH-041, DH-046, DH-047, DH-053, DH-042, DH-040, DH-038, DH-054 and DH-055, outside that baseline): 47 runs estimated, 22 actual, $584.38 list plus unknown for DH-046 and DH-047, 125 minutes of Andrew's time.

Combined (baseline plus added stories): 133 runs estimated, 56 actual, $770.14 list plus unknown for DH-046 and DH-047, 500 minutes of Andrew's time. Cutting DH-031 does not change the locked 96. Its frozen estimate of 2 stays in the locked 96, and its 2 estimated runs return to spendable, which goes from 39 to 41. Cutting DH-017 and DH-018 also does not change the locked 96. Their estimates of 5 and 3 stay in the locked 96, and those 8 estimated runs return to spendable, which goes from 41 to 49. Reserve stays 8. DH-046 is outside that baseline, so its Done close-out adds 5 estimated, 1 actual and 10 minutes. DH-047 is outside that baseline, so its Done close-out adds 5 estimated, 2 actual and 10 minutes. DH-053 is outside that baseline, so its Done close-out adds 3 estimated, 1 actual and 5 minutes. DH-042 is outside that baseline, so its Done close-out adds 5 estimated, 7 actual and 20 minutes. DH-040 is outside that baseline, so its Done close-out adds 5 estimated, 1 actual and 10 minutes. DH-038 is outside that baseline, so its Done close-out adds 3 estimated, 1 actual and 5 minutes. DH-054 is outside that baseline, so its Done close-out adds 2 estimated, 1 actual and 25 minutes. DH-055 is outside that baseline, so its Done close-out adds 3 estimated, 2 actual and 5 minutes.

## Milestone: Gray box prototype done

**Status:** Complete / Reached on 11 December 2026 (America/Vancouver).

Decided by Andrew Rose in Grok Bot chat, Nov 30, 2026, 7:05 PM PT. Reached when Andrew Rose cut DH-031. Reported by Andrew Rose in Grok Bot chat, Dec 11, 2026, 8:01 PM PT.

The original list was 20 stories. DH-031 Comfortable for small fingers is Cut, not Done, because Andrew's daughter played the current gray box game without problems. The milestone is 19 of 19 built stories Done. DH-011 is the first, DH-019 is the second, DH-012 is the third, DH-013 is the fourth, DH-014 is the fifth, DH-015 is the sixth, DH-020 is the seventh, DH-021 is the eighth, DH-022 is the ninth, DH-023 is the tenth, DH-024 is the eleventh, DH-041 is the twelfth, DH-026 is the thirteenth, DH-027 is the fourteenth, DH-028 is the fifteenth, DH-029 is the sixteenth, DH-030 is the seventeenth, DH-032 is the eighteenth and DH-033 is the nineteenth. DH-043 is Done and is not one of these stories. Placement is tap to place, not drag from the tray. DH-013 drags a placed piece to move it. DH-014 puts a piece away with a tap and a Put away button. DH-017's drag line assumes pieces move by drag. Those estimates were not changed. High-fidelity art and look-and-feel stay Draft until Andrew funds them or moves them to Ready.

In scope (originally 20 stories, 50 estimated runs; DH-031 is Cut):

| ID | Title | Est |
|---|---|---|
| DH-011 | Browse furniture in a tray | 3 |
| DH-012 | Place furniture in a room | 3 |
| DH-013 | Move a piece of furniture | 3 |
| DH-014 | Put furniture away | 2 |
| DH-015 | Change a piece’s colour | 2 |
| DH-019 | See my fame | 2 |
| DH-041 | Dev-only fame editor | 1 |
| DH-020 | A visitor arrives at the front door | 3 |
| DH-021 | A visitor goes to the things they like | 5 |
| DH-022 | A visitor shows how the visit feels | 3 |
| DH-023 | A visitor says goodbye and leaves | 2 |
| DH-024 | A happy visit earns fame | 3 |
| DH-026 | See what fame can buy | 2 |
| DH-027 | Add a new room with fame | 5 |
| DH-028 | Progress saves on this tablet | 3 |
| DH-029 | Pick up where I left off | 2 |
| DH-030 | Start a new house | 2 |
| DH-031 | Comfortable for small fingers (Cut) | 2 |
| DH-032 | Private by design | 1 |
| DH-033 | Rebuild from a clean install | 1 |

The 50 estimated runs are 49 already inside the locked 96-run baseline, plus DH-041's 1 run funded from banked runs. DH-031's frozen estimate of 2 stays inside that 96. Cutting it (0 actual) returns those 2 runs to spendable. DH-012 (3) and DH-020 (3) were already inside that 96 while they were Draft. Moving them to Ready does not add runs and does not change the locked 96.

DH-031 is Cut, not Done. Andrew Rose decided not to do it because his daughter played the current gray box game without problems. Reported by Andrew Rose in Grok Bot chat, Dec 11, 2026, 8:01 PM PT. Actual runs 0, rework 0, Andrew's time 0 minutes, Cursor cost $0. The frozen estimate stays 2. Cutting it returns 2 runs to spendable, which goes from 39 to 41. Reserve stays 8. The baseline stays 96. Banked on Done baseline stories stays 52 (86 - 34). The baseline Done running total stays 86 estimated, 34 actual, $185.76 list, 375 minutes. Combined Done totals stay 102 estimated, 40 actual, $214.86 list, 410 minutes. Recorded by bc-59e470c4-9e60-5481-a7a2-0979c67330e8 (https://cursor.com/agents/bc-59e470c4-9e60-5481-a7a2-0979c67330e8) in https://github.com/ImperialZenta/dollhouse-game/pull/55.

The post-milestone deferral gate is lifted. Tranche 2 (DH-038, DH-039, DH-040) stays unfunded. DH-038 is Done after Andrew Rose's tablet playtest on 27 December 2026 (America/Vancouver). DH-040 is Done after Andrew Rose's tablet playtest on 27 December 2026 (America/Vancouver). DH-042 is Done after Andrew Rose's tablet playtest on 27 December 2026 (America/Vancouver). DH-052 is estimate 3, unfunded, and stays Draft until DH-040 art. DH-053 is estimate 3, Done, unfunded. DH-048 is estimate 5, Testing, unfunded. DH-044, DH-045, DH-049, DH-050 and DH-051 stay unestimated and unfunded until Andrew decides. DH-046 is estimate 5, unfunded, and Done after Andrew's tablet playtest on 18 December 2026 (America/Vancouver). DH-047 is estimate 5, unfunded, and Done after Andrew's tablet playtest on 19 December 2026 (America/Vancouver). Decided by Andrew Rose in Grok Bot chat, Dec 19, 2026 (America/Vancouver).

- DH-017 Take the bed apart (Cut). Inside the locked 96. Estimate 5. Actual runs 0. Cutting it returns 5 runs to spendable.
- DH-018 Put the bed back together (Cut). Inside the locked 96. Estimate 3. Actual runs 0. Cutting it returns 3 runs to spendable. Together with DH-017, spendable goes from 41 to 49.
- DH-053 Collapsible radial action menu (Done, estimate 3, not counted). Replaces the left-hand menu. Depends on DH-005, DH-011, DH-019, DH-026 and DH-030.
- DH-038 Save my look (Done, estimate 3, not counted). Dress up in the DH-053 radial menu. Depends on DH-028, DH-037 and DH-053. Tranche 2, not funded. Moved to Testing on 27 December 2026 (America/Vancouver) after CI passed on PR #70. Close-out 27 December 2026 (America/Vancouver): Done. Playtest result (pass): Passed, 5 minutes testing. Reported by Andrew Rose in Grok Bot chat, Dec 27, 2026, 7:39 PM PT. Playtest time: 5 minutes. Actual runs 1, rework 0, gap -2. Cursor cost: $18.54 list / $0.00 charged, excluding this close-out run. The frozen estimate stays 3.
- DH-039 Outfit tabs and randomize (Draft). Depends on DH-052. Three outfit tabs, and Randomize changes every slot. Tranche 2, not funded.
- DH-040 Real doll and clothing art (512 px/unit) (Done, estimate 5, not counted). Full illustrated starter doll and 15 wardrobe pieces. Depends on DH-047, DH-035 and DH-037. Tranche 2, not funded. Andrew Rose reviewed and approved the generated 512 px/unit doll and wardrobe art on 19 December 2026 (America/Vancouver) and moved DH-040 to Ready. Close-out 27 December 2026 (America/Vancouver): Done. Playtest result (pass): "Test OK (passed)." Reported by Andrew Rose in Grok Bot chat, Dec 27, 2026 5:26 PM PT. Playtest time: 10 minutes. Actual runs 1, rework 0, gap -4. Cursor cost: $22.96 list / $0.00 charged, excluding this close-out run. The frozen estimate stays 5.
- DH-056 Swap in approved 512 px/unit illustrated doll and starter wardrobe art (Testing, estimate 5, not counted). Replace the DH-040 placeholder doll and wardrobe shapes with the 34 approved 512 px/unit illustrated PNGs. Depends on DH-040. Unfunded. The 34 approved 512 px/unit PNGs landed in `public/assets/doll/` on branch `cursor/dh-056-art-prep` at commit `9e050dd`. Moved to Ready on 28 December 2026 (America/Vancouver). Estimate 5 frozen at Ready. Andrew approved the build at 8:57 PM PT (America/Vancouver). Moved to In Progress on 28 December 2026 (America/Vancouver). Moved to Testing on 28 December 2026 (America/Vancouver) after CI passed on PR #74. Visiting dolls must render clothing and shoes in front of the body layer.
- DH-042 Illustrated room backgrounds and house trim (256 px/unit) (Done, estimate 5, not counted). One illustrated interior per room, plus stairs, front door and house trim. Depends on DH-047. Swappable wallpaper styles are deferred to a later story or pack. Andrew Rose reviewed and approved the v3 room and house-trim mock on 19 December 2026 (America/Vancouver), noting that visual tweaks can come later, and moved DH-042 to Ready. Moved to In Progress on 19 December 2026 (America/Vancouver). Andrew asked to build DH-042. Moved to Testing on 19 December 2026 (America/Vancouver) after CI passed on PR #68. On 20 December 2026 (America/Vancouver) Andrew approved Option B interior doorways. On 26 December 2026 (America/Vancouver) Andrew approved the tall Option B seam mockup. On 27 December 2026 (America/Vancouver) Andrew playtested PR 68 and approved a doorway header rework. Close-out 27 December 2026 (America/Vancouver): Done. Playtest result (pass): "Test OK. The doors are showing better." Reported by Andrew Rose in Grok Bot chat, Dec 27, 2026 4:16 PM PT. Playtest time: 20 minutes overall across tests dialing in the look and feel of the foyer and doors.
- DH-054 Set back furniture and doll floor depth line (Done, estimate 2, not counted). Move the furniture and doll floor line back from the front lip to about 1/3 back from the front edge toward the back baseboard, consistent across rooms. Depends on DH-042. Unfunded. Andrew asked to build DH-054. Moved to In Progress on 27 December 2026 (America/Vancouver). Moved to Testing on 27 December 2026 (America/Vancouver) after PR #73 opened and own checks passed. Close-out 28 December 2026 (America/Vancouver): Done. Playtest result (pass): "DH-054 is working as intended". Reported by Andrew Rose in Grok Bot chat, Dec 28, 2026, 1:40 PM PT. Earlier pass report at 11:39 AM PT. Playtest time: 25 minutes, including the server-URL troubleshooting time. Actual runs 1, rework 0, gap -1. Cursor cost: $21.41 list / $0.00 charged, excluding this close-out run. The frozen estimate stays 2.
- DH-055 Foyer staircase visual art update (Done, estimate 3, not counted). Update the look of the central foyer staircase to Andrew's approved Option B from the Dec 27, 2026 mockups. Depends on DH-042. Unfunded. Moved to In Progress on 27 December 2026 (America/Vancouver). Andrew asked to build DH-055. Moved to Testing on 27 December 2026 (America/Vancouver) after CI passed on PR #72. Moved back to In Progress on 28 December 2026 (America/Vancouver) for the preview rework that removes the Upper Hall railing left of the stair top. Moved to Testing on 28 December 2026 (America/Vancouver) after CI passed on the railing rework. Close-out 28 December 2026 (America/Vancouver): Done. Playtest result (pass) on the Android tablet (origin/cursor/dh-055-foyer-staircase-d114, head b000e6f): "The stairway one is now complete. I tested it, took five minutes." Reported by Andrew Rose in Grok Bot chat, Dec 28, 2026, 4:02 PM PT. Playtest time: 5 minutes. Actual runs 2, rework 1, gap -1. Cursor cost: $65.54 list / $0.00 charged, excluding this close-out run. The frozen estimate stays 3.
- DH-052 Full-screen paper-doll dress-up overlay (Draft, estimate 3, not counted). Native 512 px/unit dress-up overlay. Depends on DH-040 and DH-038. Opens from Dress up in the radial menu. A Done button of at least 64 CSS px returns to the house. Waits for DH-040 art.
- DH-046 Fixed 32 px/unit world scale (Done, estimate 5, unfunded, not counted). Prep for pixel art: lock the Phaser world at 32 pixels per world unit. Andrew asked to build it on 18 December 2026 (America/Vancouver).
- DH-047 2D illustrated furniture for all 12 items (256 px/unit) (Done, estimate 5, unfunded, not counted). Furniture drawings for the 12 catalog pieces. Depends on DH-046. Stand-alone relative to DH-040 and DH-042. Andrew asked to build it on 18 December 2026 (America/Vancouver).
- DH-048 Native app shell (Capacitor Android) (Testing, estimate 5, not counted). Offline Capacitor Android build and a test APK. iOS moves to a later story.
- DH-049 Pack and entitlement data model (Draft, unestimated, not counted). High-level App Store placeholder.
- DH-050 Kids Category Parental Gate (Draft, unestimated, not counted). High-level App Store placeholder.
- DH-051 In-App Purchases and Restore Purchases (Draft, unestimated, not counted). High-level App Store placeholder.

DH-016 My doll sits on furniture was on the old deferral list (Ready). Sit poses are better redone with hi-fi doll art. Andrew asked to build it on 11 December 2026 (America/Vancouver), so that deferral was lifted for DH-016 only. It is Done.

DH-025 A quiet visit is still a kind visit was on the old deferral list (Ready). Emotional polish, better with hi-fi visitor art. Andrew asked to build it on 11 December 2026 (America/Vancouver), so that deferral was lifted for DH-025 only. It is Done.

Wardrobe tranche 2 (DH-038 to DH-040) value review result: not funded. DH-038 is Done after Andrew Rose's tablet playtest on 27 December 2026 (America/Vancouver). DH-039 stays Draft. DH-040 is Done after Andrew Rose's tablet playtest on 27 December 2026 (America/Vancouver).

## Foundational decisions

FD-01 to FD-05 were resolved 2026-11-28 (America/Vancouver). FD-06 was resolved 11 December 2026 (America/Vancouver) when the Gray box prototype done milestone was reached. Story-specific questions live on the stories themselves, not here. If a new foundational decision is added later, it must be resolved before the stories it touches move to In Progress, unless it says it does not block.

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

### FD-06 - Gray box prototype gate

**Status:** Resolved / Met on 11 December 2026 (America/Vancouver). The Gray box prototype done milestone is complete: 19 of 19 built stories Done, with DH-031 cut from the original 20.

The post-milestone deferral gate is lifted. DH-017 and DH-018 are Cut. DH-038 is Done after Andrew Rose's tablet playtest on 27 December 2026 (America/Vancouver). DH-039 stays Draft. DH-040 is Done after Andrew Rose's tablet playtest on 27 December 2026 (America/Vancouver). DH-042 is Done after Andrew Rose's tablet playtest on 27 December 2026 (America/Vancouver). DH-052 also stays Draft. Tranche 2 (DH-038, DH-039, DH-040) stays unfunded. DH-040 is now estimate 5. DH-042 is now estimate 5. DH-052 is estimate 3. DH-053 is estimate 3 and Done. DH-048 is estimate 5 and Testing. Unestimated DH-044, DH-045, DH-049, DH-050 and DH-051 stay unfunded until Andrew decides. DH-046 is estimate 5 and unfunded. DH-047 is estimate 5 and unfunded. Decided by Andrew Rose in Grok Bot chat, Nov 30, 2026, 7:05 PM PT. Met when Andrew Rose reported that his daughter played the current gray box game without problems. Reported by Andrew Rose in Grok Bot chat, Dec 11, 2026, 8:01 PM PT. Later story-prep decisions: Decided by Andrew Rose in Grok Bot chat, Dec 19, 2026 (America/Vancouver).

Touches: DH-017, DH-018, DH-038, DH-039, DH-040, DH-042

DH-016 was in this list. Andrew asked to build it on 11 December 2026 (America/Vancouver), so the gray-box deferral was lifted for DH-016 only. It is Done.

DH-025 was in this list. Andrew asked to build it on 11 December 2026 (America/Vancouver), so the gray-box deferral was lifted for DH-025 only. It is Done.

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
| **F-01.05** | **Room backgrounds** | E-01 | | | 10 | |
| DH-042 | Illustrated room backgrounds and house trim (256 px/unit) | F-01.05 | Could | Done | 5 | DH-047 |
| DH-054 | Set back furniture and doll floor depth line | F-01.05 | Could | Done | 2 | DH-042 |
| DH-055 | Foyer staircase visual art update | F-01.05 | Could | Done | 3 | DH-042 |
| **F-01.06** | **Fixed pixel-art world scale** | E-01 | | | 5 | |
| DH-046 | Fixed 32 px/unit world scale (prep for pixel art) | F-01.06 | Could | Done | 5 | DH-002, DH-003, DH-004, DH-005 |

DH-042 is estimate 5, unfunded, and not counted in the 96 or in the 50-run milestone. It depends on DH-047. One illustrated interior per room at 256 px/unit, plus stairs, front door and house trim. Swappable wallpaper styles are deferred to a later story or pack. The gray-box gate is lifted. Andrew Rose reviewed and approved the v3 room and house-trim mock on 19 December 2026 (America/Vancouver), noting that visual tweaks can come later, and moved DH-042 to Ready. After the 19 December 2026 playtest he approved a central foyer redesign: slim outer walls, the front door on the lower foyer back wall, and a 3-flight switchback in the foyer so the Bedroom is reachable while the Reading Nook is locked. Moved to Testing on 19 December 2026 (America/Vancouver) after CI passed on PR #68. DH-042 stays Testing after that rework. On 20 December 2026 (America/Vancouver) Andrew approved Option B interior doorways: matching 3/4 openings flush to each seam, and a 68 px cutaway pillar as the front jamb. On 26 December 2026 (America/Vancouver) Andrew approved the tall Option B seam mockup with shared baseboard miters and the foyer front door seated on the back-wall/floor seam. On 27 December 2026 (America/Vancouver) Andrew playtested PR 68 and approved a doorway header rework with wallpaper to the ceiling and a sloping header beam on all four interior doorways. Close-out 27 December 2026 (America/Vancouver): Done. Playtest result (pass): "Test OK. The doors are showing better." Reported by Andrew Rose in Grok Bot chat, Dec 27, 2026 4:16 PM PT. Playtest time: 20 minutes overall across tests dialing in the look and feel of the foyer and doors. Actual runs 7, rework 6, gap 2. Cursor cost: $420.15 list / $0.00 charged, excluding this close-out run. The frozen estimate stays 5. DH-054 moved to Ready on 27 December 2026 (America/Vancouver), estimate 2 frozen at Ready, unfunded, outside the locked 96. The floor depth line sits about 1/3 back from the front edge toward the back baseboard, consistent across rooms. Andrew asked to build DH-054. Moved to In Progress on 27 December 2026 (America/Vancouver). Moved to Testing on 27 December 2026 (America/Vancouver) after PR #73 opened and own checks passed. Close-out 28 December 2026 (America/Vancouver): Done. Playtest result (pass): "DH-054 is working as intended". Reported by Andrew Rose in Grok Bot chat, Dec 28, 2026, 1:40 PM PT. Earlier pass report at 11:39 AM PT. Playtest time: 25 minutes, including the server-URL troubleshooting time. Actual runs 1, rework 0, gap -1. Cursor cost: $21.41 list / $0.00 charged, excluding this close-out run. The frozen estimate stays 2. DH-055 moved to Ready on 27 December 2026 (America/Vancouver), estimate 3 frozen at Ready, unfunded, outside the locked 96. Andrew approved Option B from the Dec 27 mockups. Moved to In Progress on 27 December 2026 (America/Vancouver). Andrew asked to build DH-055. Moved to Testing on 27 December 2026 (America/Vancouver) after CI passed on PR #72. Moved back to In Progress on 28 December 2026 (America/Vancouver) for the preview rework that removes the Upper Hall railing left of the stair top. Moved to Testing on 28 December 2026 (America/Vancouver) after CI passed on the railing rework. Close-out 28 December 2026 (America/Vancouver): Done. Playtest result (pass) on the Android tablet (origin/cursor/dh-055-foyer-staircase-d114, head b000e6f): "The stairway one is now complete. I tested it, took five minutes." Reported by Andrew Rose in Grok Bot chat, Dec 28, 2026, 4:02 PM PT. Playtest time: 5 minutes. Actual runs 2, rework 1, gap -1. Cursor cost: $65.54 list / $0.00 charged, excluding this close-out run. The frozen estimate stays 3.

DH-046 close-out 18 December 2026 (America/Vancouver): Done. The Phaser world stays at 32 pixels per unit. A 10-unit room is 320 world pixels wide. A 1-unit chair is 32 world pixels wide. The camera fits the landscape view and part of the house still runs off the screen. Drag, pinch, room lock, walk, stairs, place, move, snap, sit, tint, visitors, save and reload still work. pixelArt and roundPixels are on. Vite serves public/assets/. Playtest result (pass) on the tablet: "Tested DH-046 for 10 min. Everything checks out for me." His 10 minutes was that playtest. Reported by Andrew Rose in Grok Bot chat, Dec 18, 2026, 10:15 PM PT. Tablet checks: (1) open the house sideways - rooms, door, stairs, doll, and names look clean, part of the house sits off screen, drag, pinch, and lock a room; (2) place a chair under finger, drag, snap, sit, tint, walk, and use the stairs; (3) visitor at the front door, change something, reload, and the house comes back. Actual runs 1, rework 0, gap -4. Estimate 5 vs actual 1 returns 4 runs. That returned run count was never taken from the bank, so spendable stays 41. Reserve stays 8. The baseline stays 96. Banked on Done baseline stories stays 52 (86 - 34). Added stories go to 21 estimated, 7 actual, $29.10 list plus unknown for DH-046, 45 minutes. Combined Done totals go to 107 estimated, 41 actual, $214.86 list plus unknown for DH-046, 420 minutes. The frozen estimate stays 5. Unfunded. Not counted in the locked 96. It is not one of the Gray box prototype done stories.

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
| **F-02.04** | **Doll wardrobe** | E-02 | | | 32 | |
| DH-035 | Layered doll slots | F-02.04 | Should | Done | 5 | DH-010, DH-009 |
| DH-036 | Collection grid per slot | F-02.04 | Should | Done | 3 | DH-035 |
| DH-037 | Dye channels per piece | F-02.04 | Should | Done | 5 | DH-036 |
| **F-02.05** | **House action menu** | E-02 | | | 3 | |
| DH-053 | Collapsible radial action menu | F-02.05 | Should | Done | 3 | DH-005, DH-011, DH-019, DH-026, DH-030 |
| DH-038 | Save my look | F-02.04 | Should | Done | 3 | DH-028, DH-037, DH-053 |
| DH-039 | Outfit tabs and randomize | F-02.04 | Could | Draft | 3 | DH-052 |
| DH-040 | Real doll and clothing art (512 px/unit) | F-02.04 | Could | Done | 5 | DH-047, DH-035, DH-037 |
| DH-052 | Full-screen paper-doll dress-up overlay | F-02.04 | Could | Draft | 3 | DH-040, DH-038 |
| DH-056 | Swap in approved 512 px/unit illustrated doll and starter wardrobe art | F-02.04 | Could | Testing | 5 | DH-040 |

F-02.04 is a change-controlled addition. Its runs are not part of the locked 96-run baseline. Tranche 1 (DH-035, DH-036, DH-037) is 13 funded runs and is complete: 4 runs used, 9 returned. Tranche 2 (DH-038, DH-039, DH-040) was 9 runs at the value review. Value review result: not funded. DH-038 is Done, estimate 3, and depends on DH-053. DH-039 stays Draft, estimate 3, and depends on DH-052. DH-040 is now estimate 5, no longer depends on DH-038, and is Done after Andrew Rose's tablet playtest on 27 December 2026 (America/Vancouver). DH-052 is a later unfunded Draft, estimate 3, Depends on DH-040 and DH-038. DH-056 is a later unfunded story, estimate 5, Depends on DH-040. The feature table now sums to 32, including DH-056 at 5. The 34 approved 512 px/unit PNGs landed in `public/assets/doll/` on branch `cursor/dh-056-art-prep` at commit `9e050dd`. DH-056 moved to Ready on 28 December 2026 (America/Vancouver), estimate 5 frozen at Ready. Andrew approved the build at 8:57 PM PT (America/Vancouver). Moved to In Progress on 28 December 2026 (America/Vancouver). Moved to Testing on 28 December 2026 (America/Vancouver) after CI passed on PR #74. F-02.05 adds DH-053 at estimate 3, Done, unfunded, and not counted in the 96. The gray-box gate is lifted. These stories stay unfunded. DH-040 is doll and clothing art only. Room backgrounds and house trim are DH-042. The full-screen dress-up overlay is DH-052. Decided by Andrew Rose in Grok Bot chat, Dec 19, 2026 (America/Vancouver).

## E-03 — Furnishing the Home ([file](E-03-furnishing-the-home.md))

Let the child arrange and recolour furniture so the house feels like theirs.

| ID | Title | Parent | Pri | State | Est | Depends on |
|---|---|---|---|---|---|---|
| **F-03.01** | **Placing furniture** | E-03 | | | 13 | |
| DH-011 | Browse furniture in a tray | F-03.01 | Must | Done | 3 | DH-002 |
| DH-012 | Place furniture in a room | F-03.01 | Must | Done | 3 | DH-011, DH-003 |
| DH-013 | Move a piece of furniture | F-03.01 | Must | Done | 3 | DH-012 |
| DH-014 | Put furniture away | F-03.01 | Must | Done | 2 | DH-012 |
| DH-043 | Snap pieces flush beside each other | F-03.01 | Should | Done | 2 | DH-013 |
| **F-03.02** | **Colour tint** | E-03 | | | 2 | |
| DH-015 | Change a piece’s colour | F-03.02 | Must | Done | 2 | DH-014 |
| **F-03.03** | **Free role-play** | E-03 | | | 3 | |
| DH-016 | My doll sits on furniture | F-03.03 | Should | Done | 3 | DH-008, DH-014 |
| **F-03.04** | **Take a bed apart (stretch)** | E-03 | | | 8 | |
| DH-017 | Take the bed apart | F-03.04 | Could | Cut | 5 | DH-012 |
| DH-018 | Put the bed back together | F-03.04 | Could | Cut | 3 | DH-013, DH-017 |
| **F-03.05** | **Furniture art** | E-03 | | | 5 | |
| DH-047 | 2D illustrated furniture for all 12 items (256 px/unit) | F-03.05 | Could | Done | 5 | DH-046, DH-012, DH-013, DH-015 |

The gray-box gate is lifted. DH-017 and DH-018 are Cut. Andrew decided to cut them from this version to stay focused on art, dress-up, and shipping. They are inside the locked 96-run baseline. Estimates stay 5 and 3. Actual runs 0. Cutting them returns 8 runs to spendable, which goes from 41 to 49, the same rule used when DH-031 was cut. Reserve stays 8. The baseline stays 96. Banked on Done baseline stories stays 52 (86 - 34). Decided by Andrew Rose in Grok Bot chat, Dec 19, 2026 (America/Vancouver).

DH-047 is estimate 5, unfunded, and not counted in the 96 or in the 50-run milestone. It depends on DH-046, DH-012, DH-013 and DH-015. It does not depend on DH-040 or DH-042. The title and scope now follow the 256 px/unit illustrated art standard, and the story folds in the 32 to 256 PPU config switch. Decided by Andrew Rose in Grok Bot chat, Dec 18, 2026 (America/Vancouver). Andrew asked to build it on 18 December 2026 (America/Vancouver). Moved to Testing on 18 December 2026 (America/Vancouver).

DH-047 close-out 19 December 2026 (America/Vancouver): Done. The world uses 256 pixels per world unit. The tray shows illustrated pictures of the 12 catalog pieces. Placed and dragged pieces use that art at native size. A swatch tints fabric while wood and metal keep their material. Playtest result (pass) on the Android tablet: Andrew tested for 10 minutes. Thumbnails look good, chair placement works, colouring changes and tinting work, and the HUD padlock icon issue found during testing was fixed in the extra follow-up round (`4ad16cbbb`). Reported by Andrew Rose in Grok Bot chat, Dec 19, 2026, 12:41 PM PT. Actual runs 2, rework 1, gap -3. Estimate 5 vs actual 2 returns 3 runs. That returned run count was never taken from the bank, so spendable stays 41. Reserve stays 8. The baseline stays 96. Banked on Done baseline stories stays 52 (86 - 34). Added stories go to 26 estimated, 9 actual, $29.10 list plus unknown for DH-046 and DH-047, 55 minutes. Combined Done totals go to 112 estimated, 43 actual, $214.86 list plus unknown for DH-046 and DH-047, 430 minutes. The frozen estimate stays 5. Unfunded. Not counted in the locked 96. Cycle time ~12.7 hours.

DH-053 close-out 19 December 2026 (America/Vancouver): Done. A plus button in the bottom-left opens Furniture, Grow my house and Settings. Fame stays a compact pill at the top left. The room-lock padlock stays in the bottom-right corner. Playtest result (pass): "Radial menu works from PR 65. I spent 5 minutes testing." Reported by Andrew Rose in Grok Bot chat, Dec 19, 2026, 2:35 PM PT. Andrew's time: 5 minutes. Estimate: 3 (frozen at Ready; unfunded addition outside the locked 96-run baseline). Actual runs: 1. Rework: 0. Gap: -2 (1 actual vs 3 estimated). Cursor cost: $6.68 list / $0.00 charged. Cycle time: ~44 minutes (~0.7 h, from first In Progress at 1:51 PM PT / 20:51 UTC to Done at 2:35 PM PT / 21:35 UTC on 19 December 2026). DH-053 is unfunded and outside the locked 96, so Baseline 96, Banked 52, Spendable 49, and Reserve 8 stay unchanged. Combined Done totals: 39 Done stories (was 38), 115 estimated (was 112), 44 actual (was 43), 435 minutes (was 430), $221.54 list plus unknown for DH-046 and DH-047. Do not backfill DH-046 or DH-047. The frozen estimate stays 3. This close-out is not a story run. PR: https://github.com/ImperialZenta/dollhouse-game/pull/65.

DH-013 close-out 9 December 2026 (America/Vancouver): Done. Playtest result (pass) on the Android tablet: he moved pieces and liked the gravity drop. Pieces bounce when dropped close beside each other; that became the new story DH-043, not a DH-013 defect. His 10 minutes was that playtest. Reported by Andrew Rose in the Grok Build client, Dec 6, 2026, about 6:05 PM PT. Actual runs 1, rework 0, gap -2. Estimate 3 vs actual 1 returns 2 runs. The frozen estimate stays 3. It is the fourth Done story in the Gray box prototype done milestone (4 of 20). Merged Dec 6, 10:00 PM PT (PR #32).

DH-014 close-out 9 December 2026 (America/Vancouver): Done. Playtest result (pass) on the Android tablet: a quick tap shows Put away, and he put a piece away. His 20 minutes was that playtest. Reported in the Grok Build client, Dec 6, 2026, about 11:12 PM PT. Actual runs 1, rework 0, gap -1. Estimate 2 vs actual 1 returns 1 run. The frozen estimate stays 2. It is the fifth Done story in the Gray box prototype done milestone (5 of 20). Merged Dec 8, 4:48 PM PT (PR #31). DH-014 waited while DH-013 was merged and its branch was rebased, so the elapsed cycle of about 5.6 hours includes that wait.

DH-043's 2 runs are a change-controlled addition on F-03.01. The estimate is new and is not part of the locked 96-run baseline. It is not funded from banked runs, and it is not part of the 20-story Gray box prototype done list. It is not deferred: gray-box behaviour, not high-fidelity art. Close-out 9 December 2026 (America/Vancouver): Done. Playtest result (pass): snap pieces flush beside each other works. His 5 minutes was that playtest. Reported in the Grok Build client, Dec 8, 2026, about 6:14 PM PT. Actual runs 1, rework 0, gap -1. Estimate 2 vs actual 1 returns 1 run. That returned run was never taken from the bank, so spendable does not rise for it. DH-013 and DH-014 are Done. Their frozen estimates stay 3 and 2.

DH-016 moved to Testing on 11 December 2026 (America/Vancouver). Andrew asked to build it while it was still deferred after the gray-box milestone, so that deferral is lifted for this story only. Tap a chair, sofa or bed, then Sit. She walks to it and sits, facing the front of the room. A floor tap stands her and she walks there. Putting that piece away stands her on the floor beside it. Sit is not on other pieces. The save record still stores her room, along and facing, with no new sitting field, so a reload stands her on the floor at that spot. The frozen estimate stays 3. Recorded by bc-9fd7400e-e279-5c06-a44a-4c0a438de6a0 (https://cursor.com/agents/bc-9fd7400e-e279-5c06-a44a-4c0a438de6a0).

DH-016 close-out 11 December 2026 (America/Vancouver): Done. Tap a chair, sofa or bed, then Sit. She walks to it and sits, facing the front of the room. Tap a floor spot and she stands and walks there. Put that piece away while she is sitting and she stands on the floor beside where it was. Sit is not on any other piece. The save record has no sitting field, so a reload stands her on the floor at that spot. The gray-box deferral was lifted for this story only. The frozen estimate stays 3. Playtest result (pass) on the tablet: "The character is sitting on the furniture that allows the character to sit on the furniture, as expected. Also, putting away furniture underneath the doll when the doll is sitting on it just makes the doll stand up again, as expected." His 10 minutes was that playtest. Reported by Andrew Rose in Grok Bot chat, Dec 11, 2026, 2:01 PM PT. No problem with these checks was reported. Actual runs 1, rework 0, gap -2. Estimate 3 vs actual 1 returns 2 runs. Spendable goes from 36 to 38. Reserve stays 8. The baseline stays 96. Banked (estimated minus actual on Done baseline stories) goes from 49 (81 - 32) to 51 (84 - 33). It is a baseline story outside the Gray box prototype done milestone, which stays 19 of 20.

DH-015 close-out 9 December 2026 (America/Vancouver): Done. It was built while DH-014 was still Testing, because Andrew asked for it on 8 December 2026. Playtest result (pass) on the Android tablet: he tapped placed pieces and changed their colour with the colour swatch. His 5 minutes was that playtest. Reported in the Grok Build client, Dec 8, 2026, about 9:03 PM PT. Actual runs 1, rework 0, gap -1. Estimate 2 vs actual 1 returns 1 run. The frozen estimate stays 2. It is the sixth Done story in the Gray box prototype done milestone (6 of 20). Merged Dec 8, 10:32 PM PT (PR #34).

## E-04 — Visitors and Fame ([file](E-04-visitors-and-fame.md))

Visiting dolls with tastes make the child’s furnishing choices matter, and pay out fame.

| ID | Title | Parent | Pri | State | Est | Depends on |
|---|---|---|---|---|---|---|
| **F-04.01** | **Fame bar** | E-04 | | | 3 | |
| DH-019 | See my fame | F-04.01 | Must | Done | 2 | DH-002 |
| DH-041 | Dev-only fame editor | F-04.01 | Must | Done | 1 | DH-019 |
| **F-04.02** | **Visiting dolls** | E-04 | | | 13 | |
| DH-020 | A visitor arrives at the front door | F-04.02 | Must | Done | 3 | DH-009 |
| DH-021 | A visitor goes to the things they like | F-04.02 | Must | Done | 5 | DH-020, DH-012 |
| DH-022 | A visitor shows how the visit feels | F-04.02 | Must | Done | 3 | DH-021 |
| DH-023 | A visitor says goodbye and leaves | F-04.02 | Must | Done | 2 | DH-022 |
| **F-04.03** | **Earning fame** | E-04 | | | 5 | |
| DH-024 | A happy visit earns fame | F-04.03 | Must | Done | 3 | DH-023, DH-019 |
| DH-025 | A quiet visit is still a kind visit | F-04.03 | Should | Done | 2 | DH-024 |

DH-041's 1 run is the change-controlled part of F-04.01. It is funded from banked runs and is not part of the locked 96. DH-019's 2 runs stay inside the 96. DH-025 moved to Testing on 11 December 2026 (America/Vancouver), PR #53. Andrew asked to build it while it was still deferred after the gray-box milestone, so that deferral is lifted for this story only. When she leaves after finding nothing she likes, she says a warm goodbye and fame rises by quietVisitFame from src/data/fame.json (default 1). A gold floating star rises to the fame bar and the number counts up, the same style as a happy visit. No red colour, sad picture or failure message appears. A happy visit still pays liked pieces times likedPieceFame. At that moment DH-017, DH-018, DH-038, DH-039, DH-040 and DH-042 were still waiting on the gray-box gate, and DH-031 was still Deferred: waiting for more UI ideas from playtesting. The gate was lifted and DH-031 was Cut later the same day. Those stories stay Draft. DH-031 is Cut. The frozen estimate stays 2. Recorded by bc-df909670-5bf4-55ef-b761-25f8f1aa29a4 (https://cursor.com/agents/bc-df909670-5bf4-55ef-b761-25f8f1aa29a4).

DH-025 close-out 11 December 2026 (America/Vancouver): Done. A visit where the visitor found nothing she likes ends warmly. She still says "Goodbye, and thank you!", and fame rises by quietVisitFame from src/data/fame.json (default 1), with a gold +1 star rising to the fame bar and the number counting up, the same style as a happy visit. No red colour, sad picture or failure message appears. A happy visit is unchanged and still pays the count of liked pieces times likedPieceFame. The gray-box deferral was lifted for this story only. The frozen estimate stays 2. Playtest result (pass) on the tablet: "As expected, when there was nothing in the house, when the other doll came to visit they left and just gave one star for fame. Then if a doll comes in and there's something that the doll likes to interact with, it will leave five fame per item. So all that's as expected." His 10 minutes was that playtest. Reported by Andrew Rose in Grok Bot chat, Dec 11, 2026, 2:52 PM PT. No problem with these checks was reported. Actual runs 1, rework 0, gap -1. Estimate 2 vs actual 1 returns 1 run. Spendable goes from 38 to 39. Reserve stays 8. The baseline stays 96. Banked (estimated minus actual on Done baseline stories) goes from 51 (84 - 33) to 52 (86 - 34). It is a baseline story outside the Gray box prototype done milestone, which stays 19 of 20.

DH-020 close-out 9 December 2026 (America/Vancouver): Done. It was built while DH-013, DH-014, DH-043 and DH-015 were still Testing, because Andrew asked for it on 8 December 2026. The arrival timing uses the story default: the first visitor 30 seconds after the house appears, then 60 seconds after each one leaves, one at a time, from src/data/visitors.json. Visitors do not leave yet; that is DH-023. Playtest result (pass) on the Android tablet: Lila appeared after 30 seconds as expected. His 5 minutes was that playtest. Reported in the Grok Build client, Dec 8, 2026, about 11:04 PM PT. Actual runs 1, rework 0, gap -2. Estimate 3 vs actual 1 returns 2 runs. The frozen estimate stays 3. It is the seventh Done story in the Gray box prototype done milestone (7 of 20). Merged Dec 8, 11:24 PM PT (PR #35). The 5 minutes were recorded by follow-up PR #36, merged 11:36 PM PT.

DH-021 close-out 9 December 2026 (America/Vancouver): Done, as PR #37 recorded it, and kept when that pull request merged into these five close-outs. It was built while DH-020 was still Testing, because Andrew asked for it on 8 December 2026. Tastes match item tags. After the doorbell she walks to up to three nearest liked pieces, stays about four seconds at each, and uses the stairs when the piece is upstairs. With nothing she likes she looks around the middle of the Living room. She does not speak or leave yet. The frozen estimate stays 5. Playtest result (pass) on the Android tablet: he did all three tablet checks in the PR, and Lila did everything as described. His 20 minutes was that playtest. Reported by Andrew Rose in Grok Bot chat, Dec 9, 2026, 12:08 AM PT. Actual runs 1, rework 0, gap -4. Estimate 5 vs actual 1 returns 4 runs. With the five close-outs, spendable goes from 19 to 23. Reserve stays 8. The baseline stays 96. It is the eighth Done story in the Gray box prototype done milestone (8 of 20). Merged as PR #37 (4f2761b). DH-013, DH-014, DH-043, DH-015 and DH-020 are Done.

DH-022 close-out 9 December 2026 (America/Vancouver): Done. When she starts using a piece she likes, a cream speech bubble shows a warm line from src/data/visitors.json and a simple yellow happy face. A lamp says "Ooh, a cosy lamp!". The bubble stays for speechMs, then goes away while she is still beside the piece. With nothing she likes, the bubble says "What a lovely house!" while she looks around. No line uses a negative word. She does not leave yet; that is DH-023. The frozen estimate stays 3. Playtest result (pass) on the Android tablet: he did all three tablet checks in the PR and everything met his expectations. Check 1: a Lamp in the Living room, Lila walks to it, the bubble says "Ooh, a cosy lamp!" with a yellow happy face and fades while she is still beside the lamp. Check 2: with nothing cozy placed she walks to the middle of the Living room and the bubble says "What a lovely house!", with nothing scolding her. Check 3: the words are easy to read at the starting zoom, pinch and scrolling still work, and a reload starts a fresh house. His 15 minutes was that playtest. Reported by Andrew Rose in Grok Bot chat, Dec 9, 2026, 10:01 AM PT. Actual runs 1, rework 0, gap -2. Estimate 3 vs actual 1 returns 2 runs. Spendable goes from 23 to 25. Reserve stays 8. The baseline stays 96. It is the ninth Done story in the Gray box prototype done milestone (9 of 20).

DH-023 close-out 9 December 2026 (America/Vancouver): Done. When her visit is finished she says "Goodbye, and thank you!", walks until her body meets the front door, fades over fadeMs while she passes through it, and no visitor is left in the house. The next visitor arrives afterLeaveMs later. The frozen estimate stays 2. The front door is in the Living room. In the first iteration Lila moved toward the door but vanished about a doll width and a half before reaching it, so it looked like she teleported out of the Living room. After the fix she walks to the door, touches it and fades out, so she looks like she leaves through the door. Playtest result (pass) on the Android tablet: he completed the checks and everything met his expectations. Check 1: after her visit Lila says "Goodbye, and thank you!", walks to the front door, fades through it, and no visitor is left in the house. Check 2: about 60 seconds after she fades Nia arrives at the front door and nobody else arrives while Lila is in the house. Check 3: a reload starts a fresh house with no visitor until about 30 seconds. His 20 minutes was across both iterations of the story. Reported by Andrew Rose in Grok Bot chat, Dec 9, 2026, 12:26 PM PT. Andrew clarified the first iteration in Grok Bot chat, Dec 9, 2026, 12:32 PM PT. The rework was requested by Andrew Rose in the Grok Build client, Dec 9, 2026, 10:58 AM PT. Actual runs 2, rework 1, gap 0. Estimate 2 vs actual 2 returns 0 runs. Spendable stays 25. Reserve stays 8. The baseline stays 96. It is the tenth Done story in the Gray box prototype done milestone (10 of 20).

DH-024 close-out 9 December 2026 (America/Vancouver): Done. When a visitor leaves after using liked pieces, fame rises by that count times likedPieceFame (default 5). A gold floating star such as +10 ★ rises from the doorway to the fame bar, and the number counts up over about one second. A visit with nothing she likes pays nothing yet, which is DH-025. A reload starts at 0. The frozen estimate stays 3. Playtest result (pass) on the Android tablet: he saw the dolls come in, interact with the objects, and when they left, they credited fame into the fame bank. If two items were interacted with, he got ten fame; if one item was interacted with, he got five fame. He saw one doll come in, interact with just one object and pay out five fame upon leaving, so it is five fame per item they interact with, which is likedPieceFame 5 from src/data/fame.json. With that, it worked. His 10 minutes was that playtest. Reported by Andrew Rose in Grok Bot chat, Dec 9, 2026, 2:58 PM PT. The PR body's tablet check 2 was wrong because the next guest, Nia, likes kitchen pieces (Stove, Fridge, Table), not the cosy Lamp and Plant from check 1, so she would pay nothing. The corrected check keeps the Lamp and Plant and adds a Stove or Fridge to the Kitchen; about 60 seconds after Lila leaves, Nia arrives and uses the kitchen piece; when she is gone a gold +5 ★ rises and fame counts from 10 to 15 (with two kitchen pieces it would be +10, counting to 20). Actual runs 1, rework 0, gap -2. Estimate 3 vs actual 1 returns 2 runs. Spendable goes from 25 to 27. Reserve stays 8. The baseline stays 96. It is the eleventh Done story in the Gray box prototype done milestone (11 of 20).

DH-041 close-out 9 December 2026 (America/Vancouver): Done. With no debug flag the house is unchanged and no fame editor opens. With ?debug=1 a dashed developer panel at the top right shows Fame, an amount field, Set, and Top up 10. Set writes the number into the wallet and the fame bar. Top up 10 adds 10. A reload starts at 0. The frozen estimate stays 1. Playtest result (pass) on the tablet: "The DH-041 putting in the debug mode to get the fame editor, the fame editor does come up. And I was able to add some fame, also set the fame, so it works." His 5 minutes was that playtest. Reported by Andrew Rose in Grok Bot chat, Dec 9, 2026, 3:36 PM PT. The three tablet checks in the PR found no problem. Actual runs 1, rework 0, gap 0. Estimate 1 vs actual 1 returns 0 runs. Added story funded from banked runs, not part of the locked 96. Spendable stays 27. Reserve stays 8. The baseline stays 96. It is the twelfth Done story in the Gray box prototype done milestone (12 of 20).

## E-05 — Growing the House ([file](E-05-growing-the-house.md))

Spend fame on a new room so the child sees progress in the house.

| ID | Title | Parent | Pri | State | Est | Depends on |
|---|---|---|---|---|---|---|
| **F-05.01** | **Spend fame on a room** | E-05 | | | 7 | |
| DH-026 | See what fame can buy | F-05.01 | Must | Done | 2 | DH-019 |
| DH-027 | Add a new room with fame | F-05.01 | Must | Done | 5 | DH-026, DH-024 |
| **F-05.02** | **See what fame can buy beyond rooms** | E-05 | | | TBD | |
| DH-044 | See what fame can buy: doll apparel | F-05.02 | Could | Draft | TBD | DH-026 |
| DH-045 | See what fame can buy: furnishings and decoration | F-05.02 | Could | Draft | TBD | DH-026 |

DH-044 and DH-045 are unestimated, unfunded Drafts and are not counted in the 96 or in the 50-run milestone.

DH-027 moved to Testing on 9 December 2026 (America/Vancouver). Buy spends readingNookCost, the fame bar shows the new total, the dimmed slot becomes the Reading Nook with a small sparkle, and the view glides until that room fills the screen. The doll and visitors can walk in, and furniture can be placed and moved there. The card then says You have it and cannot be bought again. A reload starts fresh. The frozen estimate stays 5.

DH-026 close-out 9 December 2026 (America/Vancouver): Done. Grow my house in the left menu under Furniture opens one card with a grey-box picture, Add the Reading Nook, Costs 30 fame from readingNookCost in src/data/fame.json, You have N fame, and how many more fame are needed. Buy is grey when there is not enough fame and looks ready when there is enough, but does not spend fame or open the room, because buying the room is DH-027. Close hides the panel. A reload starts at 0. The frozen estimate stays 2. Playtest result (pass) on the tablet: "I was able to build up the fame and see that the expansion to the house was available. If I did not have enough fame, the option to buy is grayed out. When I did have enough fame, the option to buy is highlighted. even though in this user story, it's not the one that places the room, it's just showing what we can buy." His 10 minutes was that playtest. Reported by Andrew Rose in Grok Bot chat, Dec 9, 2026, 4:27 PM PT. The tablet checks in the PR found no problem. Actual runs 1, rework 0, gap -1. Estimate 2 vs actual 1 returns 1 run. Spendable goes from 27 to 28. Reserve stays 8. The baseline stays 96. Banked (estimated minus actual on Done baseline stories) goes from 40 (65 - 25) to 41 (67 - 26). It is the thirteenth Done story in the Gray box prototype done milestone (13 of 20).

DH-028 moved to Testing on 9 December 2026 (America/Vancouver). A change writes one save record in browser storage: the doll's looks and spot, each piece's type, room, spot and colour, fame, and the Reading Nook upgrade. A small check mark flashes, then goes. Saving makes no network request. If the tablet will not store it, play continues and a note says progress cannot be saved here, shown once. A reload still starts fresh until DH-029. The frozen estimate stays 3.

DH-029 moved to Testing on 10 December 2026 (America/Vancouver). A reload reads that one browser-storage record. The house shows the same furniture in the same places and colours, the same fame, and the bought Reading Nook. The doll is in the same room wearing the same looks, and Make your doll is not shown. A damaged record starts fresh without crashing. A visitor who was in the house is not restored, and the arrival countdown starts again. The frozen estimate stays 2.

DH-027 close-out 9 December 2026 (America/Vancouver): Done. With enough fame, Buy in Grow my house spends readingNookCost (30) from src/data/fame.json, the fame star drops by that amount, the dimmed Reading Nook slot lights up, a few small stars sparkle, and the view glides until that room fills the screen. The doll and visitors can walk in, and furniture can be placed and moved there. Opening Grow my house again says You have it and Buy stays grey. A reload starts fresh with fame 0 and the slot locked. The frozen estimate stays 5. Playtest result (pass) on the tablet: "I was able to set an amount of fame while in debug mode then purchase the new room. It appeared as described in the user story." His 10 minutes was that playtest. Reported by Andrew Rose in Grok Bot chat, Dec 9, 2026, 8:50 PM PT. The tablet checks in the PR found no problem. Actual runs 1, rework 0, gap -4. Estimate 5 vs actual 1 returns 4 runs. Spendable goes from 28 to 32. Reserve stays 8. The baseline stays 96. Banked (estimated minus actual on Done baseline stories) goes from 41 (67 - 26) to 45 (72 - 27). It is the fourteenth Done story in the Gray box prototype done milestone (14 of 20).

DH-028 close-out 10 December 2026 (America/Vancouver): Done. When the doll, a piece, fame or the Reading Nook changes, the game writes one browser-storage record holding the doll's looks and spot, each piece's type, room, spot and colour, fame and the Reading Nook upgrade, and a small green check flashes just to the right of the side menu, then goes. Saving makes no network request. If storage is blocked, play continues and one note says "Progress cannot be saved here". A reload still opens Make your doll with an empty house until DH-029 reads the save. The frozen estimate stays 3. Playtest result (pass) on the tablet: "I see the green checks appearing when I do actions around the house." His 5 minutes was that playtest. Reported by Andrew Rose in Grok Bot chat, Dec 10, 2026, 4:45 PM PT. The tablet checks in the PR found no problem. Actual runs 1, rework 0, gap -2. Estimate 3 vs actual 1 returns 2 runs. Spendable goes from 32 to 34. Reserve stays 8. The baseline stays 96. Banked (estimated minus actual on Done baseline stories) goes from 45 (72 - 27) to 47 (75 - 28). It is the fifteenth Done story in the Gray box prototype done milestone (15 of 20).

DH-030 moved to Testing on 11 December 2026 (America/Vancouver). A gear button on the side menu, at least 48 CSS px, opens a menu. Holding Start a new house for three seconds clears the one browser-storage save. Make your doll appears with an empty house and 0 fame, and the Reading Nook is locked again. Letting go before three seconds clears nothing. The frozen estimate stays 2.

DH-029 close-out 11 December 2026 (America/Vancouver): Done. A reload, or closing and reopening the browser, reads the one browser-storage record from DH-028 and opens that house. Make your doll stays hidden. The doll is in the same room wearing the same looks. Furniture is in the same places and colours. Fame and a bought Reading Nook come back. A damaged record starts fresh and does not crash. A visitor who was in the house is not restored, and the arrival countdown starts again. Starting a new house is DH-030. The frozen estimate stays 2. Playtest result (pass) on the tablet: "I was able to close the browser after setting up the doll, placing furniture, buying the new room then closing the browser. Opening the browser again picks up where I left off." His 10 minutes was that playtest. Reported by Andrew Rose in Grok Bot chat, Dec 11, 2026, 9:13 AM PT. No problem with these checks was reported. Andrew closed and reopened the browser rather than reloading. Actual runs 1, rework 0, gap -1. Estimate 2 vs actual 1 returns 1 run. Spendable goes from 34 to 35. Reserve stays 8. The baseline stays 96. Banked (estimated minus actual on Done baseline stories) goes from 47 (75 - 28) to 48 (77 - 29). It is the sixteenth Done story in the Gray box prototype done milestone (16 of 20).

DH-032 moved to Testing on 11 December 2026 (America/Vancouver). The built game only requests its own files. The source has no account, sign-in, analytics, advertising, or third-party script. The only data stored in the browser is the one save record. The frozen estimate stays 1.

DH-030 close-out 11 December 2026 (America/Vancouver): Done. A gear at the bottom of the left menu opens a small panel that says "Hold for three seconds" with a button labelled Start a new house. The button fills while a finger stays on it. At three seconds the one save on this tablet is cleared, Make your doll appears, and Done shows an empty house with fame 0 and the Reading Nook locked again. Lifting early empties the fill and keeps the house. The frozen estimate stays 2. Playtest result (pass) on the tablet: "I was able to use the cogwheel gear on the menu, hold for three seconds on start a new house, and it erased the previous house that I had with stuff in it as expected, and cleaned it out and brought me a new house." His 5 minutes was that playtest. Reported by Andrew Rose in Grok Bot chat, Dec 11, 2026, 10:03 AM PT. No problem with these checks was reported. Actual runs 1, rework 0, gap -1. Estimate 2 vs actual 1 returns 1 run. Spendable goes from 35 to 36. Reserve stays 8. The baseline stays 96. Banked (estimated minus actual on Done baseline stories) goes from 48 (77 - 29) to 49 (79 - 30). It is the seventeenth Done story in the Gray box prototype done milestone (17 of 20).

DH-033 moved to Testing on 11 December 2026 (America/Vancouver). The README is the only setup a fresh clone needs: Node 24, install, the dev server, the production build, the preview, and the Network address on a tablet. It names Node 24, Android Chrome on the same Wi-Fi, iPad Safari and Add to Home Screen, and holding Start a new house to start fresh. It ends with the out-of-scope checklist from docs/02-alpha-scope.md. Andrew asked for this story while DH-031 is still Ready. The frozen estimate stays 1.

DH-032 close-out 11 December 2026 (America/Vancouver): Done. No play changes. This is a guardrail, not new play. The game already kept one save on the tablet and did not call out; this adds a check so that stays true. The built game only requests its own files. The source has no account, sign-in, analytics, advertising or third-party script, and the only data stored in the browser is the save record. No gameplay code changed, and the save record is unchanged. The frozen estimate stays 1. Andrew signed off without a tablet playtest: "I'm not going to test. There are no play changes. Let's close it out." His hands-on time was 0 minutes. Reported by Andrew Rose in Grok Bot chat, Dec 11, 2026, 10:49 AM PT. Actual runs 1, rework 0, gap 0. Estimate 1 vs actual 1 returns 0 runs. Spendable stays 36. Reserve stays 8. The baseline stays 96. Banked (estimated minus actual on Done baseline stories) stays 49 (80 - 31). It is the eighteenth Done story in the Gray box prototype done milestone (18 of 20).

DH-033 close-out 11 December 2026 (America/Vancouver): Done. No play changes. The README is the only setup a fresh clone needs, with Node 24, `npm install`, the dev server, `npm run build`, the preview and the Network address on a tablet. It names Android Chrome on the same Wi-Fi, iPad Safari and Add to Home Screen, and holding Start a new house to start fresh. It ends with the out-of-scope checklist from docs/02-alpha-scope.md. Andrew asked for this story while DH-031 is still Ready. The frozen estimate stays 1. Andrew reviewed it without playing: "There are no playtest items here. I spent 5 minutes reviewing, but not playing. Do log those 5 min." His hands-on time was 5 minutes of review, not playing. Reported by Andrew Rose in Grok Bot chat, Dec 11, 2026, 11:53 AM PT. Actual runs 1, rework 0, gap 0. Estimate 1 vs actual 1 returns 0 runs. Spendable stays 36. Reserve stays 8. The baseline stays 96. Banked (estimated minus actual on Done baseline stories) stays 49 (81 - 32). It is the nineteenth Done story in the Gray box prototype done milestone (19 of 20).

## E-06 — Ready for the Playroom ([file](E-06-ready-for-the-playroom.md))

Save progress and make the alpha safe and simple to hand to a child.

| ID | Title | Parent | Pri | State | Est | Depends on |
|---|---|---|---|---|---|---|
| **F-06.01** | **Saved progress** | E-06 | | | 7 | |
| DH-028 | Progress saves on this tablet | F-06.01 | Must | Done | 3 | DH-013, DH-015, DH-027 |
| DH-029 | Pick up where I left off | F-06.01 | Must | Done | 2 | DH-028 |
| DH-030 | Start a new house | F-06.01 | Should | Done | 2 | DH-028 |
| **F-06.02** | **Playtest readiness** | E-06 | | | 4 | |
| DH-031 | Comfortable for small fingers | F-06.02 | Should | Cut | 2 | DH-027, DH-030 |
| DH-032 | Private by design | F-06.02 | Must | Done | 1 | DH-001 |
| DH-033 | Rebuild from a clean install | F-06.02 | Must | Done | 1 | DH-031, DH-032 |
| **F-06.03** | **App Store & Monetization** | E-06 | | | 5 | |
| DH-048 | Native app shell (Capacitor Android) | F-06.03 | Could | Testing | 5 | DH-006, DH-029, DH-032 |
| DH-049 | Pack & entitlement data model | F-06.03 | Could | Draft | TBD | none |
| DH-050 | Kids Category Parental Gate | F-06.03 | Could | Draft | TBD | DH-049 |
| DH-051 | In-App Purchases & Restore Purchases | F-06.03 | Could | Draft | TBD | DH-048, DH-049, DH-050 |

DH-048 is Testing, estimate 5, unfunded, and not counted in the 96 or in the 50-run milestone. Offline Capacitor Android build of the Vite/Phaser game with bundled local assets, and a test APK Andrew can install on his Android tablet. Landscape and fullscreen behave as the current game does. Save data on the tablet still works. iOS moves to a later story. Estimate 5: medium ambiguity on WebView save, landscape lock and fullscreen inside Capacitor, a new Android toolchain, several systems, low feel, APK install is tablet-checked. DH-049, DH-050 and DH-051 stay Draft placeholders, Could, Estimate TBD, unestimated and unfunded, and they are not counted in the 96 or in the 50-run milestone. Decided by Andrew Rose in Grok Bot chat, Dec 19, 2026 (America/Vancouver).

DH-031 is Cut, not Done. Andrew Rose decided not to do it because his daughter played the current gray box game without problems. Reported by Andrew Rose in Grok Bot chat, Dec 11, 2026, 8:01 PM PT. Actual runs 0, rework 0, Andrew's time 0 minutes, Cursor cost $0. The frozen estimate stays 2 inside the locked 96-run baseline. Cutting it returns 2 runs to spendable, which goes from 39 to 41. Reserve stays 8. The baseline stays 96. Banked on Done baseline stories stays 52 (86 - 34). The baseline Done running total stays 86 estimated, 34 actual, $185.76 list, 375 minutes. Combined Done totals stay 102 estimated, 40 actual, $214.86 list, 410 minutes. The Gray box prototype done milestone is Complete / Reached: 19 of 19 built stories Done. Recorded by bc-59e470c4-9e60-5481-a7a2-0979c67330e8 (https://cursor.com/agents/bc-59e470c4-9e60-5481-a7a2-0979c67330e8) in https://github.com/ImperialZenta/dollhouse-game/pull/55.

## Later (names only, not in the alpha)

- Secondhand houses, parts and repair
- Wardrobe and outfit synergy. The first slice is now F-02.04 Doll wardrobe.
- Doll party, doll shelf and skills
- Adventures and rehoming
- Stories in old houses (notes and found dolls)
- Optional errands
- Crafted goods market and second currency
- Monetization (fame cap, full unlock, parent gate, packs). High-level placeholders: DH-049 pack and entitlement data model, DH-050 Kids Category Parental Gate, DH-051 In-App Purchases and Restore Purchases.
- Art direction, animation, music and sound. The Gray box prototype done milestone is complete. DH-040 is Done after Andrew Rose's tablet playtest on 27 December 2026 (America/Vancouver). DH-042 is Done after Andrew Rose's tablet playtest on 27 December 2026 (America/Vancouver). Doll and clothing art is DH-040 at 512 px/unit. DH-056 is Testing, estimate 5, to swap in the approved 512 px/unit illustrated doll and starter wardrobe art. The 34 approved 512 px/unit PNGs landed in `public/assets/doll/` on branch `cursor/dh-056-art-prep` at commit `9e050dd`. Visiting dolls must render clothing and shoes in front of the body layer. Room backgrounds and house trim are DH-042 at 256 px/unit. DH-054 is Done, estimate 2, for the about 1/3 floor depth line. DH-055 is Done, estimate 3, for the approved Option B foyer staircase look. The full-screen paper-doll dress-up overlay is DH-052. The collapsible radial action menu is DH-053. Swappable wallpaper styles (3-4 styles per room plus a picker UI) are deferred to a later story or pack. Fixed 32 px/unit world scale is DH-046 (Done). Furniture art is DH-047 at 256 px/unit illustrated 2D. Paper-doll and outfit masters are reserved at 512 px/unit in [docs/04-art-standard.md](../04-art-standard.md).
- App store packaging and Steam port. DH-048 Native app shell is the Capacitor Android wrap. iOS moves to a later story. Steam stays names-only.
- Accounts, online features and analytics
