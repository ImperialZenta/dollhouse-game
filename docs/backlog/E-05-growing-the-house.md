# E-05 — Growing the House

Spend fame on a new room so the child sees progress in the house.

Back to [INDEX](INDEX.md) · [CONVENTIONS](CONVENTIONS.md)

## F-05.01 — Spend fame on a room

See the one upgrade and buy it.

### DH-026 — See what fame can buy

| | |
|---|---|
| **As a** | child |
| **I want** | to look at the one thing I can save fame for |
| **So that** | I know what I am working toward |

**Parent:** F-05.01 · **Priority:** Must · **State:** Testing · **Estimate:** 2 · **Depends on:** DH-019

**Estimate reason:** Low ambiguity, one panel plus data, low novelty, little feel, the data check is automatic.

**Note:** The upgrade is Add the Reading Nook. Its cost comes from readingNookCost in src/data/fame.json (default 30, set up in DH-019). See FD-03. Moved to Testing on 9 December 2026 (America/Vancouver). Grow my house sits in the side menu under Furniture. The panel shows one card: a grey-box picture, the name Add the Reading Nook, the cost from readingNookCost, and the fame total. With less fame than the cost it says how many more, such as 30 more fame at the start and 15 more fame when fame is 15, and Buy is grey and does not press. Close hides the panel. Buy does not spend fame or open the room; that is DH-027. A reload starts at 0. The frozen estimate stays 2.

```gherkin
Feature: DH-026 See what fame can buy

  Scenario: Open the shop
    Given the house is on screen
    When I tap the Grow my house button (at least 64 CSS px)
    Then a panel opens with one upgrade card showing a picture, its name, the cost from src/data/fame.json, and my fame total

  Scenario: Not enough fame yet
    Given my fame is less than the cost in the config
    When I look at the card
    Then it says how much more fame is needed in a friendly way, for example 15 more fame if the cost is 30 and I have 15
    And the Buy button is greyed out, not red

  Scenario: Close the panel
    Given the panel is open
    When I tap the close button
    Then the panel closes
```

---

### DH-027 — Add a new room with fame

| | |
|---|---|
| **As a** | child |
| **I want** | to spend my fame to add a new room |
| **So that** | I can see my house grow |

**Parent:** F-05.01 · **Priority:** Must · **State:** Ready · **Estimate:** 5 · **Depends on:** DH-026, DH-024

**Estimate reason:** Low ambiguity, but it touches the shop, fame, house layout, walking and furniture placement together, with a celebration to get right.

**Note:** The Reading Nook fills the locked dimmed slot from DH-002. The cost comes from readingNookCost in src/data/fame.json (default 30). See FD-02 and FD-03.

```gherkin
Feature: DH-027 Add a new room with fame

  Scenario: Buy the room
    Given my fame is at least the cost in src/data/fame.json and the shop panel is open
    When I tap Buy
    Then the cost is taken from my fame and the bar updates
    And the dimmed locked slot becomes a real Reading Nook with a small sparkle
    And the view glides to show it

  Scenario: Use the new room
    Given the room has been added
    When I walk my doll in or place furniture there
    Then my doll and visitors can walk into it
    And I can place and move furniture in it

  Scenario: Only once
    Given I have bought the upgrade
    When I open the shop again
    Then the card says I have it and cannot be bought again
```

---
