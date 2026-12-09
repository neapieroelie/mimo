# Mimo · Mindful Moments — playable prototype

A cozy, browser-based 3D room that grows with your real-life purchasing habits.
Scan a receipt, explain why you bought it, get gentle AI feedback, earn XP
(or some mess), level up, and decorate your one room from the **Catalogue**.

Built with **React Three Fiber** (Three.js), **Vite**, **Zustand** and a tiny
**Express** proxy for the AI. All 3D models are the team’s own (Ava & Yoon).
The UI follows Angel’s Figma ("mockup" file, Design page): logo, receipt-style
menus, the notebook Journal and the shop Catalogue. See `docs/FIGMA_IMPLEMENTATION.md`.

---

## 1. Run it

Requires **Node 20.6+**.

```bash
npm install
npm run dev:all        # game on http://localhost:5173  +  AI proxy on :8787
```

- No API key yet? It still runs, in **Demo mode · simulated AI** (labelled in the
  top-right corner and on every AI screen).
- `npm run dev` runs the game alone (also demo mode).
- `npm test` runs the rules tests (progression, placement, clutter, receipts, demo AI).
- `npm start` builds and serves game + AI from one Node server (for hosting).

## 2. Test the whole loop (≈3 minutes)

The game follows the original concept (professor feedback, Dec 2026): **one room**, one clear loop.

1. **START GAME** drops you into an **empty bedroom**. A short **tutorial** walks you through the loop
   (Skip any time; replay it from **?** → Replay the tutorial).
2. **scan receipt** (right side, or **R**) opens the receipt flow: **Upload photo**, the round **scan** button,
   **Enter manually**, or **Try a sample receipt**. In demo mode the photo isn’t read: you get sample data, clearly marked.
3. **Check the details**, then **Looks right**.
4. **Why did you buy it?** Type or say a reason. Try *“I needed to replace my old shoes because they were broken.”*
   or *“I bought this because I was stressed.”*
5. **Get feedback**: each item is *Intentional*, *Unintentional* or *Needs a bit more context* (answer the
   question). **Not quite right? Explain more** corrects it before anything happens.
6. **Apply to my room**: intentional items earn **XP** (+15 each, +5 for reflecting, +5 for honesty on an
   unintentional item). Unintentional items make a **mess** in the room.
7. **XP and level** are always at the top left: the bar fills toward the next level.
8. **Mess**: the **broom** under the XP bar opens *Your Room is Dirty!*. Cleaning costs the XP you’ve made
   in your current level: you go back to the start of the level but **never drop a level**.
9. **Decorate**: levels unlock bedroom furniture in the **catalogue** (right side, or **C**). Place, drag, turn
   (**R** 45°, **Q / E** 15°). You own one of each piece. Chairs tuck into tables; small decor sits on table tops.
10. **journal** (right side, or **J**) has tabs with icons, as in Angel’s design:
    **+ New entry** (Upload Receipt / Record Journal, with your latest entry beside it) ·
    **Past receipts** (each entry: date, purchase, cost, purchase type, journal, notes, XP) ·
    **Level & XP** (progress, how to earn XP, recent XP changes) · **My journal** (free writing) ·
    **Goals & about me**. The first journal page each day is **+10 XP**; each goal is **+10 XP** (up to 3 a day).
11. **Walk and jump** (tap the floor, **WASD**, **Space**), **eyes view** (**V**), dress up in **Catalogue → Clothing**,
    and customise your look from the **pause** screen (**Esc**). Reload: everything is saved.

