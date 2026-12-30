# Buttonwood Dollhouse - 2D Illustrated Asset Standard

This is the working art standard for the house, rooms, doll, wardrobe layers, and furniture. It is written for an illustrator and for an AI asset workflow. Every size below is taken from the grey-box game on `main`: `src/data/rooms.json`, `src/data/doll.json`, `src/data/items.json`, `src/house/layout.ts`, `src/house/stairs.ts`, `src/doll/figure.ts`, `src/doll/layers.ts`, `src/doll/sit.ts`, and `src/doll/paint.ts`.

The current build still draws coloured rectangles and simple shapes. DH-046 locked the Phaser world at 32 px per unit as prep for later sprites. This document is the drop-in spec for later art stories such as DH-040 (doll and clothing), DH-042 (room backgrounds), and DH-047 (illustrated furniture). Grey-box play stays as it is until those stories wire sprites in.

The target look is a cozy cutaway dollhouse for ages 5-10, played sideways on a tablet. Android Chrome landscape is the main test device.

The standard was updated from 32 px/unit pixel art on Dec 18, 2026 so characters and furniture show rich storybook detail on tablets and in an offline native app. Decided by Andrew Rose in Grok Bot chat, Dec 18, 2026 (America/Vancouver).

## 1. Core scale rule

**House and furniture: 1 world unit = 256 pixels. PPU = 256.**

**Paper doll and outfits: 1 world unit = 512 pixels. PPU = 512.** See section 3a.

World units are the same units already used in `rooms.json` and `items.json`. A living room that is `10` units wide is `2560` px wide in art. A chair that is `1` unit wide is `256` px wide in art.

### Why 256 for the house and furniture

- 256 px per unit is enough resolution for smooth, warm, kid-friendly 2D storybook and painterly illustration on a landscape tablet, and later in an offline native app.
- Characters and furniture can show cloth, wood grain, faces, and small props without looking like blocky pixel art.
- One shared 256 grid keeps rooms, furniture, and the in-house doll on the same illustrated size.
- Phaser 4 WebGL can draw the authored art with linear filtering (`pixelArt: false`, `roundPixels: false`) and scale the whole world with the camera.

### Why 512 for the paper doll and outfits

The layered paper-doll character and clothing assets are authored at 512 px/unit so they stay sharp in a future full-screen dress-up overlay, then scale smoothly down into the 256 px/unit house. Section 3a holds that tier.

### Scale together

Author house, room, and furniture assets at 256 px per unit. Place them in the world at that size. The camera and the house placement scale the whole scene together.

- Draw a chair at `256 x 333` px. Place that PNG at chair size.
- Draw the in-house doll on the 256 PPU master canvas below. Place that canvas at doll size.
- Author paper-doll and outfit layers at 512 PPU. Scale those layers to half size when they appear in the 256 house.

`placeHouse` in `src/house/layout.ts` currently places the grey-box house at 32 px per unit after DH-046. DH-047 folds in the switch from 32 to 256. The Phaser camera fits that world to the tablet, zooms and pans. Authored furniture art uses 256. A sprite never gets its own extra scale to "fit" a room.

### Phaser rendering

`src/main.ts` currently sets `pixelArt: true` and `roundPixels: true` from DH-046. When DH-047 wires illustrated furniture, set:

```ts
pixelArt: false,
roundPixels: false,
```

`pixelArt: false` turns on smooth anti-aliased linear filtering in Phaser 4 WebGL. `roundPixels: false` lets illustrated edges stay smooth while the camera scrolls and zooms. Tray thumbnails use ordinary smooth `<img>` drawing, with no `image-rendering: pixelated` CSS. Load art at native size. Let the camera do the zoom.

### Rounding rule

Pixel canvases are whole numbers.

1. Compute `units * 256` for house, rooms, furniture, and the in-house doll.
2. Round to the nearest integer. A value of `n.5` rounds up.
3. Room height: `4.6 * 256 = 1177.6`, so every room canvas is **1178 px** tall. Widths stay exact: `10 * 256 = 2560`, `6.5 * 256 = 1664`. The foyer width `5.60 * 256 = 1433.6` rounds to **1434**.

Use the same nearest-integer rule for furniture, the doll, and house trim. Paper-doll canvases use `units * 512` with the same rounding.

## 2. House and room canvas

### Rooms in `src/data/rooms.json`

