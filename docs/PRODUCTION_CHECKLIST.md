# Production checklist

Everything still needed to finish Mimo, by category. Same data as `PRODUCTION_CHECKLIST.csv`.

**57 items:** 29 essential · 28 optional · **0 currently block development** (every gap has a labelled placeholder).

## Branding & UI/UX

| ID | Item needed | Why | Format | Specs | Essential? | Blocks? | Temporary solution | Owner | Status |
|---|---|---|---|---|---|---|---|---|---|
| B1 | Logo: wordmark + app icon | Shown in HUD, menus, loading screen and browser tab | SVG | From Figma mimo-logo 74:326/74:359 | Essential | No | Done: official lockup (mimo-logo.svg) in HUD and loading screen; mark in receipts and favicon | Angel | Done |
| B2 | Remaining icons | Close, gear, cart, menu arrow, mute/volume and receipts button now come from Figma. Still missing: mic, camera, upload, pencil, trash, plus, rotate, move, put away, lock, points leaf, verdict icons | SVG | 24 px grid, one colour (currentColor), consistent with the Figma close/gear style | Essential | No | Lucide icons for the missing ones | Angel | In progress |
| B3 | Figma variables export | Palette, type scale and semantic text colours | Figma variables | — | Essential | No | Done: read from Figma (incl. Dark Cocoa, Porcelain, Warm Linen) | Angel | Done |
| B4 | Remaining screen mockups | Built from Figma: Start Page, Settings, notebook Journal shell, shop Catalogue shell. Still undesigned: in-room HUD layout, inner Journal pages (review, reflection, feedback, history), placement & edit toolbar, tidy confirmation, level-up, mobile | Figma frames (node-specific links) | Desktop 1440×900 and mobile 390×844 | Essential | No | Prototype layouts in the Figma style | Angel | In progress |
| B5 | Interaction states | Figma has hover for menu rows and the Start Button. Still needed: inputs, mic recording, camera denied, scan failed, duplicate receipt, AI error, not enough points, invalid placement, disabled | Figma component variants | Default / hover / pressed / disabled / focus / error | Essential | No | Prototype states | Angel | In progress |
| B6 | Onboarding / first-time flow | The game has no tutorial; new players don’t learn the loop | FigJam flow + Figma frames | 3–4 steps max; skippable | Essential | No | None (README explains the loop) | Angel | Open |
| B7 | Names & microcopy | Set names, item names, what points are called, tone guide for AI feedback | Doc | Short; matches the nonjudgmental tone | Essential | No | “Set 1–3”, “points”, wording in prompts.mjs | Angel | Open |
| B8 | Level-up celebration design | Moment of delight when sets unlock | Figma + motion spec (or Lottie JSON) | ≤ 2 s; easing values | Optional | No | Wiggling badge + confetti | Angel | Open |
| B9 | Room-condition indicator | Shows how tidy the room is beyond the 3D cues | Figma component | 4 states: tidy / lived-in / messy / very cluttered | Optional | No | Small text chip under the level card | Angel | Open |
| B10 | Designed catalogue thumbnails | Consistent, art-directed previews | PNG | 512×512, transparent, same angle and lighting | Optional | No | Auto-rendered from the GLBs | Angel | Open |
| B11 | Button text contrast | Figma Start Button puts Oat Milk text on Morning Mist (1.6:1) and on the hover slate (3.1:1); WCAG needs 4.5:1 (3:1 for 24 px+) | Figma component update | Prototype uses Dark Cocoa text (4.9:1) with Porcelain text on hover | Essential | No | Dark Cocoa text | Angel | Open |
| B12 | Notebook & shop tab meanings | Tabs have no labels in Figma. Prototype: Journal rose=add, honey=review, sage=reflect, mist=feedback, lilac=past receipts; Catalogue rose=furniture, honey=decor, sage=rugs & walls, mist=clothing, lilac=levels | Reply / Figma annotation | Confirm mapping; decide if tabs need text or icons | Essential | No | Tooltips + screen-reader labels | Angel | Open |
| B13 | Text style fixes in Figma | “Upload Recept” typo (built as “Upload receipt”); Label style is named 14 px Medium but defined as 16 px SemiBold | Figma update | — | Optional | No | Corrected in code | Angel | Open |
| B14 | Credits copy | The CREDITS receipt lists names and roles from the brief | Reply | Names, roles, links to portfolios? | Optional | No | Roles from the brief | Angel | Open |
| B15 | Room & door UI | Door signs, the house map, the room name chip, the “new room” level-up line and the fade between rooms have no mockups | Figma frames | Sign readable at the diorama zoom; locked state | Optional | No | Prototype styling in the Figma palette (one pastel per room) | Angel | Needs review |
| B16 | Placement controls | Rotate (45°) / fine turn (15°) buttons, angle readout, snapping hints and footprint colours have no mockups | Figma frames | Toolbar states: valid, invalid with reason, tucked chair | Optional | No | Prototype toolbar in the palette | Angel | Needs review |