14. **Use things.** Walk up to furniture and press **E** (a little “E · …” bubble shows what's in reach), tap it and
    pick the action in its bar, or click it in the eyes view. The character walks over first.
    **Jump on the bed**, **sit** on sofas, armchairs and chairs (move, Space or E to get up), switch **lamps** and the
    **candle** on and off, **watch TV** (three little looping shows, *Next channel* in the bar), **play a record**,
    turn on the **shower** or the **stove**, **run the taps**, **flush**, **splash about** in the bath, hug the bear,
    pat the cat, water the plant. Bath bubbles, swaying plants and dust in the air move on their own.
    On/off states are remembered on this device. What each item does: `src/config/interactions.js`.

**Catalogue** (**C**): Angel’s two-page book with a tab per level (**lvl 1 … lvl 5**) and a **Bedroom** filter
(the only room for now). Each level is a set: **furniture** on the left page, **accessories** on the right, and every
level adds more accessories (3 → 6 → 7 → 8 → 9). The last tab is **Clothing**.
1. **Bare Basics**: a plain single bed, desk, chair, nightstand and wardrobe in greys and whites.
2. **Soft & Cute**: the team’s rounded, pastel pieces (fluffy bed, rabbit chair, bear plushie…).
3. **Cozy Textures**: wood grain, chunky knit, wicker, bouclé and corduroy.
4. **Lounge & Music**: velvet bean couch, oak console, record player, TV.
5. **Dream Bedroom**: oak canopy bed with linen drapes, vanity, plants, jewellery box, perfume tray.
Levels and what they unlock: `src/config/progression.js` (`unlocks` + `accessories`). Textures are drawn in code
(`src/scene/textures.js`); which piece gets which: `src/config/finishes.js`. Level 1’s plain pieces and the new
level 5 pieces are built in code (`src/scene/fixtures.js`, `src/scene/collection.js`) until the team models them.

**Window**: the bedroom has a window in the back wall with a little world outside (sky, sun or moon, drifting
clouds, hills and trees, birds flying by in the day, stars and fireflies at night). It follows **the player’s own
clock**, so it’s day, sunset or night where they are, and the room’s light softens at night (lamps matter more).
Add `?hour=21` to the address to show any time of day (handy for demos). Code: `src/scene/Window.jsx`,
`src/game/logic/daylight.js`; where the window sits: `src/config/rooms.js → windows`.

**Help**: the round **?** on the right edge (or the **?** key) opens an FAQ (how to play, moving, furniture,
using things, eyes view, saving) and the full keyboard list. **J** opens the journal, **C** the catalogue.

**Settings** (gear, top right) opens the settings receipt: continue, **how to play**, **what is Mimo**, credits, quit to the start menu, and volume.
**Prototype panel** (bottom-right chip, or Settings → Prototype tools): add points, jump to max level, spawn clutter,
reset the save. Testing tools only, not part of the game.

Try logging the same receipt twice: the second time is blocked so it can’t award points again.

## 3. AI setup (live receipt reading + assessment)

The browser never sees the key. The Node proxy (`server/index.mjs`) calls Claude.

1. Create an API key at <https://platform.claude.com> (Nea’s account or a team account; it’s billed per use).
2. `cp .env.example .env` and set `ANTHROPIC_API_KEY=...`
   (`ANTHROPIC_MODEL` defaults to `claude-sonnet-5-5`, which reads images).
3. `npm run dev:all`. The corner chip changes to **Live AI**.

| Endpoint | Does |
|---|---|
| `GET /api/ai/status` | tells the game whether live AI is available |
| `POST /api/ai/receipt` | photo → store, date, items, prices, categories, total (structured via tool-use) |
| `POST /api/ai/assess` | items + reflections + recent history → verdict, explanation, follow-up question |

Prompts and output schemas live in `server/prompts.mjs`: edit tone and rules there, not in the UI.
If the live call fails, the player sees an error with **Try again**, or can choose
**Use demo feedback (simulated)**, which is labelled as such in the Journal history.

**Privacy.** Photos are downscaled and re-encoded in the browser (which strips location data),
sent once, and never stored, on the server or in the save. The prompt tells the model never to
return card or account numbers, and the client also masks any long digit runs. Only store, date,
items, prices, categories, reflections and verdicts are saved, on the player’s device (localStorage).
A per-IP rate limit (30 requests/min) protects a shared link.

### How Mimo judges a purchase
There's no single line between a want and a need, so Mimo doesn't try to draw one. It judges whether a purchase fits
what **this player** says matters (Journal → **About me**: values, what they're working on, their idea of "enough")
and whether they chose it or something pulled them into it (the sale, impulse, mood, hype). When it isn't sure it asks.
"Not quite right? Explain more" teaches it: those notes are remembered and sent next time. Honest "I wanted it"
answers still earn a few points. To check the AI stays fair after changing its instructions (`server/prompts.mjs`),
run the want-vs-need test set: `node --env-file=.env tools/run-evals.mjs`.

## 3b. Music, sound & your playlist

- Everything you hear is made in code (Web Audio), so there are no sound files to license. One volume slider (pause menu) controls it all.
- The **record player** starts on the bedroom desk. Walk up and press **E**, or select it → **Play a record** / **Choose music**.
- **Music panel** (pause → MUSIC, or the little “now playing” pill bottom-left):
  - **Mimo lo-fi**: three cozy tracks made in code.
  - **My songs**: pick MP3 / M4A / WAV / OGG files from your computer. They stay in this browser (IndexedDB) and are never uploaded or put in the cloud save.
  - **Spotify**: paste a playlist link (Spotify → ⋯ → Share → Copy link to playlist). It plays through Spotify’s own player in the corner: full songs if you’re signed in to Spotify in that browser, 30-second previews otherwise.
- The TV has a soundscape per channel and gets quieter as you walk away; showers, taps, baths, flushes, kettles, bouncing and sitting all make little sounds.

## 4. Project structure

```
mimo/
├─ public/assets/            ← the team’s GLBs, organised (see docs/ASSET_INVENTORY.md)
│  ├─ furniture/set01..03/
│  ├─ clutter/<category>/    (+ garbage_manifest.json)
│  ├─ characters/avatar, characters/clothes
│  └─ pets/capybara
├─ source-assets/            ← supplied files not loaded at runtime (FBX rig, previews, builder .py, loose textures, old versions)
├─ server/                   ← AI proxy (index.mjs) + prompts.mjs
├─ src/
│  ├─ config/                ← ✏️ EDIT HERE: assets.js · progression.js · room.js
│  ├─ game/logic/            ← pure gameplay rules (no UI): progression, placement, clutter, receipts, actors
│  ├─ game/store.js          ← saved state + actions
│  ├─ ai/                    ← client.js (talks to proxy) · demo.js (simulated AI)
│  ├─ scene/                 ← 3D: RoomScene, RoomShell (placeholder), Model, transforms, thumbnails,
│  │                            ItemFx + interact (using things), tvShows, surfaces (floors/walls), dressing (bed extras)
│  ├─ audio/                 ← all sound, made in code: engine (volume, effects) · lofi (Mimo tracks) · tv · music (record player, your songs, Spotify)
│  ├─ ui/                    ← HUD, Journal, Catalogue, MusicPanel, SpotifyDock, Showcase (pause screen), overlays, uiStore
│  └─ styles/tokens.css      ← brand palette, type, radii (Angel: single source)
├─ tests/                    ← npm test
└─ docs/                     ← inventory, decisions, production checklist
```

Gameplay logic never imports UI, and UI never hard-codes rules or file paths.

## 5. Replacing or adding assets

**Swap a model:** drop the new `.glb` in `public/assets/...` and change its `file` path in
`src/config/assets.js`. Keep the same conventions: metres, Y-up, origin on the floor (y = 0).

**Add furniture:** add an entry to `FURNITURE` in `src/config/assets.js`:

```js
{ id: 'set04_lamp', name: 'Moon Lamp', set: 'set04', file: F('set04/set04_moon_lamp_1x1.glb'),
  kind: 'floor',            // floor | rug | decor | wall
  footprint: [1, 1],        // rough size in metres (the real shape is measured, see below)
  surface: { height: 0.5, z: 0 },   // optional: decor can sit on top
  light: { y: 1.2, color: '#ffe2b8' } } // optional glow
```

then run `node tools/measure-bounds.mjs` (measures every model’s real footprint into
`src/config/itemBounds.js`, which collisions use) and list its id in a level’s `unlocks` in `src/config/progression.js`.
Add `seat: true` to chairs and `tuck: true` to tables and desks a chair can slide under. Catalogue previews render
automatically from the model; to use a designed thumbnail instead add `thumb: 'path.png'`.

**Add clutter:** add to `CLUTTER_ITEMS` (with `size: small | medium | large` for cleaning cost) and to
a pool in `CLUTTER.pools`. **Add clothing:** add to `CLOTHING` with its `slot` (top, bottom, shoes).
It must be modelled in the avatar’s space, like the current pieces.

**Room model:** set `PLACEHOLDERS.roomShell.file`. The floor top should be at y = 0, room centred on
the origin, back wall at z = −3, left wall at x = −3 (6 × 6 m). Change `ROOM` in `src/config/room.js`
if the size differs.

**Brand / UI:** colours, type scale and radii are the Figma variables, in `src/styles/tokens.css`. Fonts are bundled
locally (Fredoka, Figtree). Figma vector assets live in `src/assets/brand/`: re-export from Figma as SVG and overwrite
the file to update one. Figma-based components are in `src/ui/brand/Brand.jsx` and `src/styles/brand.css`.
A few small icons are still Lucide (see the checklist, B2).

## 6. Tuning the rules

Everything is in `src/config/progression.js`. **All values are temporary and await team approval**
(see `docs/DECISIONS.md`): points per intentional item, reflection bonus, level thresholds and unlocks,
clutter per unintentional item, caps, XP for journal pages and goals (`XP_RULES`), starting room and outfit.
There is **one number, XP** (`lifetimePoints` in the save). Cleaning the room sets it back to the start of
your current level (`store.js → cleanRoom`), so you never lose a level.

Rooms and the house: `src/config/rooms.js` (names, unlock level, colours, floor style, `HOUSE.plan` = where each
room sits, `HOUSE.doors` = which rooms connect and where the door is on the shared wall, door sizes).
The floor cell in front of each door is kept clear: furniture and floor decor can’t go there (rugs can).
`npm test` checks the plan: rooms that share a door must touch, and every room is reachable in unlock order.

## 7. Hosting

**Live site: https://playmimo.vercel.app** (Vercel + Supabase). Step-by-step in **[docs/DEPLOY.md](docs/DEPLOY.md)**: Vercel serves the game and
runs the AI as server functions (`api/ai/*.js`), Supabase keeps each player’s save and counts daily AI use.
Players start as a guest with a cloud save and can add their email (a sign-in link, no password) under
**Settings → Your save** to keep it across devices.


- **Static (demo mode only):** `npm run build` and upload `dist/` anywhere (GitHub Pages, Netlify).
- **With live AI:** any Node host (Render, Railway, Fly.io): set `ANTHROPIC_API_KEY` as an
  environment variable and run `npm start` (one server for game and API). Never put the key in
  frontend env vars (`VITE_*`).
- Camera and microphone need **HTTPS** (or localhost).
- **Claude artifact (shared demo link):** `npm run build:artifact` builds a version that loads models
  through `model-map.json` (the artifact host serves 3D models from its asset store at `/_blob/<id>`).
  Inside that frame the camera and mic are blocked, so players use **Upload photo** and typing.

## 8. Known bugs & limitations

- **Placeholder room shell** and some Lucide icons (no team files yet). Set names are “Set 1–3”.
- Screens without a mockup (HUD layout, inner Journal pages, placement and tidy bars, level-up) are built in the Figma style but need Angel’s review.
- **No audio yet.** The volume slider in Settings saves a value for later.
- **Temporary code rig.** The supplied GLB has no skeleton (the rig is a separate, unrigged FBX), so
  `src/scene/autoRig.js` builds a 12-bone skeleton in code and skins the body and clothes by position.
  Idle, walk and jump are procedural (`src/scene/Character.jsx`). Limits: elbows and knees bend by a
  fixed blend, the sweater’s armpit stretches when the arms lift, and new clothing with a very
  different shape may need its weights checked (`node tools/rigcheck.mjs <glb files>`).
  It is a stand-in until the team supplies a skinned GLB (checklist C1–C3).
- **Rooms, doors and the 26 room basics are code placeholders** (simple rounded shapes in the palette,
  `src/scene/fixtures.js`). To swap in a team model, change the item’s `file` in `assets.js` from `proc:…` to the .glb.
  Old saves become the bedroom; anything standing where a door now is gets put away once (a toast says how many).
- **Room sizes and the house plan are placeholders** (bathroom 3 × 4 m, bedroom 6 × 5, living room 7 × 5,
  kitchen 4 × 4, office 4 × 4). The bathroom still connects to the bedroom only (checklist G13).
- **Open kitchen**: the kitchen and living room share a breakfast bar with a walk-through gap at one end.
  Over the bar you see the other room through a frosted veil (`OPEN_PLAN.veilOpacity` in `rooms.js`); you go in
  through the gap, like a door. From the kitchen’s room view the bar is on the cut-away side, so there’s no veil there.
- **Eyes view** draws placeholder front and right walls and a ceiling (the diorama has only two walls), in the
  same colours. Mouse look is click-and-drag, not pointer lock. Browser fullscreen is skipped where the page
  is embedded and fullscreen isn’t allowed (as in the Claude demo): the view still fills the page.
  The camera sits at 1.25 m (above the 0.9 m avatar’s real eyes, which felt too short): `EYES.height` in `src/config/room.js`.
- Walking uses the furniture’s real shapes and a 25 cm route grid; the body needs about 45 cm to pass.
  Jumping is visual only (you can’t jump onto furniture).
- **Voice input** uses the browser’s Web Speech API: Chrome, Edge and Safari only (Firefox falls back to typing).
  Chrome sends the audio to its speech service.
- **Demo mode can’t read photos.** It cycles through 4 sample receipts. Logging the same unchanged sample
  twice on the same day is (correctly) blocked as a duplicate.
- **Save is per browser** (localStorage). No accounts or sync. Clearing site data resets progress.
- Collisions are boxes: a round table’s corners count, and an L-shaped couch blocks its whole square.
- Seat spots ignore walls when offered (a spot against a wall is skipped because it doesn’t fit).
- First load is about 18 MB of models (capybara 5 MB). See the performance notes in the checklist.
- Very small screens: toolbars wrap onto two lines. Tested at 390 px and 1400 px wide only.
- Tested in headless Chrome. Not yet tested on real iOS or Android, or in Safari or Firefox.
- In the hosted Claude-artifact demo, camera and microphone are blocked by the frame (upload and typing still work), and the AI is always demo mode.

## 9. Recommended next steps

1. **Team approval** of the numbers in `progression.js` and the clutter-to-category mapping.
2. **Room shell model** from Ava/Yoon. Then replace the placeholder logo and icons with Angel’s files.
3. **Skinned character GLB** with idle/walk/jump/happy/sad clips; clothes weighted to the same skeleton.
   Swapping it in replaces `autoRig.js` and the procedural poses; movement and controls stay the same.
4. Real-device testing of camera, mic and touch placement. Then a short playtest with 3–5 people.
5. **Optimise assets** (KTX2/WebP textures, Draco/Meshopt geometry) to cut load time.
6. Optional: named furniture sets with lore, a pet interaction, accessibility pass (screen-reader labels for 3D objects).

See `docs/PRODUCTION_CHECKLIST.md` for the full list of what’s still needed, by owner.
