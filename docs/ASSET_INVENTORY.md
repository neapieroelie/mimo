# Asset inventory & audit

Source: `mimo-assets.zip` (103 files, 42 MB) from Ava & Yoon. Each GLB was opened and measured
(bounds, materials, textures, morph targets, skins, animations, glTF extensions).

## ✅ Implemented at runtime (public/assets, 63 GLBs, ≈18 MB)

### Furniture: 3 sets, 25 models (656 KB total)
Untextured, colour-only materials (`MAT_Fabric / Accent / Paint / Wood / Metal / Ceramic / Glow`). Light and clean.
Footprints are read from the `_WxD` file-name suffix (1 cell = 1 m).

| Set | Items | Used as |
|---|---|---|
| Set 1 | bean couch 2×1 · checkered rug 2×2 · flower table 1×1 · paper ball light 1×1 · wavy frame | floor, rug, surface, floor lamp (glows), **wall** |
| Set 2 | bear plushie · book stack · candle · cat figurine · cube shelf · desk 2×1 · fluffy bed 1×2 · headphones · potted plant (healthy **+ wilting**) · rabbit chair · round rug 2×2 | bed, desk and plant = starter room; small items = **decor** (floor or table top); plant **wilts when the room is messy** |
| Set 3 | book stack · coffee table · console table 2×1 · glass bulb lamp · L couch 2×2 · record player · tripod side table · TV | surfaces, floor lamp, decor |

### Clutter: 27 models in 6 categories (9.4 MB), with `garbage_manifest.json`
Boxes & bags (3) · food & drink (5) · fast food (6) · paper (3) · plastic (3) · clothes piles (7).
Each has one embedded 512–1024 px base-colour atlas. Mapped to purchase categories in `progression.js → CLUTTER.pools`.

### Character (2.6 MB)
- `avatar_base.glb`: chibi, 1.06 m, **6 face morphs** (sad, happy, angry, surprised, pout, blink). Used for expressions by room condition and for blinking.
- 8 clothing GLBs (3 tops, 3 bottoms, 2 shoes), modelled in avatar space and layered as rigid meshes. Grouped into 3 outfits unlocked at levels 1–3.

### Pet (5.1 MB)
- `pet_capybara.glb`: **6 mood morphs** (happy, sad, angry, sleepy, surprised, sick) plus props (apple, rotten apple, bandage, sweat, tears, blush).
  Mood and props follow room condition: tidy = happy with apple, messy = sad and sweating, very cluttered = sick, bandaged, rotten apple.

## 📦 Supplied but not loaded (kept in `source-assets/`)

| File(s) | Why not used |
|---|---|
| `garbage/old/*` (8 scarves) | Not in `garbage_manifest.json`, and the folder is called “old”. Unclear if they’re retired or meant as clutter. **Confirm.** |
| `Characters/.../previews/*` (3 outfit GLBs) | Duplicates of base + clothing combos. The game assembles outfits live. |
| `Characters/.../rigging/avatar_base_mixamo.fbx` | FBX can’t be loaded efficiently on the web, and the GLB isn’t skinned to it. See issue 4. |
| `Characters/.../source/sd_v2_character_builder.py` | Blender build script (source, not runtime). |
| `Pets/.../old/pet_capybara_v1_no_expressions.glb` | Superseded by the version with expressions. |
| 46 loose `*_basecolor.png` / `capybara_normal.png` | Already embedded inside the GLBs. |

## ⚠️ Technical issues found