## 3D Environment & Furniture

| ID | Item needed | Why | Format | Specs | Essential? | Blocks? | Temporary solution | Owner | Status |
|---|---|---|---|---|---|---|---|---|---|
| E1 | Room shell models for all 5 rooms (floor, four walls with door openings, ceiling, trim; front/right walls also as low cut-away versions) | The house is the hub of the game: bedroom, bathroom, living room, kitchen, office are code placeholders (palette colours, tiles / planks). The eyes view (V) also needs the front and right walls and a ceiling | GLB (glTF 2.0) | Metres, Y-up; floor top at y = 0; 6×6 m interior centred on origin; back wall inner face z = −3, left wall x = −3; ≤ 10k tris; textures ≤ 1024² | Essential | No | Code-built room in palette colours | Ava & Yoon | Open |
| E2 | Pivot convention re-export | Desk, cube shelf, console table, wall frame are back-aligned; flower table is off-centre | GLB | Origin = footprint centre on the floor; front faces +Z; wall items’ backs at z = 0 | Optional | No | Code compensates per item | Ava & Yoon | Open |
| E3 | Footprint confirmation | Cube shelf, TV and coffee table are wider than their 1×1 label; tiny items are also labelled 1×1 | Reply / decision | Confirm the footprint per item, or re-model to fit | Optional | No | Tiny items treated as decor for tables | Ava & Yoon | Open |
| E4 | More wall items | Only 1 wall piece exists; walls feel empty | GLB | Back at z = 0, origin bottom-centre, ≤ 0.1 m deep | Optional | No | Wavy frame only | Ava & Yoon | Open |
| E5 | Furniture set 4+ | Level 5 (Office) unlocks a room but no furniture | GLB with _WxD names | Same material naming (MAT_*); ≤ 3k tris per item | Optional | No | Level 5 = room only | Ava & Yoon | Open |
| E6 | Decision on garbage/old scarves | 8 scarves are outside the manifest; unclear if they should be clutter | Reply | — | Optional | No | Not used (kept in source-assets) | Ava & Yoon | Open |
| E7 | Clutter scale decision | Real-size clutter reads as specks at game distance | Reply, or re-model | Either keep the 1.7× display scale or model chunkier | Optional | No | Shown at 1.7× | Ava & Yoon | Open |
| E8 | Clutter for missing categories | Beauty (bottles, packaging), gift wrap, electronics cables and packaging | GLB | ≤ 3k tris, one 512² atlas, origin floor-centred | Optional | No | Reuses bags and boxes | Ava & Yoon | Open |
| E9 | Capybara texture optimisation | 5.1 MB; a 2048² normal map plus a transmission material slow mobile | GLB | 1024² WebP / KTX2; drop or soften transmission; target ≤ 1.5 MB | Optional | No | Loaded as supplied | Ava & Yoon | Open |
| E10 | Colour variants for furniture | The shop mock shows 3 colour swatches under “bean couch” | GLB per variant, or one GLB with named material variants (KHR_materials_variants) | Same geometry; 2–3 palette options per item | Optional | No | Swatches omitted | Ava & Yoon | Open |
| E11 | Door model | One door per connection in the house plan (4 doors); they are code-built boxes, and doorways on the cut-away walls are just gaps | GLB, hinge or centre origin on the floor | ≈0.86 × 1.75 m opening (character is 0.9 m tall); front faces +Z; separate panel mesh so it can be tinted per room | Essential | No | Code door tinted with the room colour + canvas name sign | Ava & Yoon | Open |
| E12 | Room basics (26 items) | Each room opens furnished: nightstand, wardrobe · shower, toilet, sink, bathtub, mirror, bath mat · sofa, armchair, TV & stand, low table, floor lamp, rug · fridge, counter, kitchen sink, stove, dining table + chair, jar shelf · office desk + chair, bookshelf, drawers, corkboard | GLB with _WxD names | Footprints as in assets.js (basic_*); front +Z, origin floor-centred; same material naming | Essential | No | Built in code from rounded shapes (src/scene/fixtures.js) | Ava & Yoon | Open |

