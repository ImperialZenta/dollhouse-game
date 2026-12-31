# E-06 — Ready for the Playroom

Save progress and make the alpha safe and simple to hand to a child.

Back to [INDEX](INDEX.md) · [CONVENTIONS](CONVENTIONS.md)

## F-06.01 — Saved progress

The game saves on the device and picks up where the child left off.

### DH-028 — Progress saves on this tablet

| | |
|---|---|
| **As a** | child |
| **I want** | my house to be saved by itself |
| **So that** | I do not lose what I made |

**Parent:** F-06.01 · **Priority:** Must · **State:** Done · **Estimate:** 3 · **Depends on:** DH-013, DH-015, DH-027

**Estimate reason:** Low ambiguity, one system but it touches every other system’s state, low feel, the save record is unit-testable.

**Note:** Saving stays late (FD-01). Because earlier stories ship without a save layer, this story retrofits the write across them: doll looks and position, furniture type, room, spot and colour, fame, and the Reading Nook unlock. Moved to Testing on 9 December 2026 (America/Vancouver). A change writes one browser-storage record and a small check mark flashes. Nothing is sent off the tablet. If storage is blocked, play continues and a note says progress cannot be saved here, once. A reload still starts fresh until DH-029. The frozen estimate stays 3. Close-out 10 December 2026 (America/Vancouver): Done. Playtest result (pass) on the tablet: he sees the green checks appearing when he does actions around the house. His 5 minutes was that playtest. Reported by Andrew Rose in Grok Bot chat, Dec 10, 2026, 4:45 PM PT. Actual runs 1, rework 0, gap -2. Estimate 3 vs actual 1 returns 2 runs. It is the fifteenth Done story in the Gray box prototype done milestone (15 of 20).

```gherkin
Feature: DH-028 Progress saves on this tablet

  Scenario: Saving
    Given I have made my doll, placed and coloured furniture, earned fame and bought the room
    When a change happens
    Then one save record in the browser storage holds my doll’s looks and spot, each piece’s type, room, spot and colour, my fame, and the upgrade
    And a small check mark flashes for a moment

  Scenario: Nothing leaves the tablet
    Given the game is saving
    When I watch the browser network panel
    Then no request is made when saving

  Scenario: Storage not available
    Given the browser will not allow saving
    When I play
    Then the game keeps working
    And a gentle note says progress cannot be saved here, shown once
```

---

### DH-029 — Pick up where I left off

| | |
|---|---|
| **As a** | child |
| **I want** | to come back to my house just as I left it |
| **So that** | I can keep playing tomorrow |

**Parent:** F-06.01 · **Priority:** Must · **State:** Done · **Estimate:** 2 · **Depends on:** DH-028

**Estimate reason:** Low ambiguity, the reverse of DH-028, low novelty, no feel, unit-testable.

**Note:** Moved to Testing on 10 December 2026 (America/Vancouver). A reload reads the one browser-storage record from DH-028. The house shows the same furniture in the same places and colours, the same fame, and the bought Reading Nook. The doll is in the same room wearing the same looks, and Make your doll is not shown. A damaged record starts fresh without crashing. A visitor who was in the house is not restored, and the arrival countdown starts again. The frozen estimate stays 2. Close-out 11 December 2026 (America/Vancouver): Done. Playtest result (pass) on the tablet: he was able to close the browser after setting up the doll, placing furniture, buying the new room then closing the browser. Opening the browser again picks up where he left off. His 10 minutes was that playtest. Reported by Andrew Rose in Grok Bot chat, Dec 11, 2026, 9:13 AM PT. Actual runs 1, rework 0, gap -1. Estimate 2 vs actual 1 returns 1 run. It is the sixteenth Done story in the Gray box prototype done milestone (16 of 20).

```gherkin
Feature: DH-029 Pick up where I left off

  Scenario: Reload
    Given I have a saved game
    When I reload the page
    Then the house shows the same furniture in the same places and colours, the same fame and the bought room
    And my doll is in the same room wearing the same looks
    And the Make your doll screen is not shown

  Scenario: Old or damaged save
    Given the save record is damaged
    When I open the game
    Then the game starts fresh without crashing

  Scenario: Visitors
    Given a visitor was in the house when I left
    When I reload
    Then she is not restored and the arrival countdown starts again
```