Every room is `4.6` units tall. Wide rooms are `10` units. Narrow rooms are `6.5` units. The central foyer and Upper Hall are `5.60` units.

| Room id | Name | Level | World size | Canvas at 256 PPU |
|---|---|---|---|---|
| `living-room` | Living room | lower | `10 x 4.6` | **2560 x 1178 px** |
| `foyer` | Foyer | lower | `5.6 x 4.6` | **1434 x 1178 px** |
| `kitchen` | Kitchen | lower | `6.5 x 4.6` | **1664 x 1178 px** |
| `bedroom` | Bedroom | upper | `10 x 4.6` | **2560 x 1178 px** |
| `upper-hall` | Upper Hall | upper | `5.6 x 4.6` | **1434 x 1178 px** |
| `reading-nook` | Reading Nook | upper | `6.5 x 4.6` | **1664 x 1178 px** |

Room colours in the grey-box data, for palette reference only:

| Room id | Grey-box fill |
|---|---|
| `living-room` | `#f0c36a` |
| `foyer` | `#f3e2b8` |
| `kitchen` | `#8fbf8a` |
| `bedroom` | `#e7a0b0` |
| `upper-hall` | `#f3e2b8` |
| `reading-nook` | `#a9b4c9` |

Walls in the grey box are that fill darkened by `0.34` (`darken` in `layout.ts`).

Locked rooms draw at `0.45` alpha with a dim overlay. Art for the Reading Nook still uses the same `1664 x 1178` canvas. The lock treatment is a game overlay, not a second room painting.

### Interior bands from `src/house/layout.ts`

These fractions are of the room rectangle. Paint guides below use the 1178 px canvas and nearest-integer pixels.

| Band | Code | Exact at 4.6 units / 256 PPU | On the 1178 px canvas |
|---|---|---|---|
| Painted floor lip | `roomPaintedFloorDepth`: `max(12, roomHeight * 0.10)` | `117.76` px | **118 px** |
| Stand line | `roomFloorDepth`: about 1/3 back from that lip toward the back baseboard | `188.67` px | **189 px** |
| Ceiling / back band | `roomBackDepth`: `max(14, roomHeight * 0.14)` | `164.864` px | **165 px** |
| Side wall, wide room | `roomSideWidth`: `max(12, min(width * 0.06, 36))` | `153.6` px | **154 px** |
| Side wall, narrow room | same | `99.84` px | **100 px** |
| Doorway clearance | `doorwayAboveFloor`: `roomHeight * 0.42` | `494.592` px | **495 px** above the floor line |

The doll stands on `roomFloorLine`: about 1/3 back from the painted front floor edge toward the back baseboard. Furniture sits on that same line. Seam pillars still stop on the painted front lip.

On the 1178 px canvas:

- Painted front floor edge is **118 px** up from the bottom edge (`y = 1060` from the top).
- Back baseboard meets the floor at `y = 848`.
- Floor stand line is **189 px** up from the bottom edge (`y = 989` from the top).
- Doorway top is **495 px** above that floor line (`y = 494` from the top) for the walk-through clearance.
- Standing doll is **392 px** tall, so a doorway of **495 px** clears her head by about **103 px**.
- Illustrated interior seams use tall Option B openings about **790 px** high, well above the doll. The 68 px cutaway pillar is the front jamb. The angled header joins that pillar. There is no separate near vertical jamb.
- Keep the doorway opening empty of painted furniture, lamps, and tall plants. Side walls open below the doorway top when two unlocked rooms share a level (`drawSideWall` in `StageScene`).

The `12` / `14` / `36` clamps in `layout.ts` are runtime pixel floors and caps written for the current 32 PPU world. At 256 PPU authoring they do not change the fractions above. DH-047 retunes those runtime clamps with the 32 to 256 world-scale switch. They remain the source of truth if a later room size is added.

### House shell from `layout.ts`

`layoutHouse` stacks the upper row above the lower row, with trim around the rooms.

| Piece | Units | Pixels at 256 PPU |
|---|---|---|
| Side wall (`SIDE_WALL`) | `1.0` | `256` px |
| Roof (`ROOF`) | `0.85` | `218` px (`217.6`) |
| Base (`BASE`) | `0.5` | `128` px |
| Central foyer (`FOYER_WIDTH`) | `5.60` | `1434` px |
| Gap between rooms on one level (`ROOM_GAP`) | `0` | `0` px |
| Gap between levels (`FLOOR_GAP`) | `0.35` | `90` px (`89.6`) |
| House bounds | `24.10 x 10.9` | `6170 x 2790` px |

