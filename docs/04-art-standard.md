# Dollhouse Game - 2D Pixel-Art Asset Standard

This is the working art standard for the house, rooms, doll, wardrobe layers, and furniture. It is written for a pixel artist and for an AI asset workflow. Every size below is taken from the grey-box game on `main`: `src/data/rooms.json`, `src/data/doll.json`, `src/data/items.json`, `src/house/layout.ts`, `src/house/stairs.ts`, `src/doll/figure.ts`, `src/doll/layers.ts`, `src/doll/sit.ts`, and `src/doll/paint.ts`.

The current build still draws coloured rectangles and simple shapes. This document is the drop-in spec for later art stories such as DH-040 (doll and clothing) and DH-042 (room backgrounds). Grey-box play stays as it is until those stories wire sprites in.

The target look is a cozy cutaway dollhouse for ages 5-10, played sideways on a tablet. Android Chrome landscape is the main test device.

## 1. Core scale rule

**1 world unit = 32 pixels. PPU = 32.**

World units are the same units already used in `rooms.json` and `items.json`. A living room that is `10` units wide is `320` px wide in art. A chair that is `1` unit wide is `32` px wide in art.

### Why 32

- 32 px per unit is enough resolution for layered doll outfits, a readable face, and cozy furniture on a landscape tablet, without turning every sofa into a large painting.
- 32 is a power of two. Nearest-neighbor scale stays even when the camera zooms.
- One shared grid keeps the doll, rooms, and furniture on the same pixel size. Mixed pixel sizes (mixels) show up at once on a tablet.
- Phaser can draw the authored pixels with `pixelArt: true` and scale the whole world with the camera.

### No per-sprite scaling

Author every asset at 32 px per unit. Place it in the world at that size. The camera and the house placement scale the whole scene together.

- Draw a chair at `32 x 42` px. Place that PNG at chair size.
- Draw the doll on the master canvas below. Place that canvas at doll size.
- Keep one pixel size across rooms, furniture, the doll, and wardrobe layers.

Today `placeHouse` in `src/house/layout.ts` fits the grey-box house to the tablet view, so on-screen pixels-per-unit changes with the screen. Authored art still uses 32. When sprites land, Phaser scales that 32 px world uniformly. A sprite never gets its own extra scale to "fit" a room.

### Phaser rendering, when art stories wire sprites

`src/main.ts` does not set these flags yet. The grey-box build does not need them. When DH-040, DH-042, or a later furniture-art story loads PNGs, set:

```ts
pixelArt: true,
roundPixels: true,
```

`pixelArt: true` turns on nearest-neighbor sampling. `roundPixels: true` keeps sprite edges on whole pixels while the camera scrolls and zooms. Load art at native size. Let the camera do the zoom.

### Rounding rule

Pixel canvases are whole numbers.

1. Compute `units * 32`.
2. Round to the nearest integer. A value of `n.5` rounds up.
3. Room height is the one even-integer exception: `4.6 * 32 = 147.2`, and every room canvas is **148 px** tall. The extra `0.8` px is a 1 px pad on the top row of the ceiling band. Widths stay exact: `10 * 32 = 320`, `6.5 * 32 = 208`.

Use the same nearest-integer rule for furniture, the doll, and house trim.

## 2. House and room canvas

### Rooms in `src/data/rooms.json`

Every room is `4.6` units tall. Wide rooms are `10` units. Narrow rooms are `6.5` units.

| Room id | Name | Level | World size | Canvas at 32 PPU |
|---|---|---|---|---|
| `living-room` | Living room | lower | `10 x 4.6` | **320 x 148 px** |
| `kitchen` | Kitchen | lower | `6.5 x 4.6` | **208 x 148 px** |
| `bedroom` | Bedroom | upper | `10 x 4.6` | **320 x 148 px** |
| `reading-nook` | Reading Nook | upper | `6.5 x 4.6` | **208 x 148 px** |

