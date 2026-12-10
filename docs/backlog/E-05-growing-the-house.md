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

**Parent:** F-05.01 · **Priority:** Must · **State:** Done · **Estimate:** 2 · **Depends on:** DH-019

**Estimate reason:** Low ambiguity, one panel plus data, low novelty, little feel, the data check is automatic.

**Note:** The upgrade is Add the Reading Nook. Its cost comes from readingNookCost in src/data/fame.json (default 30, set up in DH-019). See FD-03. Moved to Testing on 9 December 2026 (America/Vancouver). Grow my house sits in the side menu under Furniture. The panel shows one card: a grey-box picture, the name Add the Reading Nook, the cost from readingNookCost, and the fame total. With less fame than the cost it says how many more, such as 30 more fame at the start and 15 more fame when fame is 15, and Buy is grey and does not press. Close hides the panel. Buy does not spend fame or open the room; that is DH-027. A reload starts at 0. The frozen estimate stays 2. Close-out 9 December 2026 (America/Vancouver): Done. Playtest result (pass) on the tablet: he was able to build up the fame and see that the expansion to the house was available. If he did not have enough fame, the option to buy is grayed out; when he did have enough fame, the option to buy is highlighted. This story only shows what fame can buy and does not place the room. His 10 minutes was that playtest. Reported by Andrew Rose in Grok Bot chat, Dec 9, 2026, 4:27 PM PT. Actual runs 1, rework 0, gap -1. Estimate 2 vs actual 1 returns 1 run. It is the thirteenth Done story in the Gray box prototype done milestone (13 of 20).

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

**Parent:** F-05.01 · **Priority:** Must · **State:** Done · **Estimate:** 5 · **Depends on:** DH-026, DH-024

**Estimate reason:** Low ambiguity, but it touches the shop, fame, house layout, walking and furniture placement together, with a celebration to get right.

**Note:** The Reading Nook fills the locked dimmed slot from DH-002. The cost comes from readingNookCost in src/data/fame.json (default 30). See FD-02 and FD-03. Moved to Testing on 9 December 2026 (America/Vancouver). Buy spends that cost, the fame bar shows the new total, the dimmed slot becomes the Reading Nook with a small sparkle, and the view glides until the room fills the screen. The doll and visitors can walk in, and furniture can be placed and moved there. The card then says You have it and cannot be bought again. A reload starts fresh, with the slot locked and fame at 0. The frozen estimate stays 5. Close-out 9 December 2026 (America/Vancouver): Done. Playtest result (pass) on the tablet: he was able to set an amount of fame while in debug mode, then purchase the new room, and it appeared as described in the user story. His 10 minutes was that playtest. Reported by Andrew Rose in Grok Bot chat, Dec 9, 2026, 8:50 PM PT. Actual runs 1, rework 0, gap -4. Estimate 5 vs actual 1 returns 4 runs. It is the fourteenth Done story in the Gray box prototype done milestone (14 of 20).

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

## F-05.02 - See what fame can buy beyond rooms

Show what fame could buy besides a room. Grey-box only, on the landscape tablet. Nothing is bought, spent or unlocked. Both stories are unestimated, unfunded Drafts outside the locked 96, and they are not in the 20-story Gray box prototype done milestone.

### DH-044 - See what fame can buy: doll apparel

| | |
|---|---|
| **As a** | child |
| **I want** | to see the clothes and outfits I could get for my doll with fame |
| **So that** | I know what I am saving for |

**Parent:** F-05.02 · **Priority:** Could · **State:** Draft · **Estimate:** TBD · **Depends on:** DH-026

Requested by Andrew Rose in Grok Bot chat, Dec 9, 2026, 4:27 PM PT.

**Estimate reason:** Unestimated. Not counted in the locked 96-run baseline or in the 50-run Gray box prototype done milestone.

**Note:** A shop button for doll clothes and outfits opens a panel of apparel cards. Each card has a grey-box picture, a name, the fame cost from data, and the fame the child has. With less fame than the cost, the card says how many more in a friendly way and Buy is grey, not red. With enough fame, Buy is highlighted, but a tap does not spend fame or give the doll the item. Close returns to the house. Grey-box only, landscape tablet, show only. Unfunded. A change-controlled addition outside the locked 96, not funded from banked runs, and not in the 20-story Gray box prototype done milestone.

#### Open questions

- [ ] Which apparel items and costs should the panel list? Default if unanswered: a short list in data, sized later.

```gherkin
Feature: DH-044 See what fame can buy: doll apparel

  Scenario: Open the clothes shop
    Given the house is on screen
    When I tap the shop button for doll clothes and outfits (at least 64 CSS px)
    Then a panel opens with apparel cards
    And each card shows a grey-box picture, a name, the fame cost from data, and the fame I have

  Scenario: Not enough fame yet
    Given my fame is less than a card's cost
    When I look at that card
    Then it says how much more fame is needed in a friendly way, for example 15 more fame if the cost is 30 and I have 15
    And the Buy button is grey, not red

  Scenario: Enough fame
    Given my fame is at least a card's cost
    When I look at that card
    Then the Buy button is highlighted
    And tapping Buy does not spend fame or give my doll the item

  Scenario: Close the panel
    Given the panel is open
    When I tap the close button
    Then the panel closes and I am back at the house
```

---

### DH-045 - See what fame can buy: furnishings and decoration

| | |
|---|---|
| **As a** | child |
| **I want** | to see the furniture and decorations I could get for my home with fame |
| **So that** | I know what I am saving for |

**Parent:** F-05.02 · **Priority:** Could · **State:** Draft · **Estimate:** TBD · **Depends on:** DH-026

Requested by Andrew Rose in Grok Bot chat, Dec 9, 2026, 4:27 PM PT.

**Estimate reason:** Unestimated. Not counted in the locked 96-run baseline or in the 50-run Gray box prototype done milestone.

**Note:** A shop button for home furnishings and decorations opens a panel of cards. Each card has a grey-box picture, a name, the fame cost from data, and the fame the child has. With less fame than the cost, the card says how many more in a friendly way and Buy is grey, not red. With enough fame, Buy is highlighted, but a tap does not spend fame or place the item. Close returns to the house. Grey-box only, landscape tablet, show only. Unfunded. A change-controlled addition outside the locked 96, not funded from banked runs, and not in the 20-story Gray box prototype done milestone.

#### Open questions

- [ ] Which furnishings and decoration effects should the panel list? Default if unanswered: a short list in data, sized later.

```gherkin
Feature: DH-045 See what fame can buy: furnishings and decoration

  Scenario: Open the furnishings shop
    Given the house is on screen
    When I tap the shop button for home furnishings and decorations (at least 64 CSS px)
    Then a panel opens with cards
    And each card shows a grey-box picture, a name, the fame cost from data, and the fame I have

  Scenario: Not enough fame yet
    Given my fame is less than a card's cost
    When I look at that card
    Then it says how much more fame is needed in a friendly way, for example 15 more fame if the cost is 30 and I have 15
    And the Buy button is grey, not red

  Scenario: Enough fame
    Given my fame is at least a card's cost
    When I look at that card
    Then the Buy button is highlighted
    And tapping Buy does not spend fame or place the item

  Scenario: Close the panel
    Given the panel is open
    When I tap the close button
    Then the panel closes and I am back at the house
```

---