The house is wider than the tablet view on purpose, so the child can scroll. Room art is the interior canvas. Shell trim (roof, outer side walls, floor slab between levels) can live as separate tiles that match the table above.

### Stairs and front door

`rooms.json` has one stair connector:

- id `living-room-stairs`
- from `foyer` up to `upper-hall`
- `along: 0.5`

From `src/house/stairs.ts`:

- The painted stair canvas fills the foyer bay: **1434 x 1408 px**. The lower **1268 px** is the shaft. The top **140 px** holds the rails and newels that rise above the upper floor line.
- The climb is a side-view 3-flight switchback: **27** risers of about **47 px**, **423 px** rise per flight, **43 px** treads. Steps are seen from the side, with the tread depth in profile.
- Flight 1 rises up-right from the lower foyer floor just right of the front door. Flight 2 turns left to the landing above the door. Flight 3 rises up-right to the Upper Hall.
- The shaft runs from the upper floor line down to the lower floor line: **4.95** units = **1268 px**. The top landing surface sits on that upper floor line.

Keep the foyer and Upper Hall floors readable around the painted switchback. The Living room and Bedroom floors stay open.

The front door sits on the back wall of the lower foyer (`src/visitors/door.ts`). It is a slab **256 px** wide and **495 px** tall, with a fanlight and welcome mat. The casing and threshold sit on the back-wall/floor seam at `y = 848`. The welcome mat sits on the wooden floor just in front of the threshold. The back-wall baseboard stops at the left and right outer casing. About **78 px** of clear yellow back wall stays between the Living Room-Lower Foyer stub wall and the left edge of the front door trim. Visitors stand just right of the door, then walk into the Living room or Kitchen.

All 6 room backgrounds share the same floor band and back-wall baseboard height, so each back-wall baseboard miters into its angled stub-wall baseboard.

## 3. Doll and wardrobe layers

In-house doll art uses 256 PPU so she stands in the same illustrated world as the furniture. Paper-doll and outfit masters for the full-screen wardrobe overlay use 512 PPU (section 3a).

### Standing height

From `src/data/doll.json`:

- `heightOfRoom`: `0.333`
- Room height: `4.6` units
- Standing height: `0.333 * 4.6 = 1.5318` units
- At 256 PPU: `1.5318 * 256 = 392.1408` px, drawn as **392 px** from the soles of the shoes to the top of the hair
- At 512 PPU: `1.5318 * 512 = 784.2816` px, drawn as **784 px**

`figureLayout` in `src/doll/figure.ts` puts the top of the hair at `-height` and the hem and shoe soles at `y = 0`. Feet stand on `roomFloorLine`. Start stand is `standAt: 0.36` across the Living room.

Sitting uses `SIT_HEIGHT_SCALE = 0.62` in `src/doll/sit.ts`, so the seated grey-box figure is about **243 px** tall at 256 PPU (`392 * 0.62 = 243.04`). Real sitting art should read at that seated size. See the sitting pose below.

### Master doll canvas (in-house, 256 PPU)

Every standing in-house doll layer and every wardrobe piece used in the house uses one shared canvas:

| | |
|---|---|
| Canvas | **384 x 512 px** |
| Standing figure | **392 px** tall, feet on the bottom edge |
| Headroom | **120 px** above the hair, for idle bob, buns, and bows |
| Side room | hem is about **188 px** wide; 384 px leaves margin for arms, ponytail, and a held pose later |
| Anchor | bottom-center. Phaser origin `(0.5, 1.0)` |
| Pixel of the anchor | `(192, 512)` if the PNG is measured with `y = 0` at the **bottom** edge, matching `figure.ts` feet space |
| PNG file coordinates | standard top-left origin is also fine, as long as every layer uses the **same** canvas and the feet sit on the bottom row |

Export each layer as a full 384 x 512 PNG with transparent pixels around the drawing. Shared canvas means a shirt, a dress, and a pair of shoes line up with no per-piece offset.

Idle bob is `0.018` of doll height (`IDLE_BOB_FRACTION` in `src/doll/idle.ts`), about **7 px**. Using-a-piece bob is `0.045`, about **18 px**. The 120 px headroom covers that.

