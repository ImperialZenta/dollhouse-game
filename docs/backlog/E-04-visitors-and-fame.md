# E-04 — Visitors and Fame

Visiting dolls with tastes make the child’s furnishing choices matter, and pay out fame.

Back to [INDEX](INDEX.md) · [CONVENTIONS](CONVENTIONS.md)

## F-04.01 — Fame bar

A visible fame total, plus a dev-only way to set it for tests.

### DH-019 — See my fame

| | |
|---|---|
| **As a** | child |
| **I want** | to see how famous my house is |
| **So that** | I know how close I am to something new |

**Parent:** F-04.01 · **Priority:** Must · **State:** Done · **Estimate:** 2 · **Depends on:** DH-002

**Estimate reason:** Low ambiguity, one HUD element plus a small JSON config, low novelty, no feel, the value and the file are checkable.

**Note:** This story creates src/data/fame.json with defaults from FD-03: likedPieceFame 5, quietVisitFame 1, readingNookCost 30. Later fame stories read from this file. The fame display and the Furniture button sit in a slim side menu so they do not block the house (Reported by Andrew Rose in Grok Bot chat, Nov 30, 2026, 8:58 PM PT). The side menu is a reusable HUD container for later buttons (visitors, shop). The dev-only three-second hold stays on the fame display and overlaps DH-041 (Dev-only fame editor), which may shrink. Playtest (30 November 2026, America/Vancouver): on the Android tablet a slim left side menu shows the fame star and number plus the Furniture button; the house view is clear; Furniture opens and closes the tray; the dev-only 3-second hold adds 10 fame and reload resets to 0. Reported by Andrew Rose in Grok Bot chat, Nov 30, 2026, 9:21 PM PT.

#### Open questions

- [ ] Is a hidden, dev-build-only long-press on the fame display (three seconds adds 10 fame) acceptable as a test helper? It is absent from the production build. Default if unanswered: yes, include it on dev builds only.

```gherkin
Feature: DH-019 See my fame

  Scenario: The fame display
    Given the house is on screen
    When I look at the side menu
    Then a fame display with a star and the number 0 is visible
    And the Furniture button is in that same menu
    And the display stays in place when I scroll or zoom
    And the display is at least 48 CSS px tall
    And the menu does not cover the lock button
    And the fame display is not across the top of the house

  Scenario: Fame config
    Given a fresh project after this story
    When I open src/data/fame.json
    Then it lists likedPieceFame, quietVisitFame and readingNookCost
    And the defaults are 5, 1 and 30

  Scenario: Test helper
    Given I am on a dev build
    When I long-press the fame display for three seconds
    Then 10 fame is added and the number updates
```

---

### DH-041 - Dev-only fame editor

| | |
|---|---|
| **As a** | grown-up playtester |
| **I want** | a hidden panel that can top up or set fame |
| **So that** | I can try buying a room without playing through visits |

**Parent:** F-04.01 · **Priority:** Must · **State:** Done · **Estimate:** 1 · **Depends on:** DH-019

**Funding:** 1 run from banked runs. Spendable goes from 11 to 10. Reserve stays 8. Not part of the locked 96-run baseline. Decided by Andrew Rose in Grok Bot chat, Nov 30, 2026, 7:05 PM PT.

**Estimate reason:** Low ambiguity, one hidden panel on the fame wallet, low novelty, no kid-facing feel, set and top-up are unit-testable.

**Note:** Developer debug panel only, hidden behind a debug flag, not visible to kids. It tops up or sets fame so DH-026 and DH-027 can be tested without a visit. Intended to be refactored out later. The fame store is called wallet in code for now. The kid-facing name is undecided and is out of scope here; the panel says fame, the same word as the bar from DH-019. Moved to Testing on 9 December 2026 (America/Vancouver). The panel is on screen only when the address includes ?debug=1. With no flag it is not in the page, and tapping the fame bar or Furniture does not open one. With the flag, the panel shows the fame number held in the wallet. Set writes that number into the wallet and the fame bar. Top up 10 adds 10. Buttons are at least 48 CSS px. A reload starts at 0. The DH-019 dev long-press stays on dev builds. The frozen estimate stays 1. Close-out 9 December 2026 (America/Vancouver): Done. Playtest result (pass) on the tablet: putting in the debug mode, the fame editor does come up, and he was able to add some fame and also set the fame, so it works. His 5 minutes was that playtest. Reported by Andrew Rose in Grok Bot chat, Dec 9, 2026, 3:36 PM PT. Actual runs 1, rework 0, gap 0. Estimate 1 vs actual 1 returns 0 runs. Added story funded from banked runs, so spendable stays 27. It is the twelfth Done story in the Gray box prototype done milestone (12 of 20).