---

### DH-030 — Start a new house

| | |
|---|---|
| **As a** | grown-up playtester |
| **I want** | to wipe the game and start again |
| **So that** | I can playtest from the beginning |

**Parent:** F-06.01 · **Priority:** Should · **State:** Done · **Estimate:** 2 · **Depends on:** DH-028

**Estimate reason:** Low ambiguity, a menu plus a hold-to-confirm button, low novelty, small feel, the reset is checkable.

**Note:** Moved to Testing on 11 December 2026 (America/Vancouver). A gear button on the side menu (at least 48 CSS px) opens a menu. Pressing and holding Start a new house for three seconds clears the one browser-storage save. Make your doll appears, fame is 0, and the house is empty, with the Reading Nook locked again. Lifting the finger before three seconds leaves the save as it was. The frozen estimate stays 2. Close-out 11 December 2026 (America/Vancouver): Done. Playtest result (pass) on the tablet: he was able to use the cogwheel gear on the menu, hold for three seconds on start a new house, and it erased the previous house that he had with stuff in it as expected, and cleaned it out and brought him a new house. His 5 minutes was that playtest. Reported by Andrew Rose in Grok Bot chat, Dec 11, 2026, 10:03 AM PT. Actual runs 1, rework 0, gap -1. Estimate 2 vs actual 1 returns 1 run. It is the seventeenth Done story in the Gray box prototype done milestone (17 of 20).

```gherkin
Feature: DH-030 Start a new house

  Scenario: Hold to confirm
    Given I have opened the menu from the gear button (at least 48 CSS px)
    When I press and hold Start a new house for three seconds
    Then the saved game is cleared
    And the Make your doll screen appears with an empty house and 0 fame

  Scenario: Let go early
    Given I am holding the button
    When I lift my finger before three seconds
    Then nothing is cleared
```

---

## F-06.02 — Playtest readiness

Finger-friendly, private, and rebuildable from a clean install.

### DH-031 — Comfortable for small fingers

| | |
|---|---|
| **As a** | child aged 5 to 10 |
| **I want** | every button to be easy to hit |
| **So that** | I do not get frustrated |

**Parent:** F-06.02 · **Priority:** Should · **State:** Cut · **Estimate:** 2 · **Depends on:** DH-027, DH-030

**Note:** Cut, not Done. Andrew Rose decided not to do DH-031 because his daughter played the current gray box game without problems. Reported by Andrew Rose in Grok Bot chat, Dec 11, 2026, 8:01 PM PT. Actual runs 0, rework 0, Andrew's time 0 minutes, Cursor cost $0. The frozen estimate stays 2 inside the locked 96-run baseline. Cutting it returns 2 estimated runs to spendable, which goes from 39 to 41. Reserve stays 8. The baseline stays 96. Banked on Done baseline stories stays 52 (86 - 34). The baseline Done running total stays 86 estimated, 34 actual, $185.76 list, 375 minutes. Combined Done totals stay 102 estimated, 40 actual, $214.86 list, 410 minutes. The Gray box prototype done milestone is Complete / Reached on 11 December 2026 (America/Vancouver): 19 of 19 built stories Done, with DH-031 cut from the original 20. Recorded by bc-59e470c4-9e60-5481-a7a2-0979c67330e8 (https://cursor.com/agents/bc-59e470c4-9e60-5481-a7a2-0979c67330e8) in https://github.com/ImperialZenta/dollhouse-game/pull/55.

**Estimate reason:** Medium ambiguity (what counts as comfortable), touches every screen, low novelty, no new feel, a size check script is automatic.

```gherkin
Feature: DH-031 Comfortable for small fingers

  Scenario: Sizes
    Given every button, swatch, tray piece and pop-up button in the game
    When a dev check lists the size of each
    Then all are at least 48 by 48 CSS px
    And the main buttons (lock, furniture, Grow my house, Done, Tap to play) are at least 64 by 64
    And neighbouring buttons are at least 8 px apart

  Scenario: A real child
    Given a child aged 5 to 10 holds the tablet
    When she plays for ten minutes
    Then she can open the tray, place a piece and lock a room without help
```

