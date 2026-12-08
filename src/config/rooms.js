/**
 * ROOMS CONFIG — the house. One room unlocks per level (see LEVELS[].room in
 * progression.js). Every room is the same 6 × 6 m grid, so furniture rules,
 * clutter and movement work the same everywhere.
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
    // plus the team's bed, desk and plant (STARTING_ROOM in progression.js)
    basics: [B('nightstand', [1.4, 0.45]), B('wardrobe', [5.5, 0.5])],
    // the original room colours (Honey Butter planks, Oat Milk walls, Rose Milk trim)
    theme: { floor: 'planks', wall: 'dots', floorColor: '#E4D3A5', floorLine: '#d8c493', backWall: '#F7F2EB', leftWall: '#efe6da', trim: '#D6B4B0', accent: '#D6B4B0' },
  },
  {
    id: 'bathroom', name: 'Bathroom', level: 2,
    size: [3, 4],
    basics: [
      B('shower', [0.5, 0.5]), B('sink', [1.5, 0.5]), W('mirror', 'back', 1.5), B('toilet', [2.4, 0.45]),
      B('bathtub', [0.5, 3.0], 90), B('bathmat', [1.3, 3.0], 90),
    ],
    theme: { floor: 'tiles', wall: 'subway', floorColor: '#F4F4F0', floorLine: '#CFD8DC', backWall: '#E3EAEE', leftWall: '#D7E0E5', trim: '#9AABB5', accent: '#B4C2CB' },
  },
  {
    id: 'living_room', name: 'Living Room', level: 3,
    size: [7, 5],
    basics: [
      B('living_rug', [5.0, 2.6]), B('tv_stand', [5.0, 0.45]), B('sofa', [5.0, 3.65], 180), B('low_table', [5.0, 2.35]),
      B('armchair', [3.3, 2.5], 75), B('floor_lamp', [6.55, 0.5]),
    ],
    theme: { floor: 'parquet', wall: 'panels', floorColor: '#D9BC8C', floorLine: '#C7A673', backWall: '#F4EBD3', leftWall: '#EBDFC1', trim: '#C9B27A', accent: '#E4D3A5' },
  },
  {
    id: 'kitchen', name: 'Kitchen', level: 4,
    size: [4, 4],
    basics: [
      B('fridge', [0.5, 0.49]), B('kitchen_sink', [1.55, 0.51]), B('stove', [2.55, 0.48]),
      B('counter', [0.5, 2.0], 90), W('kitchen_shelf', 'left', 2.0),
      B('dining_table', [2.1, 2.35]), B('dining_chair', [1.4, 2.35], 90), B('dining_chair', [2.8, 2.35], 270), B('dining_chair', [2.1, 3.05], 180),
    ],
    theme: { floor: 'checker', wall: 'beadboard', floorColor: '#F6F1E7', floorLine: '#C9D1BC', backWall: '#E8ECE0', leftWall: '#DDE3D3', trim: '#96A385', accent: '#B6C1A8' },
  },
  {
    id: 'office', name: 'Office', level: 5,
    size: [4, 4],
    basics: [
      B('bookshelf', [0.5, 0.5]), B('office_desk', [1.95, 0.4]), B('office_chair', [1.95, 0.98], 180), B('bookshelf', [3.5, 0.5]),
      W('corkboard', 'left', 1.0), B('drawers', [3.55, 2.0], 270),
    ],
    theme: { floor: 'planks', plank: 0.14, wall: 'stripes', floorColor: '#BFA287', floorLine: '#A88A70', backWall: '#EEE9F0', leftWall: '#E3DCE6', trim: '#9F92A8', accent: '#C6BCCB' },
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
  plan: {
    bathroom: [1, 0],
    bedroom: [4, 0],
    kitchen: [0, 4],
    living_room: [4, 5],
    office: [11, 5],
  },
  doors: [
    { rooms: ['bedroom', 'bathroom'], at: 2.5 },
    { rooms: ['bedroom', 'living_room'], at: 6.5 },
    { rooms: ['living_room', 'office'], at: 7.5 },
    { rooms: ['living_room', 'kitchen'], at: 7.5, open: { from: 5, to: 7 } },
  ],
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
