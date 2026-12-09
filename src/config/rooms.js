/**
 * ROOMS CONFIG — Mimo is ONE room (the bedroom), as in the original concept
 * (professor feedback, Dec 2026: a bathroom or kitchen has little to do with
 * overconsumption). The house code is kept so more rooms could come back later.
 *
 * ⚠️  Placeholder looks: rooms are code-built (no room models yet). Colours come
 *     from the Mimo palette, one pastel per room. See docs/DECISIONS.md.
 *
 * `basics` = what the room comes with when it opens (the starting layout). The
 *     items are "Room basics" in src/config/assets.js and unlock with the room,
 *     so they're in the Catalogue too. Everything else is earned: each level adds
 *     a furniture set to decorate any room with, until the whole house is yours.
 *     Layouts keep doorways clear (npm test checks this).
 */
// Layout entries: { itemId, pos: [x, z] metres from the room's back-left corner, deg }
// or on a wall: { itemId, wall: 'back' | 'left', along: metres from the wall's start }.
// `pos` is the model's origin (its footprint centre); deg turns it (0 = facing the room's front).
const B = (name, pos, deg = 0) => ({ itemId: `basic_${name}`, pos, deg });
const W = (name, wall, along) => ({ itemId: `basic_${name}`, wall, along });
export const ROOMS = [
  {
    id: 'bedroom', name: 'Bedroom', level: 1,
    size: [6, 5],
    // Mimo is one room: you start with it empty and decorate it as you unlock furniture.
    basics: [],
    // a window in the back wall (metres): the sky outside follows the player's clock
    windows: [{ wall: 'back', along: 4.05, width: 1.3, bottom: 1.0, top: 2.15 }],
    // the original room colours (Honey Butter planks, Oat Milk walls, Rose Milk trim)
    theme: { floor: 'planks', wall: 'dots', floorColor: '#E4D3A5', floorLine: '#d8c493', backWall: '#F7F2EB', leftWall: '#efe6da', trim: '#D6B4B0', accent: '#D6B4B0' },
  },
];

export const START_ROOM = 'bedroom';

/**
 * The house plan, Unpacking-style: rooms of different sizes sit side by side like
 * a real floor plan, and only neighbours connect, with ONE door per connection.
 *
 * Top view in metres (x → east, z → south; north = the back wall you see in each room):
 *
 *         1   4           10    (x)
 *     0   ┌───┬───────────┐
 *         │ B ▕  Bedroom  │          B = Bathroom 3 × 4
 *     4 ┌─┴─┬─┘           │
 *     5 │ K ▕───────▁▁────┴─────┬───────┐
 *       │ K ▒   Living room     ▕ Office│   K = Kitchen 4 × 4 (open to the living
 *     8 └───┤                   │       │       room over a breakfast bar ▒)
 *    10     └───────────────────┴───────┘
 *
 * `at` (doors) = the house coordinate, along the shared wall, of the door's centre.
 * `open` = an open-plan connection: a breakfast bar fills the shared wall from
 *   `from` to `to` (house coords) except a 1 m gap at `at`, where you walk through.
 *   Over the bar you can see a blurry glimpse of the other room.
 * Rooms that share a door must touch (npm test checks this).
 */
export const HOUSE = {
  // back-left corner of each room, in metres; sizes come from ROOMS[].size
  plan: { bedroom: [0, 0] },
  doors: [],
};

export const DOOR = {
  width: 0.86,
  height: 1.75,
  /** walk this close to the wall in front of a door to go through it, m */
  triggerDepth: 0.32,
  /** half-width of the trigger zone along the wall, m */
  triggerHalfWidth: 0.4,
  /** where you appear after coming through a door: this far from the wall, m */
  arriveDepth: 0.6,
  /** fade to the next room, ms */
  fadeMs: 320,
  /** height of the cut-away front / right walls in the room view (the eyes view shows them full height), m */
  cutawayHeight: 0.22,
  /** keep this much floor clear in front of a door: width along the wall, depth into the room, m */
  clearWidth: 1.0,
  clearDepth: 0.8,
};

/** Open-plan connections (the kitchen): breakfast bar height and the blurry glimpse over it. */
export const OPEN_PLAN = {
  barHeight: 1.0,
  barDepth: 0.42,
  openingTop: 2.1,
  /** 0 = see everything, 1 = see nothing; the veil over the bar that hides the other room */
  veilOpacity: 0.8,
  veilColor: '#F7F2EB',
};

export const roomById = Object.fromEntries(ROOMS.map((r) => [r.id, r]));