---

### DH-032 — Private by design

| | |
|---|---|
| **As a** | parent |
| **I want** | the game to collect nothing about my child |
| **So that** | I can trust it |

**Parent:** F-06.02 · **Priority:** Must · **State:** Done · **Estimate:** 1 · **Depends on:** DH-001

**Estimate reason:** Low ambiguity, a check rather than new behaviour, no novelty, no feel, fully automatic.

**Note:** Moved to Testing on 11 December 2026 (America/Vancouver). A check of the source and of the built game: the only network requests are for the game's own files, there is no account, sign-in, analytics, advertising or third-party script, and the only data stored in the browser is the save record. The frozen estimate stays 1. Close-out 11 December 2026 (America/Vancouver): Done. Andrew signed off without a tablet playtest: "I'm not going to test. There are no play changes. Let's close it out." His hands-on time was 0 minutes. Reported by Andrew Rose in Grok Bot chat, Dec 11, 2026, 10:49 AM PT. Actual runs 1, rework 0, gap 0. Estimate 1 vs actual 1 returns 0 runs. It is the eighteenth Done story in the Gray box prototype done milestone (18 of 20).

```gherkin
Feature: DH-032 Private by design

  Scenario: No network use
    Given the built game is running
    When I play for five minutes with the browser network panel open
    Then the only requests are for the game’s own files

  Scenario: No tracking in the code
    Given the source code
    When I search it
    Then there is no account, sign-in, analytics, advertising or third-party script
    And the only data stored in the browser is the save record
```

---

### DH-033 — Rebuild from a clean install

| | |
|---|---|
| **As a** | grown-up playtester |
| **I want** | to rebuild the game from nothing using only the README |
| **So that** | the alpha can be tried on any computer |

**Parent:** F-06.02 · **Priority:** Must · **State:** Done · **Estimate:** 1 · **Depends on:** DH-031, DH-032

**Estimate reason:** Low ambiguity, documentation checked by following it, no novelty, no feel, scriptable.

**Note:** Moved to Testing on 11 December 2026 (America/Vancouver). The README is the only setup a fresh clone needs: Node 24, `npm install`, the dev server, `npm run build`, the preview, and the Network address on a tablet. It names Node 24, Android Chrome on the same Wi-Fi, iPad Safari and Add to Home Screen, and holding Start a new house to start fresh. It ends with the out-of-scope checklist from docs/02-alpha-scope.md. Andrew asked for this story while DH-031 is still Ready. The frozen estimate stays 1. Close-out 11 December 2026 (America/Vancouver): Done. Andrew reviewed it without playing: "There are no playtest items here. I spent 5 minutes reviewing, but not playing. Do log those 5 min." His hands-on time was 5 minutes of review. Reported by Andrew Rose in Grok Bot chat, Dec 11, 2026, 11:53 AM PT. Actual runs 1, rework 0, gap 0. Estimate 1 vs actual 1 returns 0 runs. It is the nineteenth Done story in the Gray box prototype done milestone (19 of 20).

```gherkin
Feature: DH-033 Rebuild from a clean install

  Scenario: Follow the README
    Given a fresh clone on a computer with only Node installed
    When I follow the README and nothing else
    Then install, dev server, build, preview and opening it on the tablet all work with no undocumented step

  Scenario: README contents
    Given the README
    When I read it
    Then it names the Node version, how to open the game on Android over Wi-Fi, how to try iPad Safari and the Home Screen, and how to start fresh
    And it ends with a checklist of the out-of-scope items from docs/02-alpha-scope.md for me to confirm none landed
```

---

## F-06.03 - App Store & Monetization

Native packaging, pack tags, a parental gate and pack tips. DH-048 is the Android Capacitor shell. DH-049, DH-050 and DH-051 are Ready, unfunded, and outside the locked 96. DH-058 and DH-059 are unestimated, unfunded Drafts for future paid packs. They are not in the alpha. Launch is free with no ads. There is no shop and no paid content at launch. Demand is tested with in-app PACK TIPS only.