Room colours in the grey-box data, for palette reference only:

| Room id | Grey-box fill |
|---|---|
| `living-room` | `#f0c36a` |
| `kitchen` | `#8fbf8a` |
| `bedroom` | `#e7a0b0` |
| `reading-nook` | `#a9b4c9` |

Walls in the grey box are that fill darkened by `0.34` (`darken` in `layout.ts`).

Locked rooms draw at `0.45` alpha with a dim overlay. Art for the Reading Nook still uses the same `208 x 148` canvas. The lock treatment is a game overlay, not a second room painting.

### Interior bands from `src/house/layout.ts`

These fractions are of the room rectangle. Paint guides below use the 148 px canvas and nearest-integer pixels.

| Band | Code | Exact at 4.6 units / 32 PPU | On the 148 px canvas |
|---|---|---|---|
| Floor band | `roomFloorDepth`: `max(12, roomHeight * 0.10)` | `14.72` px | **15 px** |
| Ceiling / back band | `roomBackDepth`: `max(14, roomHeight * 0.14)` | `20.608` px | **21 px** |
| Side wall, wide room | `roomSideWidth`: `max(12, min(width * 0.06, 36))` | `19.2` px | **19 px** |
| Side wall, narrow room | same | `12.48` px | **12 px** |
| Doorway clearance | `doorwayAboveFloor`: `roomHeight * 0.42` | `61.824` px | **62 px** above the floor line |

The doll stands on `roomFloorLine`: the top edge of the floor band. Furniture sits on that same line.

On the 148 px canvas:

- Floor line is **15 px** up from the bottom edge (`y = 133` from the top).
- Doorway top is **62 px** above that floor line (`y = 71` from the top).
- Standing doll is **49 px** tall, so a doorway of **62 px** clears her head by about **13 px**.
- Keep the doorway opening empty of painted furniture, lamps, and tall plants. Side walls open below the doorway top when two unlocked rooms share a level (`drawSideWall` in `StageScene`).

The `12` / `14` / `36` clamps in `layout.ts` are runtime pixel floors and caps. At 32 PPU authoring they do not change the fractions above, except that they remain the source of truth if a later room size is added.

### House shell from `layout.ts`

`layoutHouse` stacks the upper row above the lower row, with trim around the rooms.

| Piece | Units | Pixels at 32 PPU |
|---|---|---|
| Side wall (`SIDE_WALL`) | `3.21` | `103` px (`102.72`) |
| Roof (`ROOF`) | `0.85` | `27` px (`27.2`) |
| Base (`BASE`) | `0.5` | `16` px |
| Gap between rooms on one level (`ROOM_GAP`) | `0.3` | `10` px (`9.6`) |
| Gap between levels (`FLOOR_GAP`) | `0.35` | `11` px (`11.2`) |
| House bounds | `23.22 x 10.9` | `743 x 349` px |

The house is wider than the tablet view on purpose, so the child can scroll. Room art is the interior canvas. Shell trim (roof, outer side walls, floor slab between levels) can live as separate tiles that match the table above.

### Stairs and front door

`rooms.json` has one stair connector:

- id `living-room-stairs`
- from `living-room` up to `bedroom`
- `along: 0.2` (center at 20% of the living-room width)

From `src/house/stairs.ts`:

- Flight width is the doll hem times `STAIR_WIDTH_OF_DOLL` (`1.18`).
- Doll hem is `height * 0.48` = `0.735` units = `24` px. Flight width is about **28 px** (`27.76`).
- The climb uses **7** steps (`STEP_COUNT`).
- The shaft runs from the upper floor line down to the lower floor line: **4.95** units = **158 px**.

Keep a clear stair column in the Living room and the Bedroom, about **28 px** wide, centered near `x = 64` px on the Living room canvas (`0.2 * 320`). Furniture placement already treats the floor as open; painted stairs still need that column readable.