## Characters & Clothing

| ID | Item needed | Why | Format | Specs | Essential? | Blocks? | Temporary solution | Owner | Status |
|---|---|---|---|---|---|---|---|---|---|
| C1 | Skinned character GLB | The avatar has no skeleton in the GLB (the rig is a separate FBX), so it can’t animate | GLB with armature | Same proportions; ≤ 60 bones; Mixamo-compatible naming fine | Essential | No | Code rig built at runtime (autoRig.js): walks, jumps, blinks | Ava & Yoon | Open |
| C2 | Character animations | Idle, walk and jump (essential); happy, sad and tidy-up (nice) | Animation clips in GLB on the same armature | 30 fps, in-place, looping idle/walk; jump as anticipation / air / land | Essential | No | Procedural idle, walk and jump poses in code | Ava & Yoon | Open |
| C3 | Clothing weighted to the skeleton | Rigid clothes won’t follow an animated body | Skinned GLB per piece, shared armature | Same slots: top / bottom / shoes | Essential (once C1 exists) | No | Clothes auto-weighted to the code rig (armpit stretches a little) | Ava & Yoon | Open |
| C4 | Accessories | The brief lists accessories; none supplied | GLB | Attach points (head / hand bone names) or avatar-space rigid meshes | Optional | No | “None yet” note in the Catalogue | Ava & Yoon | Open |
| C5 | Clothing for level 4+ | Level 4 unlocks furniture only | GLB | Same avatar space as existing clothes | Optional | No | None | Ava & Yoon | Open |
| C6 | Pet animations | The capybara only bobs; mood is shown with morphs and props | Animation clips | Idle, eat apple, sleep; 30 fps | Optional | No | Code bob + mood morphs | Ava & Yoon | Open |

## Gameplay & Rules