### DH-048 - Native app shell (Capacitor Android)

| | |
|---|---|
| **As a** | parent |
| **I want** | the dollhouse to install as an offline Android app |
| **So that** | my child can play on the tablet without a browser address bar or a network |

**Parent:** F-06.03 · **Priority:** Could · **State:** Testing · **Estimate:** 5 · **Depends on:** DH-006, DH-029, DH-032

Decided by Andrew Rose in Grok Bot chat, Dec 19, 2026 (America/Vancouver). Detailed and estimated for Ready. Offline Capacitor Android build of the Vite/Phaser game with bundled local assets, and a test APK Andrew can install on his Android tablet. Landscape and fullscreen behave as the current game does. Save data on the tablet still works. iOS moves to a later story. No new story is created for iOS in this change. DH-006, DH-029 and DH-032 are Done, so State is Ready. Unfunded. A change-controlled addition outside the locked 96, not funded from banked runs, and not in the 20-story Gray box prototype done milestone.

**Estimate reason:** Medium ambiguity on WebView save, landscape lock and fullscreen inside Capacitor, a new Android toolchain on top of the Vite/Phaser build, several systems (web build, native shell, local assets, storage), low feel, the APK install is tablet-checked while the production web build stays checkable. Estimate 5.

**Note:** Wrap the existing Vite/Phaser production build with Capacitor for Android only. Bundle the local game assets so the installed app runs offline. Produce a test APK Andrew can sideload on his Android tablet. Landscape and fullscreen match DH-006. The one save record from DH-028 and DH-029 still restores on that tablet. No store listing, accounts, purchases, or iOS package in this story. iOS is later work and is not a new story here. Unfunded. Outside the locked 96.

```gherkin
Feature: DH-048 Native app shell (Capacitor Android)

  Scenario: Test APK installs on the Android tablet
    Given the Vite/Phaser production build succeeds
    When the Capacitor Android wrap produces a test APK
    Then Andrew can install that APK on his Android tablet
    And the dollhouse opens from the installed app

  Scenario: Offline with bundled local assets
    Given the test APK is installed
    And the tablet has no network
    When I open the dollhouse app
    Then the game runs from bundled local assets
    And it does not need a browser address bar

  Scenario: Landscape and fullscreen match the current game
    Given the installed app is open on the Android tablet
    When I hold the tablet sideways
    Then the house plays in landscape and fullscreen as the current game does
    When I hold the tablet upright
    Then the same turn-the-tablet prompt appears as in the current game

  Scenario: Save data on the tablet still works
    Given I have placed furniture, earned fame and the house has saved
    When I close the installed app and open it again
    Then the same furniture, fame and doll look come back
    And the save stays on this tablet

  Scenario: Checks stay green
    Given the Capacitor Android wrap is in the build
    When I run npm test and npm run smoke
    Then both commands pass
```

---

### DH-049 - Pack tagging data model

| | |
|---|---|
| **As a** | parent |
| **I want** | the catalog to tag starter items and name each future pack |
| **So that** | later pack tips can point at the right pack without locking play |

**Parent:** F-06.03 · **Priority:** Could · **State:** Ready · **Estimate:** 2 · **Depends on:** none

Decided by Andrew Rose in Grok Bot chat, Dec 30, 2026, 1:19 to 1:35 PM PT. Rewritten from the pack and entitlement placeholder. Moved to Ready on 30 December 2026 (America/Vancouver). Estimate 2 frozen at Ready. Unfunded. Outside the locked 96-run baseline. Launch is free with no ads. There is no shop and no paid content at launch. No locking is needed yet, because nothing is paid. No server, no website, no domain, no email waitlist, and no analytics or personal data.

**Estimate reason:** Low ambiguity after the Dec 30 rewrite: tag catalog items with packId and add a pack list of name, teaser text and tip product id. No locking. Few systems, familiar JSON, low feel, checkable with tests.