The front door is the left wall of the leftmost open downstairs room (`src/visitors/door.ts`). On the Living room that is a slab about **32 px** wide (`max(28, min(72, roomWidth * 0.10))`) and **62 px** tall (`max(36, doorwayAboveFloor)`), sitting on the floor line.

## 3. Doll and wardrobe layers

### Standing height

From `src/data/doll.json`:

- `heightOfRoom`: `0.333`
- Room height: `4.6` units
- Standing height: `0.333 * 4.6 = 1.5318` units
- At 32 PPU: `1.5318 * 32 = 49.0176` px, drawn as **49 px** from the soles of the shoes to the top of the hair

`figureLayout` in `src/doll/figure.ts` puts the top of the hair at `-height` and the hem and shoe soles at `y = 0`. Feet stand on `roomFloorLine`. Start stand is `standAt: 0.36` across the Living room.

Sitting uses `SIT_HEIGHT_SCALE = 0.62` in `src/doll/sit.ts`, so the seated grey-box figure is about **30 px** tall (`49 * 0.62 = 30.4`). Real sitting art should read at that seated size. See the sitting pose below.

### Master doll canvas

Every standing doll layer and every wardrobe piece uses one shared canvas:

| | |
|---|---|
| Canvas | **48 x 64 px** |
| Standing figure | **49 px** tall, feet on the bottom edge |
| Headroom | **15 px** above the hair, for idle bob, buns, and bows |
| Side room | hem is about **24 px** wide; 48 px leaves margin for arms, ponytail, and a held pose later |
| Anchor | bottom-center. Phaser origin `(0.5, 1.0)` |
| Pixel of the anchor | `(24, 64)` if the PNG is measured with `y = 0` at the **bottom** edge, matching `figure.ts` feet space |
| PNG file coordinates | standard top-left origin is also fine, as long as every layer uses the **same** canvas and the feet sit on the bottom row |

Export each layer as a full 48 x 64 PNG with transparent pixels around the drawing. Shared canvas means a shirt, a dress, and a pair of shoes line up with no per-piece offset.

Idle bob is `0.018` of doll height (`IDLE_BOB_FRACTION` in `src/doll/idle.ts`), about **1 px**. Using-a-piece bob is `0.045`, about **2 px**. The 15 px headroom covers that.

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

Author dyeable cloth as light neutral greyscale (`#d8d8d8` to `#f5f5f5`) with 2-3 shading tones, so a dye multiply keeps the shading. Keep outlines on a separate darker pass, or in a colour that still reads after dye.

Grey-box doll outline is `#6e5340`. Eyes are `#3f3a34`. Default doll colours in `doll.json`: skin `#e8b896`, body `#f4efe6`, hair `#6b4226`, top `#6f8fbf`, dress `#c45c78`, shoes `#3d342f`, accessory `#e0a33a`.

### Proportional landmarks

Fractions from `figureLayout(height)`. Pixel values use standing height **49**. Local `y` is feet space: `0` at the soles, negative upward. Canvas `y` is from the top of the 64 px PNG.

| Landmark | Fraction / formula | Local y at 49 px | Canvas y (from top) | Size at 49 px |
|---|---|---|---|---|
| Hair top | `-height` | `-49` | `15` | hair radius `0.155 * h` = **8 px** |
| Hair center | `-height + hairRadius` | `-41.4` | `23` | |
| Head center | `hairCy + 0.02 * h` | `-40.4` | `24` | head radius `0.145 * h` = **7 px** |
| Body top / shoulders | `headCy + headRadius - 0.02 * h` | `-34.3` | `30` | body `0.20 * h` wide = **10 px**, `0.26 * h` tall = **13 px** |
| Arms | start `0.02 * h` below body top | `-33.3` | `31` | arm `0.06 * h` wide = **3 px**, `0.22 * h` tall = **11 px** |
| Top / shirt | same top as body, height `0.7` of body | `-34.3` to `-25.4` | `30` to `39` | top width `1.15` of body = **11 px** |
| Dress / waist | `bodyTop + bodyHeight * 0.55` | `-27.3` | `37` | top width `0.26 * h` = **13 px** |
| Dress hem | `hemY = 0` | `0` | `64` | hem width `0.48 * h` = **24 px** |
| Shoes | soles on `y = 0` | `-2.7` to `0` | `61` to `64` | shoe `0.12 * h` wide = **6 px**, `0.055 * h` tall = **3 px** |
| Side hair | on the facing side (`+x`) | near the head | | lock about **5 x 10 px** |
| Accessory | left of the head (`-x` in rest pose) | near the head | | radius `0.34` of head = **2 px** |