| ID | Item needed | Why | Format | Specs | Essential? | Blocks? | Temporary solution | Owner | Status |
|---|---|---|---|---|---|---|---|---|---|
| G1 | Points per intentional item & reflection bonus | Core reward value | Decision | Temp: 15 per item, +5 per receipt | Essential | No | Temp values in progression.js | Whole team (Nea implements) | Needs approval |
| G2 | Level thresholds & number of levels | Pace of unlocks | Decision | Temp: L2 40 · L3 100 · L4 180 · L5 280 | Essential | No | Temp values | Whole team (Nea implements) | Needs approval |
| G3 | Unlock mapping (furniture + clothing + room per level) | What each level gives | Decision | Rooms (from Nea): L1 bedroom · L2 bathroom · L3 living room · L4 kitchen · L5 office. Temp: starter → Set 1 → Set 2 → Set 3; outfits at L1–3 | Essential | No | Temp mapping | Whole team (Nea implements) | Needs approval |
| G4 | Clutter generation rules | How much mess excess spending creates, and which kind | Decision | Temp: 1 per excess item, max 4 per receipt, 18 in room; category pools | Essential | No | Temp rules | Whole team (Nea implements) | Needs approval |
| G5 | Cleaning costs | Spend vs earn balance | Decision | Temp: small 4 · medium 6 · large 10; 20% off whole room | Essential | No | Temp values | Whole team (Nea implements) | Needs approval |
| G6 | Room-condition thresholds & reactions | When the pet, character and plant react | Decision | Temp: 0 / 1–3 / 4–7 / 8+ | Optional | No | Temp tiers | Whole team (Nea implements) | Needs approval |
| G7 | “Needs more context” & disputes | Can unanswered items be applied? Can a verdict be disputed after applying? | Decision | Temp: unclear = no effect; can’t dispute after applying | Essential | No | Temp behaviour | Whole team (Nea implements) | Needs approval |
| G8 | Furniture placement rules | Duplicates allowed? Decor on surfaces? Wall items on both walls? | Decision | Temp: duplicates yes; decor on tables; both walls | Optional | No | Temp rules | Whole team (Nea implements) | Needs approval |
| G9 | Starting room & outfit | First impression | Decision | Temp: bed, desk, plant; sweater outfit | Optional | No | Temp layout | Whole team (Nea implements) | Needs approval |
| G10 | AI assessment criteria & tone | What counts as intentional vs excess; wording | Review server/prompts.mjs | Keep nonjudgmental; no price-only judgements | Essential | No | Draft prompt | Whole team (Nea implements) | Needs review |
| G11 | Currency & locale | Receipts may be in other currencies | Decision | Temp: CAD default; AI reads the receipt currency | Optional | No | CAD | Whole team (Nea implements) | Needs approval |
| G12 | Start menu vs “enter the room immediately” | Figma has a start menu; the brief says open straight into the room | Decision | Temp: menu shown over the live room; SHOW_START_MENU in src/config/ui.js | Essential | No | Menu over the room | Whole team (Nea implements) | Needs approval |
| G13 | House plan & room sizes | Rooms now have their own sizes (bathroom 3×4, bedroom 6×5, living 7×5, kitchen 4×4, office 4×4 m) and an open kitchen; the team should confirm the plan | Decision + floor plan sketch | Room sizes in metres, which rooms connect, door and opening positions | Optional | No | Temp plan in rooms.js (HOUSE), drawn on the house map | Whole team (Nea implements) | Needs approval |
| G14 | Open kitchen: how much you can see | From the living room the kitchen shows faintly over the breakfast bar; how hidden should it be until you walk in? | Decision | Veil strength 0–1; whether the kitchen sounds / smells (steam) give hints | Optional | No | Frosted veil at 0.8 (OPEN_PLAN.veilOpacity) | Whole team (Nea implements) | Needs approval |

## Technical

| ID | Item needed | Why | Format | Specs | Essential? | Blocks? | Temporary solution | Owner | Status |
|---|---|---|---|---|---|---|---|---|---|
| T1 | Anthropic API key | Live receipt reading and assessment | Env var on the server (.env) | ANTHROPIC_API_KEY; never in frontend code | Essential | No | Labelled demo mode | Nea | Open |
| T2 | API budget & spend limit | A shared portfolio link could run up cost | Console setting | Set a monthly limit; the server already limits 30 requests/min per IP | Essential | No | — | Nea | Open |
| T3 | Hosting with HTTPS | Portfolio sharing; camera and mic need HTTPS | Node host (Render / Railway / Fly) or static host for demo | npm start; set env vars on the host | Essential | No | Runs locally | Nea | Open |
| T4 | Asset spec sheet for the 3D team | Prevents scale and pivot issues in new models | Doc (in docs/ASSET_INVENTORY.md) | GLB, metres, Y-up, +Z front, floor-centred origin, ≤ 1024² textures, _WxD names | Essential | No | — | Nea | Open |
| T5 | Asset optimisation pass | ≈18 MB first load; slow on mobile data | gltf-transform optimize (KTX2 / WebP, Meshopt) | Target ≤ 8 MB total | Optional | No | Original files | Nea | Open |
| T6 | Real-device testing | Camera, mic and touch placement are only tested in headless Chrome | — | iOS Safari, Android Chrome, desktop Firefox and Safari | Essential | No | — | Nea | Open |
| T7 | Privacy note & consent copy | Receipts and voice are personal data | Copy (Angel) + screen | Explain what’s sent to AI, what’s stored (device only), how to reset | Essential | No | Short in-app notes | Nea | Open |
| T8 | Cloud save / accounts | Progress is per browser (localStorage) | Decision | Only if needed beyond the portfolio demo | Optional | No | localStorage | Nea | Open |
| T9 | Music & sound effects | Figma settings include a volume slider, but there is no audio yet | MP3 + OGG | Loopable ambient track (<1 MB), short UI sounds (<50 KB each); licence noted | Optional | No | Slider saves a value; label says no sounds yet | Nea | Open |
