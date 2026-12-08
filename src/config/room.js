/**
 * ROOM CONFIG — the room you're in, clutter display, the eyes view.
 * Temporary values (no team room model yet). See docs/DECISIONS.md.
 */
export const ROOM = {
  /**
   * The CURRENT room's size in metres: x (left→right), z (back→front).
   * Each room has its own size (src/config/rooms.js → size); the game sets these
   * when you walk into a room (game/logic/rooms.js → activateRoom).
   */
  cols: 6,
  rows: 5,
  wallHeight: 2.6,
  /** Walls exist on the back (z = min) and left (x = min) sides: cut-away diorama. */
  walls: ['back', 'left'],
  /** Placeholder colours from the Mimo palette. */
  colors: {
    floor: '#E4D3A5', // Honey Butter
    floorLine: '#d8c493',
    backWall: '#F7F2EB', // Oat Milk
    leftWall: '#efe6da',
    trim: '#D6B4B0', // Rose Milk
    background: '#DED5C5', // Warm Linen (Figma Primitives)
  },
};

/** Clutter keeps this far from furniture, doors and other clutter, m. */
export const CLUTTER_SPACING = { furniture: 0.15, other: 0.5, wall: 0.35 };

/**
 * Clutter models are real-world size (a soda can is ~10 cm). At this camera
 * distance that reads as specks, so they're shown larger. 1 = true scale.
 */
export const CLUTTER_DISPLAY_SCALE = 1.7;

/** Where the character and pet idle, as a fraction of the room's width and depth. They step aside if furniture is there. */
export const ACTOR_SPOTS = {
  character: [0.42, 0.66],
  pet: [0.56, 0.74],
};

/** First-person "eyes" view (press V). Placeholder values for the team to tune. */
export const EYES = {
  /** camera height above the floor, m. The avatar is ≈0.9 m tall, but its real eye
   *  height (0.7 m) felt too short, so the view sits higher, like an adult's shoulder. */
  height: 1.25,
  /** field of view, degrees */
  fov: 72,
  /** how far you can look up / down, radians */
  maxPitch: 1.1,
  /** look sensitivity, radians per pixel dragged */
  lookSpeed: 0.0045,
  /** arrow-key turning speed, radians per second */
  turnSpeed: 2.4,
  /** seconds to fly the camera into the character's head */
  enterSeconds: 0.6,
  /** the extra walls and ceiling drawn only in this view (the diorama leaves two sides open) */
  ceilingColor: '#FBF7F1',
};