**Note:** Tag catalog items in src/data/ with packId, starter versus future packs. Add a pack list holding each future pack's name, teaser text and tip product id. Current catalog files include items.json, doll.json, looks.json, rooms.json and upgrades.json. Starter content keeps packId starter. Future packs named now are Beach House and Pet Store. No shop UI, no store billing, and no owned-versus-locked gate in this story. Unfunded. A change-controlled addition outside the locked 96.

#### Open questions

Resolved:

- [x] Does this story lock unpaid content? Resolved 30 December 2026 (America/Vancouver): no locking is needed yet, because nothing is paid. Folded into the acceptance criteria.
- [x] What does the pack list hold? Resolved 30 December 2026 (America/Vancouver): each future pack's name, teaser text and tip product id. Folded into the acceptance criteria.

```gherkin
Feature: DH-049 Pack tagging data model

  Scenario: Catalog items name a pack
    Given catalog JSON for houses, furniture, outfits and upgrades
    When I read an item
    Then it names a packId
    And starter content uses packId starter
    And a future pack item uses that pack's packId

  Scenario: Pack list for future packs
    Given the pack list
    When I read a future pack
    Then it has a name, teaser text and tip product id
    And Beach House and Pet Store are on that list

  Scenario: Play stays unlocked
    Given every catalog item has a packId
    When a child plays the starter house
    Then every current house, furniture piece and outfit stays playable
    And no item is locked or hidden for payment

  Scenario: Checks stay green
    Given the pack tags and pack list are in the build
    When I run npm test and npm run smoke
    Then both commands pass
```

---

### DH-050 - Kids Category Parental Gate

| | |
|---|---|
| **As a** | parent |
| **I want** | a grown-up check before any tip screen |
| **So that** | my child cannot open a tip by accident |

**Parent:** F-06.03 · **Priority:** Could · **State:** Ready · **Estimate:** 3 · **Depends on:** DH-049

Decided by Andrew Rose in Grok Bot chat, Dec 30, 2026, 1:19 to 1:35 PM PT. Rewritten from the parental-gate placeholder. Moved to Ready on 30 December 2026 (America/Vancouver). Estimate 3 frozen at Ready. Unfunded. Outside the locked 96-run baseline. Kids Category / Google Families compliant. iOS stays later.

**Estimate reason:** Low ambiguity now that the gate is a worded sum of two numbers from 4 to 9 on a number pad, with a new sum on each open and after a wrong answer. New overlay, medium feel, tablet-checked.

**Note:** A grown-up check before any tip screen. It shows a simple sum with both numbers written in words (for example 'seven plus five'), two numbers from 4 to 9, answered on a number pad. Every time the gate opens it shows a new random sum, and a wrong answer gets a new sum. Touch targets at least 48 CSS px, and 64 CSS px for the main confirm control. Close returns to play and does not open a tip screen. Unfunded. A change-controlled addition outside the locked 96.

#### Open questions

Resolved:

- [x] What does the grown-up check ask? Resolved 30 December 2026 (America/Vancouver): a simple sum with both numbers written in words, two numbers from 4 to 9, answered on a number pad. Every open shows a new random sum, and a wrong answer gets a new sum. Folded into the acceptance criteria.

```gherkin
Feature: DH-050 Kids Category Parental Gate

  Scenario: Gate before any tip screen
    Given a tip screen can be opened
    When that tip screen is chosen
    Then a grown-up check appears first
    And the tip screen does not open until the gate is passed

  Scenario: Worded sum on a number pad
    Given the grown-up check is open
    When I look at the sum
    Then both numbers are written in words, for example seven plus five
    And each number is from 4 to 9
    And I answer on a number pad
    And each pad key is at least 48 CSS px

  Scenario: New sum on each open
    Given I closed the grown-up check
    When I open it again
    Then it shows a new random sum

  Scenario: Wrong answer gets a new sum
    Given the grown-up check is open
    When I enter a wrong answer
    Then the tip screen stays closed
    And the gate shows a new random sum

  Scenario: Close leaves play unchanged
    Given the grown-up check is open
    When I tap Close
    Then the tip screen stays closed
    And I am back in the house

  Scenario: Checks stay green
    Given the parental gate is in the build
    When I run npm test and npm run smoke
    Then both commands pass
```