#### Open questions

- [ ] How is the debug flag turned on? Default if unanswered: the panel is shown only when the address includes ?debug=1, and it is absent otherwise.
- [ ] What should the panel call the value, while the code store is named wallet and the kid-facing name is undecided? Default if unanswered: label it fame, matching the bar from DH-019.

```gherkin
Feature: DH-041 Dev-only fame editor

  Scenario: Hidden without the debug flag
    Given the house is on screen and the address has no debug flag
    When I look at the screen and tap the fame bar
    Then no fame editor is shown
    And nothing a child can tap opens one

  Scenario: The panel shows the wallet
    Given I open the game with ?debug=1
    When the house is on screen
    Then a developer panel shows the fame number held in the wallet store
    And its buttons are at least 48 CSS px

  Scenario: Set fame
    Given the debug panel is open and the wallet holds 0
    When I set fame to 30
    Then the fame bar shows 30
    And the wallet store holds 30

  Scenario: Top up fame
    Given the debug panel is open and the wallet holds 5
    When I top up by 10
    Then the fame bar shows 15
    And the wallet store holds 15
```

---

## F-04.02 — Visiting dolls

Visitors arrive, go to what they like, react, and leave.

### DH-020 — A visitor arrives at the front door

| | |
|---|---|
| **As a** | child |
| **I want** | a visiting doll to come to my front door |
| **So that** | my house has guests to welcome |

**Parent:** F-04.02 · **Priority:** Must · **State:** Done · **Estimate:** 3 · **Depends on:** DH-009

**Estimate reason:** High ambiguity (how often visitors come), timers plus spawning plus data, low novelty, medium feel because it must not feel like a timer; timers are unit-testable.