### Layer stack and clothing slots

Draw order from `src/doll/layers.ts`, back to front:

1. `body`
2. `dress`
3. `shoes`
4. `top`
5. `hair`
6. `face`
7. `accessory`

Clothing slots the wardrobe can change: `hair`, `top`, `dress`, `shoes`, `accessory`.

`body` and `face` stay with the doll. Skin is a body colour, not a clothing slot. Skin swatches in `src/data/looks.json`: `#e8b896`, `#c68642`, `#6f3d2e`.

Head layers (`hair`, `face`, `accessory`) parent to the head so idle bob can move them together. Root layers (`body`, `dress`, `shoes`, `top`) parent to the feet.

Current wardrobe ids in `looks.json`, for file names:

| Slot | Piece ids |
|---|---|
| hair | `hair-bob`, `hair-ponytail`, `hair-bun` |
| top | `top-shirt`, `top-vest`, `top-sweater` |
| dress | `dress-flare`, `dress-straight`, `dress-full` |
| shoes | `shoes-flats`, `shoes-boots`, `shoes-sneakers` |
| accessory | `accessory-bow`, `accessory-flower`, `accessory-band` |

Dye colours in `looks.json`: `#c45c78`, `#3d6f99`, `#5e8a54`, `#e0a33a`. Dress pieces have two dye areas, `bodice` and `hem`. Other slots have one area. The hem dye starts at `0.72` of the way down the skirt (`DRESS_HEM_START` in `paint.ts`).

Author dyeable cloth as light neutral greyscale (`#d8d8d8` to `#f5f5f5`) with soft shading, so a dye multiply keeps the shading. Keep illustrated outlines on a separate darker pass, or in a colour that still reads after dye.

Grey-box doll outline is `#6e5340`. Eyes are `#3f3a34`. Default doll colours in `doll.json`: skin `#e8b896`, body `#f4efe6`, hair `#6b4226`, top `#6f8fbf`, dress `#c45c78`, shoes `#3d342f`, accessory `#e0a33a`.

### Proportional landmarks

Fractions from `figureLayout(height)`. Pixel values use standing height **392** at 256 PPU. Local `y` is feet space: `0` at the soles, negative upward. Canvas `y` is from the top of the 512 px PNG.

| Landmark | Fraction / formula | Local y at 392 px | Canvas y (from top) | Size at 392 px |
|---|---|---|---|---|
| Hair top | `-height` | `-392` | `120` | hair radius `0.155 * h` = **61 px** |
| Hair center | `-height + hairRadius` | `-331.2` | `181` | |
| Head center | `hairCy + 0.02 * h` | `-323.4` | `189` | head radius `0.145 * h` = **57 px** |
| Body top / shoulders | `headCy + headRadius - 0.02 * h` | `-274.4` | `238` | body `0.20 * h` wide = **78 px**, `0.26 * h` tall = **102 px** |
| Arms | start `0.02 * h` below body top | `-266.6` | `245` | arm `0.06 * h` wide = **24 px**, `0.22 * h` tall = **86 px** |
| Top / shirt | same top as body, height `0.7` of body | `-274.4` to `-203.1` | `238` to `309` | top width `1.15` of body = **90 px** |
| Dress / waist | `bodyTop + bodyHeight * 0.55` | `-218.3` | `294` | top width `0.26 * h` = **102 px** |
| Dress hem | `hemY = 0` | `0` | `512` | hem width `0.48 * h` = **188 px** |
| Shoes | soles on `y = 0` | `-21.6` to `0` | `490` to `512` | shoe `0.12 * h` wide = **47 px**, `0.055 * h` tall = **22 px** |
| Side hair | on the facing side (`+x`) | near the head | | lock about **43 x 77 px** |
| Accessory | left of the head (`-x` in rest pose) | near the head | | radius `0.34` of head = **19 px** |

Use these as guides. Illustrated art can soften a circle, as long as the hair top stays at 392 px, the soles stay on the bottom row, and the hem stays about 188 px wide.

### Facing and sitting pose

Standing:

- `facing: 1` faces right. `facing: -1` faces left (`layers.ts`).
- Draw the default standing doll **facing right**. The side-hair lock sits on the right of the head.
- Flip the whole 384 x 512 stack horizontally for left. Keep lighting readable after the flip.

