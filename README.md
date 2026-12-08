# Mimo · Mindful Moments — playable prototype

A cozy, browser-based 3D room that grows with your real-life purchasing habits.
Log a purchase in the **Journal**, explain why you bought it, get gentle AI
feedback, earn points (or some clutter), level up, and decorate your room from
the **Catalogue**.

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

1. The room loads behind Angel’s receipt-style start menu. **START GAME** drops you into it (bed, desk, plant, character and capybara).
2. **journal** (bottom, or **J**) opens the Journal notebook on its **Contents** page. The coloured tabs are its
   sections: Contents · **Log a receipt** · **Write a page** (free writing with a mood and optional prompts, typed
   or spoken) · **My pages** (read, edit, delete) · **Past receipts**. Pages are saved with your game (and in your
   cloud save) and are never sent to the AI. In **Log a receipt**, Use **Upload photo** (any image), the round **scan** button, or **Enter manually**. The coloured tabs on the notebook’s edge are the steps.
   In demo mode the photo isn’t read: you get sample receipt data, clearly marked.
3. **Check the details**: edit names, prices or categories, delete items, add items. Then **Looks right**.
4. **Why did you buy it?** Type a reason, or tap the mic and speak (Chrome, Edge or Safari).
   Try the brief’s examples: *“I needed to replace my old shoes because they were broken.”* or
   *“I bought this because I was stressed.”*
5. **Mimo’s thoughts**: each item is *Intentional*, *Excess spending* or *Needs a bit more context*
   (answer the follow-up question). Use **Not quite right? Explain more** to correct it before anything happens.
6. **Apply to my room**: points go up; excess items drop matching clutter (clothes piles for clothing,
   takeaway for food, boxes for electronics…).
7. Reach 40 points → **Level 2** celebration → **Catalogue** → place the Bean Couch. Placing snaps to a
   **25 cm grid** and pulls things **flush against a wall** when they’re close. Turn with the rotate button or
   **R** (45°), and **Q / E** (15°): any angle works. The tile under the ghost is the item’s real footprint
   (red = can’t go there, with the reason in the toolbar).