**Note:** Moved to Ready because it is a prerequisite of in-scope gray box stories. The estimate stays 3 and was already inside the locked 96-run baseline; it is frozen in TRACKING.md. Decided by Andrew Rose in Grok Bot chat, Nov 30, 2026, 7:05 PM PT. Moved to Testing on 8 December 2026 (America/Vancouver). Andrew asked to build it while DH-013, DH-014, DH-043 and DH-015 were still Testing. The open question stays open and this story uses its default: the first visitor 30 seconds after the house appears, then 60 seconds after each one leaves, one at a time, with those timings in src/data/visitors.json. She waits at the Living room front door. She does not come in or leave yet; that is DH-021 and DH-023. The frozen estimate stays 3. Playtest (8 December 2026, America/Vancouver): Lila appeared after 30 seconds as expected. Playtest result (pass) on the Android tablet. His 5 minutes was that playtest. Reported in the Grok Build client, Dec 8, 2026, about 11:04 PM PT. Merged 8 December 2026, 11:24 PM PT (PR #35). The 5 minutes were recorded by follow-up PR #36, merged 11:36 PM PT. Actual runs 1, rework 0, gap -2. Estimate 3 vs actual 1 returns 2 runs.

#### Open questions

- [ ] How often should visitors arrive? Proposal: the first visitor 30 seconds after the house appears, then 60 seconds after each one leaves, one at a time, with the timings in src/data/visitors.json. Default if unanswered: use that proposal.

```gherkin
Feature: DH-020 A visitor arrives at the front door

  Scenario: A visitor arrives
    Given the house has been showing for the first-arrival time and no visitor is here
    When the time is up
    Then a visiting doll in different colours from mine appears at the front door
    And a doorbell icon pops up over the door for one second
    And her name is shown above her

  Scenario: One at a time
    Given a visitor is in the house
    When I wait
    Then no second visitor arrives

  Scenario: Different visitors
    Given src/data/visitors.json lists three visitor types
    When several visitors arrive over time
    Then each of the three types comes in turn
```

---

### DH-021 — A visitor goes to the things they like

| | |
|---|---|
| **As a** | child |
| **I want** | visitors to walk to the furniture they like |
| **So that** | I can see my furnishing choices matter |

**Parent:** F-04.02 · **Priority:** Must · **State:** Done · **Estimate:** 5 · **Depends on:** DH-020, DH-012

**Estimate reason:** Medium ambiguity (how tastes match), four systems (visitor behaviour, tags, pathing, items), medium feel, target choice is unit-testable.

**Note:** Assumption: tastes match the tags on items (cozy, kitchen, books). A visitor uses up to three matching pieces for about four seconds each, nearest first. Moved to Testing on 8 December 2026 (America/Vancouver). Andrew asked to build it while DH-020 was still Testing. She comes in when the doorbell finishes, walks to the nearest liked pieces (using the stairs when she must), and stays beside each for useMs in src/data/visitors.json. With nothing she likes she walks to the middle of the Living room and looks around for lookAroundMs. Nothing scolds her. Moving a piece she is walking to sends her to its new spot, or to a nearer liked piece. She does not speak (DH-022) or leave (DH-023). The frozen estimate stays 5. Close-out 9 December 2026 (America/Vancouver): Done, as PR #37 recorded it. Playtest result (pass) on the Android tablet: he did all three tablet checks in the PR, and Lila did everything as described. His 20 minutes was that playtest. Reported by Andrew Rose in Grok Bot chat, Dec 9, 2026, 12:08 AM PT. Actual runs 1, rework 0, gap -4. Estimate 5 vs actual 1 returns 4 runs. It is the eighth Done story in the Gray box prototype done milestone (8 of 20). DH-013, DH-014, DH-043, DH-015 and DH-020 are Done.

```gherkin
Feature: DH-021 A visitor goes to the things they like

  Scenario: Go to a liked piece
    Given a visitor who likes books has arrived and a bookshelf is in the house
    When she comes in
    Then she walks to the bookshelf, using the stairs if needed
    And she stays beside it for about four seconds doing a simple using movement

  Scenario: Several liked pieces
    Given more than one matching piece is in the house
    When she finishes with one
    Then she moves on to the next nearest, up to three in all

  Scenario: Nothing she likes
    Given no piece matches her tastes
    When she comes in
    Then she wanders to the middle of the Living room and looks around for a few seconds
    And nothing tells her off or tells me I failed

  Scenario: I move a piece
    Given she is walking to a liked piece
    When I move it
    Then she heads for its new spot or picks another
```

---

### DH-022 — A visitor shows how the visit feels

| | |
|---|---|
| **As a** | child |
| **I want** | to see and read what a visitor thinks |
| **So that** | I understand why a guest was happy without a lecture |

**Parent:** F-04.02 · **Priority:** Must · **State:** Done · **Estimate:** 3 · **Depends on:** DH-021

**Estimate reason:** Low-medium ambiguity (wording), text bubble plus data, low novelty, high feel because it must read warmly, hard to check automatically.

**Note:** Moved to Testing on 9 December 2026 (America/Vancouver). When she starts using a piece she likes, a cream speech bubble shows a warm line from src/data/visitors.json and a simple yellow happy face. A lamp says "Ooh, a cosy lamp!". The words are at least 20 CSS px at the starting zoom. The bubble stays for speechMs (2500 milliseconds, between two and three seconds), then goes away while she is still beside the piece. With nothing she likes, the bubble says "What a lovely house!" while she looks around. No line uses a negative word. She does not leave (DH-023). The frozen estimate stays 3. Close-out 9 December 2026 (America/Vancouver): Done. Playtest result (pass) on the Android tablet: he did all three tablet checks in the PR and everything met his expectations. Check 1: a Lamp in the Living room, Lila walks to it, the bubble says "Ooh, a cosy lamp!" with a yellow happy face and fades while she is still beside the lamp. Check 2: with nothing cozy placed she walks to the middle of the Living room and the bubble says "What a lovely house!", with nothing scolding her. Check 3: the words are easy to read at the starting zoom, pinch and scrolling still work, and a reload starts a fresh house. His 15 minutes was that playtest. Reported by Andrew Rose in Grok Bot chat, Dec 9, 2026, 10:01 AM PT. Actual runs 1, rework 0, gap -2. Estimate 3 vs actual 1 returns 2 runs. It is the ninth Done story in the Gray box prototype done milestone (9 of 20).

```gherkin
Feature: DH-022 A visitor shows how the visit feels

  Scenario: A happy bubble
    Given a visitor is using a piece she likes
    When she starts
    Then a speech bubble shows a warm line from src/data/visitors.json, for example “Ooh, a cosy lamp!”, with a happy picture
    And the text is easy to read at the starting zoom, at least 20 CSS px
    And it stays for two to three seconds

  Scenario: A neutral bubble
    Given a visitor has nothing she likes
    When she looks around
    Then her bubble says something kind like “What a lovely house!”
    And no bubble ever uses a negative word
```

---

### DH-023 — A visitor says goodbye and leaves

| | |
|---|---|
| **As a** | child |
| **I want** | visitors to say goodbye and leave |
| **So that** | each visit feels finished and the door is free for the next |

**Parent:** F-04.02 · **Priority:** Must · **State:** Done · **Estimate:** 2 · **Depends on:** DH-022

**Estimate reason:** Low ambiguity, simple end of the visit sequence, low novelty, low feel, the timer reset is unit-testable.

**Note:** Moved to Testing on 9 December 2026 (America/Vancouver). When her visit is finished she stands still and a cream bubble says "Goodbye, and thank you!" for speechMs, with a yellow happy face. Then she walks until she meets the front door and fades over fadeMs while she passes through it, and no visitor is left in the house. The next countdown uses afterLeaveMs from DH-020, starting at the moment she finishes fading. A reload starts fresh. The frozen estimate stays 2. Playtest fix the same day: she was fading at the waiting spot, short of the door. She now keeps walking until her body meets the door, then fades while she walks through it. Close-out 9 December 2026 (America/Vancouver): Done. Playtest result (pass) on the Android tablet: he completed the checks and everything met his expectations. Check 1: after her visit Lila says "Goodbye, and thank you!", walks to the front door, fades through it, and no visitor is left in the house. Check 2: about 60 seconds after she fades Nia arrives at the front door and nobody else arrives while Lila is in the house. Check 3: a reload starts a fresh house with no visitor until about 30 seconds. His 20 minutes was across both iterations of the story. The front door is in the Living room. In the first iteration Lila moved toward the door but vanished about a doll width and a half before reaching it, so it looked like she teleported out of the Living room. After the fix she walks to the door, touches it and fades out, so she looks like she leaves through the door. After that fix it met his expectations. Reported by Andrew Rose in Grok Bot chat, Dec 9, 2026, 12:26 PM PT. Andrew clarified the first iteration in Grok Bot chat, Dec 9, 2026, 12:32 PM PT. Actual runs 2, rework 1, gap 0. Estimate 2 vs actual 2 returns 0 runs. It is the tenth Done story in the Gray box prototype done milestone (10 of 20).

```gherkin
Feature: DH-023 A visitor says goodbye and leaves

  Scenario: Leaving
    Given a visitor has finished her visit
    When she is done
    Then her bubble says goodbye and thank you
    And she walks to the front door and fades out
    And no visitor is left in the house

  Scenario: Next arrival
    Given she has left
    When the arrival rule from DH-020 applies
    Then the countdown to the next visitor starts
```

---

## F-04.03 — Earning fame

A good visit earns fame; a quiet visit is still kind.

### DH-024 — A happy visit earns fame

| | |
|---|---|
| **As a** | child |
| **I want** | to earn fame when a visitor enjoyed my house |
| **So that** | I feel rewarded for a nice house |

**Parent:** F-04.03 · **Priority:** Must · **State:** Done · **Estimate:** 3 · **Depends on:** DH-023, DH-019

**Estimate reason:** Low-medium ambiguity (amounts), links visits to the fame bar, low novelty, high feel because the reward has to be satisfying, amounts are unit-testable.

**Note:** Moved to Testing on 9 December 2026 (America/Vancouver), PR #41. When she leaves after using liked pieces, fame rises by that count times likedPieceFame from src/data/fame.json. Two pieces at the default 5 show a floating +10 star from her up to the fame bar, and the number counts up over about one second. A visit that used nothing she likes pays nothing yet (that is DH-025). Changing likedPieceFame and reloading pays the new amount with no code edit. The frozen estimate stays 3. Close-out 9 December 2026 (America/Vancouver): Done. Playtest result (pass) on the Android tablet: he saw the dolls come in, interact with the objects, and when they left they credited fame into the fame bank; two items paid ten fame and one item paid five fame, so five fame per item interacted with. His 10 minutes was that playtest. Reported by Andrew Rose in Grok Bot chat, Dec 9, 2026, 2:58 PM PT. Actual runs 1, rework 0, gap -2. Estimate 3 vs actual 1 returns 2 runs. It is the eleventh Done story in the Gray box prototype done milestone (11 of 20). The PR's tablet check 2 was wrong because the next guest, Nia, likes kitchen pieces (Stove, Fridge, Table), not the cosy Lamp and Plant, so she would pay nothing. The corrected check adds a Stove or Fridge to the Kitchen; Nia uses it; a gold +5 ★ rises and fame counts from 10 to 15.

**Note:** Fame per liked piece comes from src/data/fame.json (default 5, set up in DH-019). See FD-03.

```gherkin
Feature: DH-024 A happy visit earns fame

  Scenario: Fame rises
    Given a visitor used two pieces she likes and likedPieceFame in src/data/fame.json is 5
    When she leaves
    Then a floating +10 star rises from her to the fame bar
    And the fame number goes up by two times the likedPieceFame value in the config

  Scenario: It counts up
    Given fame has just been earned
    When I watch the fame bar
    Then the number counts up over about one second

  Scenario: Amounts come from the config
    Given likedPieceFame is set in src/data/fame.json
    When I change it and reload
    Then the next visit pays the new amount with no code edit
```

---

### DH-025 — A quiet visit is still a kind visit

| | |
|---|---|
| **As a** | child |
| **I want** | a visit where nobody found anything to do to end warmly |
| **So that** | I never feel I did something wrong |

**Parent:** F-04.03 · **Priority:** Should · **State:** Done · **Estimate:** 2 · **Depends on:** DH-024

Andrew asked to build this on 11 December 2026 (America/Vancouver), so the deferral after Gray box prototype done was lifted for this story only. At that moment DH-017, DH-018, DH-038, DH-039, DH-040 and DH-042 were still waiting on that gate, and DH-031 was still Deferred: waiting for more UI ideas from playtesting. The gate was lifted and DH-031 was Cut later the same day. Those stories stay Draft. DH-031 is Cut. The frozen estimate stays 2.

**Estimate reason:** Low ambiguity, a small variation on DH-024, low novelty, low feel, checkable by unit test.

**Note:** Moved to Testing on 11 December 2026 (America/Vancouver), PR #53. When she leaves after finding nothing she likes, she says "Goodbye, and thank you!" and fame rises by quietVisitFame from src/data/fame.json (default 1). A gold floating +1 star rises from her to the fame bar and the number counts up over about one second, the same style as a happy visit. No red colour, sad picture or failure message appears. A happy visit still pays the count of liked pieces times likedPieceFame. Changing quietVisitFame and reloading pays the new amount with no code edit. The frozen estimate stays 2. Recorded by bc-df909670-5bf4-55ef-b761-25f8f1aa29a4 (https://cursor.com/agents/bc-df909670-5bf4-55ef-b761-25f8f1aa29a4). Quiet-visit fame comes from src/data/fame.json (default 1, set up in DH-019). See FD-03. Close-out 11 December 2026 (America/Vancouver): Done. Playtest result (pass) on the tablet: as expected, when there was nothing in the house, when the other doll came to visit they left and just gave one star for fame. Then if a doll comes in and there's something that the doll likes to interact with, it will leave five fame per item. So all that's as expected. His 10 minutes was that playtest. Reported by Andrew Rose in Grok Bot chat, Dec 11, 2026, 2:52 PM PT. Actual runs 1, rework 0, gap -1. Estimate 2 vs actual 1 returns 1 run. It is a baseline story outside the Gray box prototype done milestone, which stays 19 of 20.

```gherkin
Feature: DH-025 A quiet visit is still a kind visit

  Scenario: A quiet visit
    Given a visitor found nothing she likes and quietVisitFame in src/data/fame.json is 1
    When she leaves
    Then she says a warm goodbye
    And the fame bar shows the quiet-visit amount from the config in the same friendly style
    And no red colour, sad picture or failure message appears
```

---