Sitting, from `src/doll/sit.ts` and `PlayerDoll.ts`:

- Sit is offered only on `chair`, `sofa`, and `bed`.
- She walks to the middle of the piece, then sits.
- Seat surface is `SEAT_HEIGHT_FRACTION = 0.42` of the piece height, up from the floor.
- `SIT_FACING = 1`. While sitting she looks out of the cutaway, toward the open front of the room. She is not mirrored left or right.
- Grey-box sit scales the standing figure by `0.62` and drops the shoes toward the room floor, so she reads as seated.

For illustrated art, draw a **sitting pose** on the same 384 x 512 canvas, front-facing, about **243 px** from seat to hair. Export sitting versions of the same layer stack. Shoes still reach toward the floor under the seat. Do not squash the standing PNG at runtime; a dedicated sitting drawing stays crisp.

## 3a. Paper-doll and outfits tier (512 px/unit)

The layered paper-doll character and clothing / glamour assets for the future full-screen dress-up UI are authored at **512 px per world unit**. That overlay is inspired by Guild Wars 2 and Final Fantasy XIV Hero / Glamour panels: a large doll, readable cloth, and sharp outfit layers.

- Standing doll: `1.5318 * 512 = 784.2816` px, drawn as **784 px** tall.
- Master canvas: **768 x 1024 px** (double the 256 PPU 384 x 512 canvas).
- Headroom: **240 px** above the hair.
- Hem: about **376 px** wide.
- Sitting pose: about **486 px** from seat to hair.
- Anchor: bottom-center, same as the in-house doll.

These 512 PPU layers stay razor-sharp in the full-screen wardrobe overlay. Inside the 256 px/unit house they scale smoothly to half size (384 x 512 display). Linear filtering keeps that downscale clean.

DH-040 is the later doll and clothing art story. This section is the size and export rule those assets follow. Grey-box wardrobe play stays as it is until that story lands.

## 4. Furniture assets

All 12 catalog pieces from `src/data/items.json`. Width runs along the floor. Height is how tall the piece stands. Both use the same world units as a room.

Canvas sizes use `units * 256`, then nearest integer. Exact products are in parentheses when they are not already whole.

| ID | Name | World size | Canvas (W x H px) | Tags | Seat line from bottom | Alignment notes |
|---|---|---|---|---|---|---|
| `bed` | Bed | `3 x 1.4` | **768 x 358** (358.4) | `cozy`, `sittable` | **151 px** (`150.528`) | Long low piece. Seat / mattress top at 42% of height. Optional soft top-surface foreshortening, kept flat and orthographic. |
| `table` | Table | `2.2 x 1.2` | **563 x 307** (563.2 x 307.2) | `kitchen` | - | Tabletop may show a little top surface. Legs flush to the bottom row. |
| `chair` | Chair | `1 x 1.3` | **256 x 333** (332.8) | `sittable` | **140 px** (`139.776`) | Seat top at 140 px. Backrest rises above the seat. Width matches one world unit. |
| `sofa` | Sofa | `3.2 x 1.3` | **819 x 333** (819.2 x 332.8) | `cozy`, `sittable` | **140 px** (`139.776`) | Same seat height as the chair, so the sitting doll fits both. |
| `lamp` | Lamp | `0.7 x 1.8` | **179 x 461** (179.2 x 460.8) | `cozy` | - | Tall thin piece. Shade at the top. Base flush to the floor. |
| `bookshelf` | Bookshelf | `1.4 x 2.2` | **358 x 563** (358.4 x 563.2) | `books` | - | Wall-backed tall piece. Back can meet the wall visually; feet still sit on the floor line. |
| `stove` | Stove | `1.6 x 1.5` | **410 x 384** (409.6) | `kitchen` | - | Kitchen appliance. Cooktop may use a little foreshortening. |
| `fridge` | Fridge | `1.2 x 2.1` | **307 x 538** (307.2 x 537.6) | `kitchen` | - | Wall-backed tall piece. Door faces the room. |
| `rug` | Rug | `2.6 x 1.6` | **666 x 410** (665.6 x 409.6) | `cozy` | - | Catalog box is tall because the grey box uses the same standing rectangle as other pieces. Draw the rug **flat and low** along the bottom edge of its canvas, with transparent space above the rug, so the existing hitbox stays intact. Bottom row still touches the floor line. |
| `plant` | Plant | `0.9 x 1.6` | **230 x 410** (230.4 x 409.6) | `cozy` | - | Pot on the floor line. Leaves fill the height. |
| `wardrobe` | Wardrobe | `1.6 x 2.2` | **410 x 563** (409.6 x 563.2) | `cozy` | - | Wall-backed tall piece, same height as the bookshelf. |
| `desk` | Desk | `2 x 1.2` | **512 x 307** (307.2) | `books` | - | Same height family as the table. Top may show a little surface. |

