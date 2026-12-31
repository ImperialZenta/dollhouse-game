# Buttonwood Dollhouse - Alpha Scope

Drafted 26 November 2026, and updated the same day once the age range, landscape layout, and tablet targets were confirmed. This is the first playable grey-box build: simple shapes and colours instead of real art, just enough systems to try the core loops on a tablet.

The point of this alpha is learning, not shipping. Andrew is not expected to write the code. Cursor cloud agents and Grok Bot should build against this scope. Keep it small on purpose.

## Why this slice

The full concept has many loops (repair, adventures, skills, a market, rehoming, expansion packs). Building all of that before anyone has felt the house, the visitors, and fame would make the first playable version slow and muddy.

This alpha asks a narrower question: **does the cutaway dollhouse, plus visiting dolls who care about what's in the rooms, plus fame that unlocks a new room, feel fun for a child?**

## In scope

- A side cutaway house with **two levels** and **three or four rooms** (for example, a living room and kitchen on the main floor, a bedroom and a small reading nook or hallway above), laid out for a **landscape** tablet screen.
- **Landscape only.** Lock the screen orientation where the browser allows it. If a lock is not available, show a clear "please hold the tablet sideways" prompt and do not ship a portrait layout.
- **Scroll** through the house and **pinch to zoom** from the whole house into one room. The child should be able to notice that something is happening in another room and move over to it.
- A **room lock** ("hold this room in frame") so poking at objects does not drift the camera. Unlock to scroll again.
- **Touch targets sized for ages 5–10:** large enough for small fingers. Meet at least the usual 44–48 CSS pixel minimum used on touch platforms, and prefer larger targets for furniture, buttons, and the room-lock control.
- **One player doll**, designed at the start in a very simple way (a few body or colour choices and basic clothes are enough).
- **Tap-to-walk:** tap a spot or a room and the doll walks there, including up or down a level.
- **Free role-play** with no hunger, thirst, or other management meters. The doll can stand, sit, or idle in a room. The child can just play.
- **About 10–15 placeable items** (tables, chairs, a bed, a lamp, a bookshelf, a stove, and similar). Items can be picked up, moved, and set down.
- A simple **colour tint** on those items (a small palette is enough — not a full editor).
- **Two or three visiting doll types**, each with a simple, readable need or taste (for example, one likes a cozy bed and lamp, one likes kitchen things, one likes books). If the matching items are in the house, the visitor interacts with them, seems pleased, and grants **fame** when they leave. If not, they may still visit, but they grant little or no fame. This is not a fail state and should not feel like a scolding.
- A visible **fame bar** or fame total that goes up after a good visit.
- **One purchasable upgrade:** spend fame to add a new room, or visibly upgrade an existing room. That is enough to test the economy.
- **Optional stretch, if the core above is already playable:** one bed that can be taken apart into legs, frame, mattress, and covers, then put back together in another room. Skip this if it would delay the first playtest.

Grey-box look is intentional: coloured rectangles, simple doll shapes, leftover placeholder labels. It should still be pleasant and readable on a landscape tablet, not ugly for its own sake.

Playtest on both of Andrew's tablets. **Android (Chrome) is the primary test device** for the web alpha, because fullscreen and orientation lock are easier there, and sideloading a later wrapped or native build is simpler. Also playtest on the iPad so Safari quirks are caught early (see `03-tech-brief.md`).

## Out of scope

Leave these out of the alpha, even if they are important later:

- Real illustration, animation polish, music, and sound design
- A deep crafting and repair loop (dirty or broken furniture, brush, glue, scissors, raw materials, buying a whole secondhand house)
- Outfit synergy, a growing wardrobe shop, and paper-doll dressing beyond the simple starting clothes
- A doll party of several player characters, the doll shelf, skills, and learning by shadowing
- Adventures / a mission table, crystals, and rehoming
- Narrative notes and found dolls who teach systems
- Optional errands (such as making breakfast)
- A market for selling crafted items, and a second currency
- Monetization (the fame cap, the full-game unlock, packs, a parent gate, a shop UI)
- Accounts, sign-in, online features, analytics, and anything that talks to a server
- Steam, app-store packaging, and native iOS or Android wrappers

## Success criteria

The alpha is doing its job if Andrew can put it in a tablet browser, play it himself, and then sit with his daughter while she plays, without explaining a lot of rules.

Things worth paying attention to in that playtest:

- Does the open-front, stacked-level house feel like a toy dollhouse in landscape? Is scroll, zoom, and the room lock comfortable for small fingers (ages 5–10)?
- Is placing items and changing their colour already fun on its own?
- Is tap-to-walk clear? Does the doll going to another floor feel good?
- Do visiting dolls and their needs make sense? Can a child tell why a guest was happy, or not, without a lecture?
- Does earning fame and spending it on a new room feel rewarding, not like homework?
- If the bed assembly is in, does taking it apart and rebuilding it feel like play, or like work?
- Can she ignore the visitors and just tell stories in the house? (The base play should still work.)
- What does she try to do that the alpha does not support? What confuses her? What does she want to do again?

Write those observations down. They should steer the next slice, not a sudden widening of scope.

## Rough time estimate

This is an estimate from typical scope, not a promise.

For a grey-box alpha as described above, **about 2 to 4 weekends** of Andrew's time, with agents doing the coding, is a reasonable range. Most of that time is for steering, trying the build on a tablet, and sending clear feedback — not for typing code.

The bed disassembly is the easiest thing to slip if the weekends get tight. Deeper systems (crafting, wardrobe, errands, adventures) were estimated separately as maybe another 2 to 4 weeks after this alpha, and they are not part of this slice. Real art, sound, and polish are what tend to take months, because of volume and consistency, and they come later.

A web build that opens in the tablet's browser is the fastest way to playtest, because it skips app-store setup.

## Definition of done for agents

The alpha is ready for Andrew to trial when all of the following are true:

1. A README explains how to run the game on a computer and how to open it on a tablet on the same Wi-Fi (or via a simple hosted preview).
2. A new playthrough can start, place items, walk the doll, receive at least one visitor, earn fame, and buy the one room upgrade, then reload and find that progress still there (saved on the device).
3. The layout is landscape-only and fits a tablet held sideways. Touch targets are comfortable for ages 5–10. If the tablet is held upright, the game asks the child to turn it sideways.
4. Nothing in the "out of scope" list has quietly landed in the build.
5. The project can be rebuilt from a clean install by following the README alone.