Use these as guides. Pixel art can simplify a circle into a readable cluster, as long as the hair top stays at 49 px, the soles stay on the bottom row, and the hem stays about 24 px wide.

### Facing and sitting pose

Standing:

- `facing: 1` faces right. `facing: -1` faces left (`layers.ts`).
- Draw the default standing doll **facing right**. The side-hair lock sits on the right of the head.
- Flip the whole 48 x 64 stack horizontally for left. Keep lighting readable after the flip; a 1 px outline still reads.

Sitting, from `src/doll/sit.ts` and `PlayerDoll.ts`:

- Sit is offered only on `chair`, `sofa`, and `bed`.
- She walks to the middle of the piece, then sits.
- Seat surface is `SEAT_HEIGHT_FRACTION = 0.42` of the piece height, up from the floor.
- `SIT_FACING = 1`. While sitting she looks out of the cutaway, toward the open front of the room. She is not mirrored left or right.
- Grey-box sit scales the standing figure by `0.62` and drops the shoes toward the room floor, so she reads as seated.

For pixel art, draw a **sitting pose** on the same 48 x 64 canvas, front-facing, about **30 px** from seat to hair. Export sitting versions of the same layer stack. Shoes still reach toward the floor under the seat. Do not squash the standing PNG at runtime; a dedicated sitting drawing stays crisp.

## 4. Furniture assets

All 12 catalog pieces from `src/data/items.json`. Width runs along the floor. Height is how tall the piece stands. Both use the same world units as a room.

Canvas sizes use `units * 32`, then nearest integer. Exact products are in parentheses when they are not already whole.

| ID | Name | World size | Canvas (W x H px) | Tags | Seat line from bottom | Alignment notes |
|---|---|---|---|---|---|---|
| `bed` | Bed | `3 x 1.4` | **96 x 45** (44.8) | `cozy`, `sittable` | **19 px** (`18.816`) | Long low piece. Seat / mattress top at 42% of height. Optional 2-4 px top-surface foreshortening. |
| `table` | Table | `2.2 x 1.2` | **70 x 38** (70.4 x 38.4) | `kitchen` | - | Tabletop may show 2-4 px of top surface. Legs flush to the bottom row. |
| `chair` | Chair | `1 x 1.3` | **32 x 42** (41.6) | `sittable` | **17 px** (`17.472`) | Seat top at 17 px. Backrest rises above the seat. Width matches one world unit. |
| `sofa` | Sofa | `3.2 x 1.3` | **102 x 42** (102.4 x 41.6) | `cozy`, `sittable` | **17 px** (`17.472`) | Same seat height as the chair, so the sitting doll fits both. |
| `lamp` | Lamp | `0.7 x 1.8` | **22 x 58** (22.4 x 57.6) | `cozy` | - | Tall thin piece. Shade at the top. Base flush to the floor. |
| `bookshelf` | Bookshelf | `1.4 x 2.2` | **45 x 70** (44.8 x 70.4) | `books` | - | Wall-backed tall piece. Back can meet the wall visually; feet still sit on the floor line. |
| `stove` | Stove | `1.6 x 1.5` | **51 x 48** (51.2) | `kitchen` | - | Kitchen appliance. Cooktop may use 2-4 px foreshortening. |
| `fridge` | Fridge | `1.2 x 2.1` | **38 x 67** (38.4 x 67.2) | `kitchen` | - | Wall-backed tall piece. Door faces the room. |
| `rug` | Rug | `2.6 x 1.6` | **83 x 51** (83.2 x 51.2) | `cozy` | - | Catalog box is tall because the grey box uses the same standing rectangle as other pieces. Draw the rug **flat and low** on the floor band, inside that canvas, with transparent pixels above the rug. Bottom row still touches the floor line. Optional 2-4 px of far-edge foreshortening. |
| `plant` | Plant | `0.9 x 1.6` | **29 x 51** (28.8 x 51.2) | `cozy` | - | Pot on the floor line. Leaves fill the height. |
| `wardrobe` | Wardrobe | `1.6 x 2.2` | **51 x 70** (51.2 x 70.4) | `cozy` | - | Wall-backed tall piece, same height as the bookshelf. |
| `desk` | Desk | `2 x 1.2` | **64 x 38** (38.4) | `books` | - | Same height family as the table. Top may show 2-4 px of surface. |