Default grey-box fills, for reference: bed `#c4a484`, table `#b9896a`, chair `#8d6a4a`, sofa `#c46b6b`, lamp `#e0b84a`, bookshelf `#7d5a40`, stove `#6e6a66`, fridge `#d7e2ea`, rug `#8f4d3a`, plant `#6a8f5a`, wardrobe `#6f5344`, desk `#a9845a`. Grey-box outline is `#3f3a34` (`PIECE_OUTLINE` in `src/furniture/tint.ts`).

Tallest pieces are the bookshelf and wardrobe at **563 px**. Room interior above the floor line is about **989 px**, so those pieces sit well below the ceiling band. The standing doll is **392 px**, shorter than the lamp (**461 px**) and taller than the chair back (**333 px**).

### Anchor and baseline

- Anchor every furniture PNG at bottom-center: Phaser origin `(0.5, 1.0)`.
- The bottom of the opaque drawing touches the bottom edge of the canvas.
- Leave zero transparent padding under feet, legs, plinths, or the rug fringe.
- Placement in the game sets the piece bottom on `roomFloorLine` (`pieceRect` in `StageScene`). Extra padding makes the piece float.

Horizontal trim: either export at the exact canvas width in the table, or center the drawing on that canvas. The opaque pixels should fill the catalog width so the piece matches its placement span.

### Seat surface height

`seatOn` in `src/doll/sit.ts`:

```text
seatY = floorY - pieceHeight * 0.42
```

Y grows downward, so the seat is 42% of the piece height above the floor. `SEAT_HEIGHT_FRACTION = 0.42`.

| Piece | World height | Seat height | Seat line on the art canvas |
|---|---|---|---|
| Chair | `1.3` units = `332.8` px | `139.776` px | **140 px** up from the bottom of the 333 px canvas |
| Sofa | `1.3` units = `332.8` px | `139.776` px | **140 px** up from the bottom of the 333 px canvas |
| Bed | `1.4` units = `358.4` px | `150.528` px | **151 px** up from the bottom of the 358 px canvas |

Paint the sittable surface on that line. The sitting doll's seat contact lands there. Chair and sofa share one seat height so one sitting pose fits both. The bed seat is 11 px higher, still inside the same sitting drawing.

The table and desk are **not** sittable, even though they are furniture a child might expect to sit at. Sit stays on the three ids in `SITTABLE_ITEM_IDS`.

### Tinting

The colour pop-up uses eight tints from `src/data/items.json`:

| Name | Colour |
|---|---|
| Red | `#d24b4b` |
| Orange | `#e08a3c` |
| Yellow | `#e6c15a` |
| Green | `#5e8a54` |
| Teal | `#3aa39a` |
| Blue | `#3d6f99` |
| Purple | `#7b61a8` |
| Pink | `#d16b8a` |

Today a tint replaces the grey-box fill and leaves the outline `#3f3a34`. Illustrated furniture needs a tint-ready convention so wood, metal, and ceramic keep their material.

**Default for furniture: two-layer split.**

1. `public/assets/furniture/<id>.png` - natural untinted illustration. Wood, metal, ceramic, glass, soil, book pages. Painted in final colour. This layer ignores the tint.
2. `public/assets/furniture/<id>-tint.png` - tintable overlay mask over the tintable region. Fabric, cushions, lamp shade, rug field, plant pot glaze, painted doors. Light neutral greyscale `#d8d8d8` to `#f5f5f5`, with soft shading. Transparent where the base shows through. Applied only when a swatch is picked.

A multiply of the chosen swatch over the greyscale mask keeps shading and stops a wooden bed frame turning neon pink.

**Allowed shortcut** for a piece that is almost all one fabric, such as a simple cushion: one greyscale sprite in `#d8d8d8` to `#f5f5f5`. Use the two-layer split as soon as wood or metal is visible.