---

### DH-051 - Pack tips through Google Play

| | |
|---|---|
| **As a** | parent |
| **I want** | to leave a small tip for a future pack after a grown-up check |
| **So that** | we can see which packs families want, while the game stays free with no ads |

**Parent:** F-06.03 · **Priority:** Could · **State:** Ready · **Estimate:** 5 · **Depends on:** DH-048, DH-049, DH-050

Decided by Andrew Rose in Grok Bot chat, Dec 30, 2026, 1:19 to 1:35 PM PT. Renamed from In-App Purchases and Restore Purchases. Moved to Ready on 30 December 2026 (America/Vancouver). Estimate 5 frozen at Ready. Unfunded. Outside the locked 96-run baseline. Depends on DH-048 (still Testing), DH-049 and DH-050. Testing is not Done, so this story is not pulled until those three are Done. Android/Google Play only. iOS later. Addition from Andrew Rose, Dec 30, 2026, 1:42 PM PT, corrected at 1:43 PM PT: the public name is Buttonwood Dollhouse, and the permanent Android package is com.buttonwoodhouse.game. The frozen estimate stays 5.

**Estimate reason:** Medium ambiguity on RevenueCat Capacitor billing and Play Console setup, a new native purchase path on the DH-048 shell, several systems, low feel, and the tablet tip purchase needs Play Console prerequisites.

**Note:** The public name is Buttonwood Dollhouse. Use it for the store listing title and the Capacitor appName. The permanent Android app ID / package name is com.buttonwoodhouse.game. It replaces the placeholder com.dollhouse.game and can never change after the first Play upload. DH-051's build updates capacitor.config appId and appName to these values, along with the Android project's applicationId. Use RevenueCat via its Capacitor plugin (@revenuecat/purchases-capacitor), Android/Google Play only. Andrew's RevenueCat project is "Forxia Industries Corp.". It has only the default Test Store app so far, with no Google Play app yet. The docs do not record an account email or SDK key. One consumable tip product per pack, about $1.99 each, labelled like 'Help make the Beach House' and 'Help make the Pet Store'. The tip counts per product are the demand signal. Show the tips on a grown-up Thank you screen behind the DH-050 gate, with this message: 'Thank you for playing! This game is free with no ads. If you'd like more houses, furniture and outfits, leave a tip for the pack you want. If enough families do, new packs will come for a small fee.' No paywall, no subscriptions, no entitlements gating play, and no Customer Center. Restore Purchases is not needed for consumable tips, so it is dropped. The RevenueCat SDK key must come from build config or an env var, never committed. RevenueCat must be declared in the Google Play Data safety / Families forms. No server, no website, no domain, no email waitlist, and no analytics or personal data. Unfunded. A change-controlled addition outside the locked 96.

Prerequisites Andrew must do before the DH-051 tablet test: a Google Play Console developer account, the Play Console app created with package com.buttonwoodhouse.game and store listing title Buttonwood Dollhouse, the app's internal testing track, the tip products created in Play Console, and a RevenueCat project linked to the Google Play app. The RevenueCat project "Forxia Industries Corp." currently has only the default Test Store app, so the Google Play app still needs to be added and linked.

#### Open questions

Resolved:

- [x] Is launch a shop or paid unlock? Resolved 30 December 2026 (America/Vancouver): launch free with no ads. There is no shop and no paid content at launch. Demand is tested with in-app PACK TIPS only. Folded into the acceptance criteria.
- [x] Which store and SDK? Resolved 30 December 2026 (America/Vancouver): RevenueCat via @revenuecat/purchases-capacitor, Android/Google Play only. iOS later. Folded into the acceptance criteria.
- [x] Is Restore Purchases needed? Resolved 30 December 2026 (America/Vancouver): Restore Purchases is not needed for consumable tips, so drop it. Folded into the acceptance criteria.
- [x] What are the public name and Android package? Resolved 30 December 2026 (America/Vancouver): Buttonwood Dollhouse, and com.buttonwoodhouse.game. Corrected at 1:43 PM PT. Folded into the acceptance criteria.