Default grey-box fills, for reference: bed `#c4a484`, table `#b9896a`, chair `#8d6a4a`, sofa `#c46b6b`, lamp `#e0b84a`, bookshelf `#7d5a40`, stove `#6e6a66`, fridge `#d7e2ea`, rug `#8f4d3a`, plant `#6a8f5a`, wardrobe `#6f5344`, desk `#a9845a`. Grey-box outline is `#3f3a34` (`PIECE_OUTLINE` in `src/furniture/tint.ts`).

Tallest pieces are the bookshelf and wardrobe at **70 px**. Room interior above the floor line is about **133 px**, so those pieces sit well below the ceiling band. The standing doll is **49 px**, shorter than the lamp (**58 px**) and taller than the chair back (**42 px**).

### Anchor and baseline

- Anchor every furniture PNG at bottom-center: Phaser origin `(0.5, 1.0)`.
- The bottom pixel row of the opaque drawing touches the bottom edge of the canvas.
- Leave zero transparent padding under feet, legs, plinths, or the rug fringe.
- Placement in the game sets the piece bottom on `roomFloorLine` (`pieceRect` in `StageScene`). Extra padding makes the piece float.

Horizontal trim: either export at the exact canvas width in the table, or center the drawing on that canvas. The opaque pixels should fill the catalog width so the piece matches its placement span.

### Seat surface height

`seatOn` in `src/doll/sit.ts`:

```text
seatY = floorY - pieceHeight * 0.42
```

Y grows downward, so the seat is 42% of the piece height above the floor.

| Piece | World height | Seat height | Seat line on the art canvas |
|---|---|---|---|
| Chair | `1.3` units = `41.6` px | `17.472` px | **17 px** up from the bottom of the 42 px canvas |
| Sofa | `1.3` units = `41.6` px | `17.472` px | **17 px** up from the bottom of the 42 px canvas |
| Bed | `1.4` units = `44.8` px | `18.816` px | **19 px** up from the bottom of the 45 px canvas |

Paint the sittable surface on that line. The sitting doll's seat contact lands there. Chair and sofa share one seat height so one sitting pose fits both. The bed seat is 2 px higher, still inside the same sitting drawing.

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

Today a tint replaces the grey-box fill and leaves the outline `#3f3a34`. Pixel art needs a tint-ready convention so wood, metal, and ceramic keep their material.

**Default for furniture: two-layer split.**

1. `public/assets/furniture/<id>.png` - fixed base. Wood, metal, ceramic, glass, soil, book pages. Painted in final colour. This layer ignores the tint.
2. `public/assets/furniture/<id>-tint.png` - tintable mask. Fabric, cushions, lamp shade, rug field, plant pot glaze, painted doors. Light neutral greyscale `#d8d8d8` to `#f5f5f5`, with 2-3 shading tones. Transparent where the base shows through.