Test every piece against all eight tints before export. Pink and Yellow are the stress cases.

## 5. Style, perspective, lighting, export

### Perspective

Flat orthographic front elevation, matching the current side cutaway. The child looks into the open front of each room. No perspective. No drop shadow.

Optional foreshortening stays shallow and the same on every piece so a table and a desk still share a family. Walls, wardrobe doors, fridge doors, and the doll stay straight-on.

### Lighting

Soft top-left lighting. Warm, toy-like, storybook. Ages 5-10 should read the silhouette first, then the colour. Keep contrast gentle. The grey-box stage background is `#d9d3c7`; room art can sit on that warm neutral.

### Outlines and shading

- Warm dark-brown illustrated outlines. `#6e5340` (doll) or `#3f3a34` (furniture) are the current grey-box outline colours and are good starting points.
- Use pure `#000000` only if a material truly needs it. Prefer a tinted dark.
- Soft painterly shading per material: base, shadow, highlight.
- Forms stay readable when the camera zooms out to the whole house.

### Export

- PNG-32, clean smooth anti-aliased transparent background.
- No white background halos.
- No forced binary 0/255 alpha. Soft illustrated edges keep partial alpha.
- Furniture and room pieces: exact canvas size from the tables above, drawing flush to the bottom edge.
- In-house doll layers: full 384 x 512 canvas, feet on the bottom edge.
- Paper-doll and outfit masters: full 768 x 1024 canvas at 512 PPU, feet on the bottom edge.
- Truecolour with a real alpha channel.

### File names and folders

`docs/03-tech-brief.md` already reserves `public/assets/`. Use these paths:

```text
public/assets/rooms/<id>.png
public/assets/rooms/<id>-locked.png          optional dim variant; overlay is also fine
public/assets/house/stairs.png
public/assets/house/foyer-gap.png
public/assets/house/front-door.png
public/assets/furniture/<id>.png
public/assets/furniture/<id>-tint.png
public/assets/doll/body.png
public/assets/doll/face.png
public/assets/doll/<slot>/<piece-id>.png
public/assets/doll/sit/body.png
public/assets/doll/sit/face.png
public/assets/doll/sit/<slot>/<piece-id>.png
```

Examples:

- `public/assets/rooms/living-room.png` - 2560 x 1178
- `public/assets/rooms/foyer.png` and `public/assets/rooms/upper-hall.png` - 1434 x 1178
- `public/assets/furniture/chair.png` and `public/assets/furniture/chair-tint.png` - 256 x 333
- `public/assets/doll/dress/dress-flare.png` - 384 x 512 in the house, or 768 x 1024 as a 512 PPU paper-doll master
- `public/assets/doll/sit/top/top-shirt.png` - matching sitting layer on the same canvas family

Ids stay exactly as in the JSON. Never rename or renumber an id.

### Quick QA checklist

1. Drop the standing doll silhouette (392 px on the 384 x 512 canvas) next to the chair, sofa, bed, table, and doorway. The doll should read as about one third of the 1178 px room.
2. Check doorway clearance: 495 px walk-through opening, tall Option B interior seams about 790 px, doll 392 px, and the 3-flight switchback in the central foyer.
3. Confirm every furniture bottom sits on the floor line, with no transparent gap under the legs.
4. Confirm chair and sofa seat lines at 140 px, bed seat line at 151 px, and the sitting doll lands on those lines.
5. Flip the standing doll to face left. Layers still line up.
6. Stack every wardrobe piece on the body. No shirt floats off the torso; no shoe leaves the bottom row.
7. Run all eight furniture tints on the tint mask. Wood and metal stay wood and metal.
8. Zoom the mock with linear filtering. Edges stay smooth. No white halo, no pixelated CSS on tray thumbnails.
9. Rug reads as a flat floor piece drawn low on its canvas, with transparent space above. Bookshelf, wardrobe, and fridge read as tall wall-backed pieces.
10. File names match ids. Canvas sizes match the tables.
11. Paper-doll masters at 512 PPU stay sharp in a full-screen mock, and scale cleanly to half size in the 256 house.

When DH-047 wires furniture files into Phaser, set `pixelArt: false` and `roundPixels: false`, switch the world from 32 to 256 px per unit, place furniture with origin `(0.5, 1.0)` on `roomFloorLine`, and place the doll with the same bottom-center anchor on that line.