1. **No room model.** No floor or walls were supplied, so a code-built placeholder room (6 × 6 m, palette colours) stands in. *Blocks final visuals, not development.*
2. **Origins differ between models.** Most furniture is centred on its footprint, but some is back-aligned: desk z −0.50 → 0.12, cube shelf −0.50 → −0.10, console table −0.50 → 0.005, wall frame 0 → 0.07. The flower table sits off-centre (x −0.38 → 0.43). Many clutter props are off-centre (e.g. takeout cup x −0.07 → 0.22). It works now (the code compensates), but agree a convention for new models: **footprint-centred, floor at y = 0, front facing +Z, wall pieces with their back at z = 0**.
3. **Footprint labels vs real size.** Cube shelf (1.08 m), TV (1.12 m) and coffee table (1.12 × 0.79 m) are labelled 1×1 but overhang the 1 m cell. Small objects (candle 7 cm, cat 8 cm, headphones) are labelled 1×1 too. They’re handled as decor that sits on surfaces, but please confirm that intent.
4. **Character isn’t skinned.** `avatar_base.glb` has no skeleton, and the Mixamo rig is a separate FBX, so there’s no walk or idle animation and clothing can’t deform. Needed: one skinned GLB (avatar + every clothing piece weighted to the same armature) plus animation clips.
5. **Capybara is heavy for its size:** 5.1 MB, with a 2048² base colour and a 2048² normal map (3 MB). It also uses `KHR_materials_transmission`, which costs Three.js an extra render pass. Suggested: 1024² WebP/KTX2 textures and no transmission (or very subtle) → ~1 MB.
6. **Clutter is true-to-life scale** (soda can ≈ 10 cm), which looks like specks from the game camera. It’s shown at **1.7×** (`CLUTTER_DISPLAY_SCALE` in `room.js`). Either keep that or model clutter chunkier.
7. Small negative y-min values (soda can −0.007, takeout cup −0.007) make those props sink slightly into the floor. Cosmetic.
8. Packaging: the folder is misspelled (`furniature sets`) and the furniture arrived as nested zips. It was renamed and flattened in the project.
9. glTF extensions in use (Three.js supports them all): `KHR_materials_sheen` (clothes piles), `KHR_materials_specular` (plastics), `KHR_materials_emissive_strength` (lamps, candle), `KHR_materials_clearcoat` and `KHR_materials_transmission` (capybara).

## 🎨 From Angel's Figma (src/assets/brand)

| File | Figma node | Used in |
|---|---|---|
| mimo-logo.svg | team file (sent Dec 7): mark + “mimo” + “mindful moments” | HUD (top left), loading screen |
| mimo-mark.svg (also public/favicon.svg) | mimo-logo 74:359 (mark only) | receipt footers, favicon |
| barcode.svg | barcode_code128 78:697 | receipt footers |
| gear.svg | Subtract 120:1615 | SETTINGS row, HUD gear |
| close.svg | Closebtn 204:1762 | notebook and shop close |
| cart.svg | Group 7 115:1320 | HUD catalogue button, catalogue title |
| triangle.svg | menu-options arrow | menu rows |
| mute.svg / volume.svg | settingsMenu/Variant2, Variant3 | sound slider |
| receipt-button.svg | ReceiptButton 163:1724 | HUD receipts (Journal) button (label rendered as text) |

## 🧩 Temporary placeholders (all labelled in-game under **Prototype**)

| Placeholder | Where | Replace by |
|---|---|---|
| Room shells for 5 rooms (floor, walls, cut-away walls, trim) | `src/scene/RoomShell.jsx`, `src/config/rooms.js` | `PLACEHOLDERS.roomShell.file` in `assets.js` (checklist E1) |
| Doors (4) and door signs | `src/scene/Doors.jsx` | door GLB (checklist E11) |
| **Room basics, 26 items built in code**: nightstand, wardrobe · shower, toilet, sink, bathtub, mirror, bath mat · sofa, armchair, TV & stand, low table, floor lamp, rug · fridge, counter, kitchen sink, stove, dining table, dining chair, jar shelf · office desk, office chair, bookshelf, drawer unit, corkboard | `src/scene/fixtures.js` (one builder each), listed in `assets.js` as `file: 'proc:<name>'` | a GLB per item: change `file` to the .glb path, nothing else (checklist E12) |
| Some icons (Lucide): mic, camera, trash, rotate, move, lock… | UI files | Angel’s icon set (SVG) |
| Set names “Set 1/2/3”, item display names | `assets.js` | team naming |
| Catalogue previews (rendered live from the GLBs) | `scene/thumbnails.js` | optional `thumb:` PNGs |
| Derived tints (`--oat-deep`, verdict chip text colours) | `styles/tokens.css` | Figma variables |
| Demo receipts and keyword feedback | `src/ai/demo.js` | live AI key |