A multiply of the chosen swatch over the greyscale mask keeps shading and stops a wooden bed frame turning neon pink.

**Allowed shortcut** for a piece that is almost all one fabric, such as a simple cushion: one greyscale sprite in `#d8d8d8` to `#f5f5f5`. Use the two-layer split as soon as wood or metal is visible.

Test every piece against all eight tints before export. Pink and Yellow are the stress cases.

## 5. Style, perspective, lighting, export

### Perspective

Straight-on dollhouse cutaway, matching the current side view. The child looks into the open front of each room.

Optional foreshortening: **2-4 px** of top surface on tables, desks, beds, stove tops, and rugs. Keep that depth the same on every piece so a table and a desk still share a family. Walls, wardrobe doors, fridge doors, and the doll stay straight-on.

### Lighting

Top-left key light. Soft, warm, toy-like. Ages 5-10 should read the silhouette first, then the colour. Shadows are 1-2 px, tucked on the bottom-right of forms. Keep contrast gentle. The grey-box stage background is `#d9d3c7`; room art can sit on that warm neutral.

### Outlines and shading

- 1 px outline in a darker hue of the local material. Warm brown `#6e5340` (doll) or `#3f3a34` (furniture) are the current grey-box outline colours and are good starting points.
- Use pure `#000000` only if a material truly needs it. Prefer a tinted dark.
- 2-3 shading tones per material: base, shadow, highlight.
- Clusters of pixels stay chunky enough to read when the camera zooms out to the whole house.

### Export

- PNG-32, transparent background.
- Nearest-neighbor only. Hard pixel edges.
- No anti-aliasing, no blur, no semi-transparent fringe or halo.
- Furniture and room pieces: exact canvas size from the tables above, drawing flush to the bottom edge.
- Doll layers: full 48 x 64 canvas, feet on the bottom edge.
- Index colour or truecolour both work, as long as alpha is 0 or 255 on exported edges.

### File names and folders

`docs/03-tech-brief.md` already reserves `public/assets/`. Use these paths:

```text
public/assets/rooms/<id>.png
public/assets/rooms/<id>-locked.png          optional dim variant; overlay is also fine
public/assets/house/stairs.png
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

- `public/assets/rooms/living-room.png` - 320 x 148
- `public/assets/furniture/chair.png` and `public/assets/furniture/chair-tint.png` - 32 x 42
- `public/assets/doll/dress/dress-flare.png` - 48 x 64
- `public/assets/doll/sit/top/top-shirt.png` - 48 x 64 sitting layer

Ids stay exactly as in the JSON. Never rename or renumber an id.

### Quick QA checklist

1. Drop the standing doll silhouette (49 px on the 48 x 64 canvas) next to the chair, sofa, bed, table, and doorway. The doll should read as about one third of the 148 px room.
2. Check doorway clearance: 62 px opening, doll 49 px, stair column about 28 px in the Living room and Bedroom.
3. Confirm every furniture bottom row sits on the floor line, with no transparent gap under the legs.
4. Confirm chair and sofa seat lines at 17 px, bed seat line at 19 px, and the sitting doll lands on those lines.
5. Flip the standing doll to face left. Layers still line up.
6. Stack every wardrobe piece on the body. No shirt floats off the torso; no shoe leaves the bottom row.
7. Run all eight furniture tints on the tint mask. Wood and metal stay wood and metal.
8. Zoom the mock with nearest-neighbor. Pixel edges stay square. No halo, no mixed pixel sizes.
9. Rug reads as a flat floor piece. Bookshelf, wardrobe, and fridge read as tall wall-backed pieces.
10. File names match ids. Canvas sizes match the tables.

When a later story wires these files into Phaser, keep `pixelArt: true` and `roundPixels: true`, place furniture with origin `(0.5, 1.0)` on `roomFloorLine`, and place the doll with the same bottom-center anchor on that line.
