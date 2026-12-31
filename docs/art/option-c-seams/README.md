# Option C doorway art package

Approved direction: at every interior seam keep the doorway on the **left** side of the 68 px cutaway pillar. The room on the **right** of the pillar becomes uninterrupted wallpaper, with continuous baseboard and floor. The kept left doorway shows a darkened hint of the neighbouring room's wallpaper.

Source repo state: `/workspace/dh-house-mock` at `c7f3126`. Nothing in this package was pushed.

## How the house draws seams today

- House art is smooth illustrated 2D at 256 px/unit (`public/assets/world-scale.txt`, `docs/04-art-standard.md`). Phaser uses `pixelArt: false` and `roundPixels: false`.
- Room backgrounds are opaque PNGs in `public/assets/rooms/`. **Both doorways of a seam are painted into those room backgrounds.** There is no separate doorway sprite.
  - `bedroom.png`, `living-room.png`: 2560 x 1178
  - `upper-hall.png`, `foyer.png`: 1434 x 1178
  - `kitchen.png`, `reading-nook.png`: 1664 x 1178
  - All RGBA, fully opaque, origin (0, 0), drawn at the room rect by `StageScene.drawRoom` at depth 1.
- The seam post is a separate sprite: `public/assets/house/seam-pillar.png` 100 x 1070, drawn at `SEAM_PILLAR_CANVAS_WIDTH` by seam height, origin (0.5, 0), depth 12.5. Shaft is 68 px (0.27 u), Option B.
- `public/assets/house/seam-threshold.png` is 260 x 26, centered on the seam at the floor line, depth 4. It draws the foot plate on both sides of the pillar. Option C keeps that plate, so this sprite stays.
- Seams are listed in `src/house/seams.ts`: living-room|foyer, foyer|kitchen, bedroom|upper-hall, upper-hall|reading-nook. `paintSeamPosts` in `StageScene` draws threshold then pillar.
- A locked reading nook is drawn by `drawRoom` with picture alpha 0.45 plus a `0x5c5853` rectangle at alpha 0.4. The hint baked into the upper hall is part of the upper-hall image, so it is not dimmed by that overlay. The default upper-hall file therefore contains the locked-looking hint.

## Files to install

Copy these over the repo paths of the same name:

| Package file | Repo path | Size | Change |
|---|---|---|---|
| `public/assets/rooms/bedroom.png` | same | 2560 x 1178 | Right doorway kept; interior replaced by darkened upper-hall wallpaper |
| `public/assets/rooms/living-room.png` | same | 2560 x 1178 | Right doorway kept; interior replaced by darkened foyer wallpaper |
| `public/assets/rooms/upper-hall.png` | same | 1434 x 1178 | Left doorway removed and filled; right doorway kept with darkened **locked** nook hint |
| `public/assets/rooms/upper-hall-nook-open.png` | same (new file) | 1434 x 1178 | Same as upper-hall, but the hint uses the unlocked blue nook wallpaper |
| `public/assets/rooms/foyer.png` | same | 1434 x 1178 | Left doorway removed and filled; right doorway kept with darkened kitchen hint. Stair notch in the baseboard is preserved |
| `public/assets/rooms/kitchen.png` | same | 1664 x 1178 | Left doorway removed and filled |
| `public/assets/rooms/reading-nook.png` | same | 1664 x 1178 | Left doorway removed and filled |

Do **not** replace `seam-pillar.png` or `seam-threshold.png`. Do not change origins, display sizes, or depths.

## Code changes

The six replacement backgrounds work with no code change. The unlocked-nook hint needs a small swap, because buying the nook redraws the house (`buyRoom` calls `drawHouse`).

Reference patch: `reference/nook-unlock-hint.patch` (applied and typechecked in the scratch copy).

1. `src/house/art.ts`
   - Add `export const UPPER_HALL_NOOK_OPEN_ID = 'upper-hall-nook-open'`.
   - In `loadHouseTextures`, also load `roomArtKey(UPPER_HALL_NOOK_OPEN_ID)` from `roomArtUrl(UPPER_HALL_NOOK_OPEN_ID)`.
   - Do not add it to `ROOM_ART_IDS`, or `src/house/art.test.ts` will expect a seventh standard room canvas.