```gherkin
Feature: DH-051 Pack tips through Google Play

  Scenario: Store listing and Android package
    Given the Play Console app is created with package com.buttonwoodhouse.game
    When DH-051's build updates the Android app
    Then capacitor.config appId is com.buttonwoodhouse.game
    And capacitor.config appName is Buttonwood Dollhouse
    And the Android project's applicationId is com.buttonwoodhouse.game
    And the store listing title is Buttonwood Dollhouse

  Scenario: Thank you screen behind the gate
    Given DH-050 has passed the grown-up check
    When the Thank you screen opens
    Then it shows: Thank you for playing! This game is free with no ads. If you'd like more houses, furniture and outfits, leave a tip for the pack you want. If enough families do, new packs will come for a small fee.
    And each future pack has one consumable tip, labelled like Help make the Beach House or Help make the Pet Store
    And each tip is about $1.99

  Scenario: A tip is consumable and does not lock play
    Given the Thank you screen is open on the Android tablet
    When a parent leaves a tip for a pack
    Then Google Play records that consumable tip
    And the starter house, furniture and outfits stay playable
    And no paywall, subscription, entitlement gate or Customer Center appears

  Scenario: No restore, no committed key
    Given the Android app is built
    When I look at the tip flow and the source
    Then there is no Restore Purchases control
    And the RevenueCat SDK key is not committed
    And the key comes from build config or an env var

  Scenario: Checks stay green
    Given pack tips through Google Play are in the build
    When I run npm test and npm run smoke
    Then both commands pass
```

---

### DH-058 - Beach House pack

| | |
|---|---|
| **As a** | child |
| **I want** | a Beach House pack of rooms, furniture and outfits |
| **So that** | I can play in a new house if families asked for it |

**Parent:** F-06.03 · **Priority:** Could · **State:** Draft · **Estimate:** TBD · **Depends on:** DH-051

Decided by Andrew Rose in Grok Bot chat, Dec 30, 2026, 1:19 to 1:35 PM PT. Future paid content pack, built only if the tips show demand. Unestimated and unfunded. Outside the locked 96-run baseline. Stays Draft.

**Estimate reason:** Unestimated. Not counted in the locked 96-run baseline.

**Note:** Future paid content pack. Built only if the Beach House tip counts show demand. Not in the launch game. Unfunded. A change-controlled addition outside the locked 96.

#### Open questions

- [ ] Which rooms, furniture and outfits belong in the Beach House pack? Default if unanswered: stay Draft until Andrew funds the pack or moves it to Ready.

```gherkin
Feature: DH-058 Beach House pack

  Scenario: Built only if tips show demand
    Given DH-051 has recorded Beach House tip counts
    When those tips do not show demand
    Then the Beach House pack is not built
```

---

### DH-059 - Pet Store pack

| | |
|---|---|
| **As a** | child |
| **I want** | a Pet Store pack of rooms, furniture and outfits |
| **So that** | I can play with pets if families asked for it |

**Parent:** F-06.03 · **Priority:** Could · **State:** Draft · **Estimate:** TBD · **Depends on:** DH-051

Decided by Andrew Rose in Grok Bot chat, Dec 30, 2026, 1:19 to 1:35 PM PT. Future paid content pack, built only if the tips show demand. Unestimated and unfunded. Outside the locked 96-run baseline. Stays Draft.

**Estimate reason:** Unestimated. Not counted in the locked 96-run baseline.

**Note:** Future paid content pack. Built only if the Pet Store tip counts show demand. Not in the launch game. Unfunded. A change-controlled addition outside the locked 96.

#### Open questions

- [ ] Which rooms, furniture, pets and outfits belong in the Pet Store pack? Default if unanswered: stay Draft until Andrew funds the pack or moves it to Ready.

```gherkin
Feature: DH-059 Pet Store pack

  Scenario: Built only if tips show demand
    Given DH-051 has recorded Pet Store tip counts
    When those tips do not show demand
    Then the Pet Store pack is not built
```

---

