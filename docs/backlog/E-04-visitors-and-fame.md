# E-04 — Visitors and Fame

Visiting dolls with tastes make the child’s furnishing choices matter, and pay out fame.

Back to [INDEX](INDEX.md) · [CONVENTIONS](CONVENTIONS.md)

## F-04.01 — Fame bar

A visible fame total.

### DH-019 — See my fame

| | |
|---|---|
| **As a** | child |
| **I want** | to see how famous my house is |
| **So that** | I know how close I am to something new |

**Parent:** F-04.01 · **Priority:** Must · **State:** Ready · **Estimate:** 2 · **Depends on:** DH-002

**Estimate reason:** Low ambiguity, one HUD element plus a small JSON config, low novelty, no feel, the value and the file are checkable.

**Note:** This story creates src/data/fame.json with defaults from FD-03: likedPieceFame 5, quietVisitFame 1, readingNookCost 30. Later fame stories read from this file.

#### Open questions

- [ ] Is a hidden, dev-build-only long-press on the fame bar (three seconds adds 10 fame) acceptable as a test helper? It is absent from the production build. Default if unanswered: yes, include it on dev builds only.

```gherkin
Feature: DH-019 See my fame

  Scenario: The fame bar
    Given the house is on screen
    When I look at the top of the screen
    Then a fame bar with a star and the number 0 is visible
    And it stays in place when I scroll or zoom
    And it is at least 48 CSS px tall and does not cover other buttons

  Scenario: Fame config
    Given a fresh project after this story
    When I open src/data/fame.json
    Then it lists likedPieceFame, quietVisitFame and readingNookCost
    And the defaults are 5, 1 and 30

  Scenario: Test helper
    Given I am on a dev build
    When I long-press the fame bar for three seconds
    Then 10 fame is added and the number updates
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

**Parent:** F-04.02 · **Priority:** Must · **State:** Draft · **Estimate:** 3 · **Depends on:** DH-009

**Estimate reason:** High ambiguity (how often visitors come), timers plus spawning plus data, low novelty, medium feel because it must not feel like a timer; timers are unit-testable.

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

**Parent:** F-04.02 · **Priority:** Must · **State:** Ready · **Estimate:** 5 · **Depends on:** DH-020, DH-012

**Estimate reason:** Medium ambiguity (how tastes match), four systems (visitor behaviour, tags, pathing, items), medium feel, target choice is unit-testable.

**Note:** Assumption: tastes match the tags on items (cozy, kitchen, books). A visitor uses up to three matching pieces for about four seconds each, nearest first.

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

**Parent:** F-04.02 · **Priority:** Must · **State:** Ready · **Estimate:** 3 · **Depends on:** DH-021

**Estimate reason:** Low-medium ambiguity (wording), text bubble plus data, low novelty, high feel because it must read warmly, hard to check automatically.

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

**Parent:** F-04.02 · **Priority:** Must · **State:** Ready · **Estimate:** 2 · **Depends on:** DH-022

**Estimate reason:** Low ambiguity, simple end of the visit sequence, low novelty, low feel, the timer reset is unit-testable.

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

**Parent:** F-04.03 · **Priority:** Must · **State:** Ready · **Estimate:** 3 · **Depends on:** DH-023, DH-019

**Estimate reason:** Low-medium ambiguity (amounts), links visits to the fame bar, low novelty, high feel because the reward has to be satisfying, amounts are unit-testable.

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

**Parent:** F-04.03 · **Priority:** Should · **State:** Ready · **Estimate:** 2 · **Depends on:** DH-024

**Estimate reason:** Low ambiguity, a small variation on DH-024, low novelty, low feel, checkable by unit test.

**Note:** Quiet-visit fame comes from src/data/fame.json (default 1, set up in DH-019). See FD-03.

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