8. **Furniture, Sims-style**: **drag** a piece to move it (let go to put it down; a spot that doesn't work sends it
   back). **Click** to select, **click again** (or **R**, or right-click) to turn it 45°. Selected: **M** picks it up,
   **Delete** puts it away, **Enter / Esc** done. On touch screens, tap to select first, then drag.
   The bar still has **Move / Rotate 45° / Put away**.
   **You own one of each piece** (a room's basics can come in sets: three dining chairs, two bookshelves).
   In the catalogue, a piece that's already out says **In this room** (tap to find it) or **In the Kitchen**
   (tap to bring it over: it leaves that room). Put a piece away to get it back in the catalogue. **Chairs tuck into tables and desks**: bring one close and
   it snaps into a seat spot facing the table. Small decor sits anywhere on a table, shelf or desk top
   and rides along when you move the table. The Wavy Frame hangs on either wall.
9. **Tidy up**: tap clutter to select it or tidy the whole room; confirm the point cost.
10. **Catalogue → Clothing** to dress the character. Reload the page: everything is saved.
11. **Walk and jump.** Tap or click the floor to walk there (the character paths around furniture).
    On a keyboard: **WASD** or the **arrow keys** walk relative to the camera, and **Space** jumps.
    The round **jump** button (bottom right) works on touch screens. The capybara follows you.
    Movement pauses while a panel, menu or placement is open.
12. **Eyes view.** Press **V** (or the round **eyes** button) to see the room through your character’s eyes,
    full screen. Drag to look around; **WASD** walks where you’re looking, **← →** turn, **Space** jumps,
    and tapping the floor still walks there. On phones a joystick appears bottom left.
    **V**, **Esc** or the ✕ button takes you back to the room view.
13. **Rooms.** Every level opens a room: bedroom (1), bathroom (2), living room (3), kitchen (4), office (5).
    The rooms form a house (like *Unpacking*): bathroom | bedroom on top, kitchen | living room | office below.
    Only neighbours connect, one door each: bedroom ↔ bathroom, bedroom ↔ living room, living room ↔ kitchen,
    living room ↔ office. Doors on the back and left walls are full doors; the front and right walls are cut
    away (low walls) and their doors show as gaps with a sign. Tap a door (or walk into it) to go through.
    Locked doors are greyed and say which level opens them. The **house map** (top left) shows the plan and
    where you are; click a room to walk there (through other rooms if needed).
    Each room opens **furnished with its basics** (bathroom: shower, sink + mirror, toilet, bathtub, bath mat;
    kitchen: fridge, counters, sink, stove, jar shelf, table + chairs; living room: TV, sofa, armchair, rug,
    low table, lamp; office: desk, chair, bookshelves, drawers, corkboard; bedroom: + nightstand, wardrobe).
    Then each level adds a furniture set to decorate any room with, so by the last level the whole house is
    yours. Furniture and clutter belong to the room they’re in. The level-up receipt has a **Walk to the …**
    button for the new room. Clutter from a receipt lands in the room you’re in.

14. **Use things.** Walk up to furniture and press **E** (a little “E · …” bubble shows what's in reach), tap it and
    pick the action in its bar, or click it in the eyes view. The character walks over first.
    **Jump on the bed**, **sit** on sofas, armchairs and chairs (move, Space or E to get up), switch **lamps** and the
    **candle** on and off, **watch TV** (three little looping shows, *Next channel* in the bar), **play a record**,
    turn on the **shower** or the **stove**, **run the taps**, **flush**, **splash about** in the bath, hug the bear,
    pat the cat, water the plant. Bath bubbles, swaying plants and dust in the air move on their own.
    On/off states are remembered on this device. What each item does: `src/config/interactions.js`.

**Catalogue** (**C**): tabs for Furniture, Plants, Decor, Walls & rugs, Clothing and Collections. Search, filter by
room, browse by collection (with how much of it is in your home), or press **Surprise me**. A ✨ on a card means you
can use it (sit, switch on, water…). **New** marks pieces from your latest level.
**The Mimo collection**: 40 extra pieces built in code (`src/scene/collection.js`) in six themed collections:
Plant Corner (monstera, fiddle-leaf fig, snake plant, cactus, orchid, tulips, succulents, hanging pothos, herbs,
eucalyptus), Cozy Bedroom, Spa Day, Lounge, Kitchen Corner and Study Nook. They unlock across levels 1–5
(`progression.js`); names, rooms and one-liners are in `src/config/catalogue.js`. Placeholders until the team models them.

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

## 3a. The everyday game (move-in day & temptations)

- **Onboarding**: a new game opens with four quick slides (what Mimo is, how to move, your room shows your habits, log real receipts), then goes straight into move-in day. Replay it from Help (“Replay the intro”).
- **Move-in day**: a new game starts with 9 things you own but never use on the bedroom floor (shoes still in the box, the hoodie bought twice…). Each has a **?** above it. Click one to **keep, donate, sell, fix or recycle** it. Finishing gives a bonus and a summary. Saves from before this update skip it.
- **Temptations**: every minute or two of play your in-game phone buzzes with a pretend offer that uses a real sales trick (fake countdown, “only 2 left”, buy now pay later, free-shipping threshold, influencer haul…). **Buy** it (a parcel lands on your floor to sort), **wishlist** it (Mimo asks “still want it?” after a 2-minute cooling-off) or **skip** it. Then Mimo names the trick.
- **Savings jar** (top left): pretend money you didn’t spend (skipped, let go, sold, returned) and what you spent. It also holds your wishlist and the setting for how often temptations come (often / sometimes / off).
- **To-do list** (left, under the house map): three little chores at a time, done with things you already own: feed or cuddle the capybara, make the bed, water the plant, put on a record, fold clothes, brush your teeth, shower, wash the dishes, cook, fluff the cushions… Click one and the character walks over and does it (or do it yourself in the room). Only chores for rooms you've unlocked and things you have are picked. All three done on time: a bonus, then a new list after a 45-second break. Tuned in `src/config/chores.js`.
- **Forgetting chores** (each list has 2½ minutes of *play* time; the clock stops when paused or away): you lose 3 spendable points (never levels), plus a consequence that fits the chore. Undone dishes or cooking means takeout (pretend money spent and a pizza box or burger box on the floor), a hungry capybara raids your snacks and cries until fed, plants wilt, beds and desks pile up with clothes and paper, and a silent record player sends you scrolling shopping apps (a temptation buzzes). Doing it late still gives +1 and undoes the sad capybara or wilting plant; the mess stays until you tidy it.
- **You can see what needs doing**: each chore puts an over-the-top mess on its furniture (clothes heaped on the bed, a desk buried in paper, towers of dirty plates, a dusty TV…). Forget it and the mess grows, flies appear, and extra rubbish lands around the house (`src/scene/ChoreMess.jsx`).
- **NEW GAME** on the start menu restarts from move-in day: handy between people at a demo.
- Everything is tuned in `src/config/loop.js`; the rules are in `src/game/logic/loop.js` (tested in `tests/loop.test.mjs`).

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
clutter per excess item, caps, cleaning costs and the whole-room discount, starting room and outfit.
`lifetimePoints` drives level and never decreases; `availablePoints` is spent on tidying.
They are two numbers in one progression system, not two currencies.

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