2. `src/scenes/StageScene.ts`, `drawRoom`
   - Import `UPPER_HALL_NOOK_OPEN_ID`.
   - If `room.id === 'upper-hall'` and the placed `reading-nook` is not locked, and `roomArtReady(this, UPPER_HALL_NOOK_OPEN_ID)`, draw that texture instead of `upper-hall`.
   - Keep origin (0, 0), display size = room rect, depth 1.

Nothing else in doorway drawing should be removed. The pillar and threshold stay. The removed right-hand doorways are already absent from the replacement PNGs.

## Generator (future rooms)

`generator/build_option_c.py` rebuilds the package from the original room PNGs:

```bash
python3 generator/build_option_c.py --src /path/to/original/public/assets/rooms --out /tmp/option-c-rooms
```

Method:

- Right-hand room, left edge: copy that room's own wallpaper, baseboard and floor from a clean interior column, shifted horizontally and **not mirrored**, so sprigs keep their direction. Wall fill covers x 0..248 down to y 796. Baseboard and floor fill covers x 0..326 from y 796, except the foyer, which stops at x 300 so the stair notch at x 302 stays. A low-frequency gain matches the join to the wallpaper just to the right.
- Left-hand room, right edge: `generator/hint-mask-bedroom-right.png` is the kept-doorway interior mask, measured from the approved mockup on the 2560-wide bedroom. For a 1434-wide room the mask is shifted left by 1126 px so it stays aligned to the right edge. The mask covers the opening wall only (about x 2401..2526, y 135..768 on the bedroom). Frame, header, interior baseboard and lower band stay.
- Hint colour is the neighbour wallpaper multiplied by 0.622, sampled from neighbour x 70 onward so the outer edge column is not stretched into stripes.
- Locked nook hint uses the fitted locked-room colour transform before the 0.622 darken. The unlocked alternate uses the native blue nook.

For a future room, add its left-fill shift if it sits on the right of a seam, and point the left neighbour's hint at that room's wallpaper. The mask is shared because every current right-edge doorway uses the same painted opening.

## Verification

Scratch copy: `/workspace/door-art-c/scratch/repo`, served on port 4192. Whole-house capture uses the same camera as the approved mockup (zoom 0.35816618911174786, scroll 1785, 896, 7800 x 3000).

| File | What |
|---|---|
| `verification/before-house.png` | Current game |
| `verification/approved-house-option-C.png` | Approved mockup |
| `verification/after-house-locked-nook.png` | Scratch build with this package, nook locked |
| `verification/after-house-unlocked-nook.png` | Same, nook unlocked, alternate upper-hall hint |
| `verification/before-mockC-after.png` | Stacked overview: before, approved C, after |
| `verification/cmp-ul.png`, `cmp-ur.png`, `cmp-ll.png`, `cmp-lr.png` | Seam crops, approved mockup on top, this package below |

Result: all four seams show one doorway on the left of the pillar, continuous wallpaper/baseboard/floor on the right, and a darkened neighbour hint in the kept doorway. Foot plates remain on both sides of the pillar. Sprigs are not mirrored. Unlocked nook swaps the hall hint to blue.

Mean absolute difference against the approved mockup, seam crops: upper bedroom|hall 4.0, upper hall|nook 1.8, lower living|foyer 4.0, lower foyer|kitchen 3.2 (0-255). Whole image 0.63. Differences are mostly wallpaper phase (the mockup mirrored some fills) and the doll.

## Acceptance checks

- Each of the four interior seams shows exactly one doorway, on the left side of the pillar.
- The right side of each pillar is the right-hand room's wallpaper, with baseboard and floor continuing to the pillar.
- Kept doorways show a darkened hint of the next room: upper-hall in the bedroom, foyer in the living room, kitchen in the foyer, locked grey nook in the upper hall.
- After the reading nook is bought, the upper-hall hint shows the blue nook wallpaper.
- Foyer stair opening and front door are unchanged.
- Seam pillar and threshold sprites are unchanged.
- Room PNG sizes stay 2560/1434/1664 x 1178, RGBA, opaque.
- No mirrored sprig pairs beside a pillar.

## Weak spots

- Filled left walls keep the source wallpaper's soft vertical shading bands. They are close to the approved mockup but not perfectly flat, most visibly on the kitchen and reading nook.
- The generator reproduces kitchen and nook exactly, and the other rooms within a few channel levels of the packaged files (max channel delta 12 on the hint). Install the packaged PNGs, not a fresh generator run, if exact bytes matter.
- The unlocked hint is a code swap. If that code is skipped, the hall keeps the locked grey hint after the nook opens.
