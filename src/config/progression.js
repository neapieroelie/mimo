/**
 * PROGRESSION CONFIG — the one place to tune Mimo's rules.
 *
 * ⚠️  Every number in this file is a TEMPORARY prototype value.
 *     None of them has been approved by the team. Change freely;
 *     no other file needs editing. See docs/DECISIONS.md.
 *
 * Two values, one system (not two currencies):
 *   lifetimePoints  – everything ever earned. Drives level. Never goes down.
 *   availablePoints – what's left to spend on tidying. Goes down when cleaning.
 */

export const POINTS = {
  /** Points for each item the AI judges an intentional purchase. */
  perIntentionalItem: 15,
  /** Extra one-off points for finishing a reflection for a whole receipt. */
  reflectionBonus: 5,
  /**
   * "You noticed" points for an excess item. The brief said none, but then an
   * honest "I didn't need it, I wanted it" earns less than fudging the reason.
   * Honesty should always pay; the clutter is the consequence. 0 = the brief.
   */
  perExcessItem: 5,
};

/**
 * Levels. `threshold` = lifetime points needed to reach the level.
 * `unlocks` = catalogue item ids (see src/config/assets.js).
 * `clothing` = clothing item ids unlocked at that level.
 * `label` = what the level-up card calls the new set.
 * `room` = the room that opens at that level (see src/config/rooms.js).
 */
export const LEVELS = [
  {
    level: 1,
    threshold: 0,
    label: 'Starter essentials & Cozy Bedroom',
    room: 'bedroom',
    unlocks: [
      'set02_fluffy_bed', 'set02_desk', 'set02_potted_plant', 'set03_record_player',
      'mimo_dresser', 'mimo_bed_bench', 'mimo_table_lamp', 'mimo_alarm_clock', 'mimo_snake_plant', 'mimo_succulents',
    ],
    clothing: ['cloth_knit_sweater', 'cloth_wide_pants', 'cloth_round_shoes'],
  },
  {
    level: 2,
    threshold: 40,
    label: 'Set 1 & Spa Day',
    room: 'bathroom',
    unlocks: [
      'set01_bean_couch', 'set01_checkered_rug', 'set01_flower_table',
      'set01_paper_ball_light', 'set01_wavy_frame',
      'mimo_towel_ladder', 'mimo_wall_cabinet', 'mimo_hamper', 'mimo_bath_stool', 'mimo_round_mirror',
      'mimo_orchid', 'mimo_eucalyptus', 'mimo_laundry_basket',
    ],
    clothing: ['cloth_tshirt', 'cloth_shorts'],
  },
  {
    level: 3,
    threshold: 100,
    label: 'Set 2 & the Lounge',
    room: 'living_room',
    unlocks: [
      'set02_bear_plushie', 'set02_book_stack', 'set02_candle', 'set02_cat_figurine',
      'set02_cube_shelf', 'set02_headphones', 'set02_rabbit_chair', 'set02_round_rug',
      'mimo_bean_bag', 'mimo_pouf', 'mimo_arc_lamp', 'mimo_low_bookcase', 'mimo_wall_shelf', 'mimo_art_arches',
      'mimo_art_waves', 'mimo_side_table', 'mimo_monstera', 'mimo_tulips', 'mimo_floor_mirror',
    ],
    clothing: ['cloth_pajama_top', 'cloth_pajama_pants', 'cloth_slippers'],
  },
  {
    level: 4,
    threshold: 180,
    label: 'Set 3 & Kitchen Corner',
    room: 'kitchen',
    unlocks: [
      'set03_book_stack', 'set03_coffee_table', 'set03_console_table', 'set03_glass_bulb_lamp',
      'set03_l_couch', 'set03_tripod_side_table', 'set03_tv',
      'mimo_bar_stool', 'mimo_fruit_bowl', 'mimo_kettle', 'mimo_coffee_machine', 'mimo_wall_clock',
      'mimo_herbs', 'mimo_hanging_pothos', 'mimo_vanity',
    ],
    clothing: [],
  },
  {
    level: 5,
    threshold: 280,
    label: 'The Study Nook',
    room: 'office',
    // no team Set 4 yet (checklist E5): the Study Nook and the last plants
    unlocks: ['mimo_globe', 'mimo_desk_lamp', 'mimo_string_lights', 'mimo_photo_frames', 'mimo_fiddle_leaf', 'mimo_cactus', 'mimo_clothes_rack'],
    clothing: [],
  },
  // Add more levels here as new sets arrive. After the last level the bar shows "Max level".
];

/** Furniture placed in a brand-new room. Must be unlocked at level 1. */
// pos = metres from the bedroom's back-left corner (the model's footprint centre);
// `on` + `local` = sits on that item, offset from its centre.
export const STARTING_ROOM = [
  { itemId: 'set02_fluffy_bed', pos: [0.5, 1.0], deg: 0 },
  { itemId: 'set02_desk', pos: [4.0, 0.5], deg: 0 },
  { itemId: 'set02_potted_plant', on: 'set02_desk', local: [-0.45, -0.2], deg: 0 },
  { itemId: 'set03_record_player', on: 'set02_desk', local: [0.4, -0.18], deg: 0 },
];

export const STARTING_OUTFIT = {
  top: 'cloth_knit_sweater',
  bottom: 'cloth_wide_pants',
  shoes: 'cloth_round_shoes',
};

/**
 * CLUTTER RULES
 * Each excess-spending item adds clutter, chosen from the pool that matches
 * the item's purchase category. Pools reference clutter ids in assets.js.
 */
export const CLUTTER = {
  piecesPerExcessItem: 1,
  /** Never add more than this from one receipt, however many items. */
  maxPiecesPerReceipt: 4,
  /** Hard cap so the room never becomes unusable. Extra clutter is not added. */
  maxPiecesInRoom: 18,
  /** Room-condition tiers by clutter count (inclusive lower bounds). */
  tiers: [
    { min: 0, id: 'tidy', label: 'Tidy' },
    { min: 1, id: 'lived_in', label: 'A little lived-in' },
    { min: 4, id: 'messy', label: 'Getting messy' },
    { min: 8, id: 'very_messy', label: 'Very cluttered' },
  ],
  /** purchase category → clutter pool */
  pools: {
    clothing: ['clothes_pile', 'clothes_pile_tees', 'clothes_pile_hoodie', 'clothes_pile_summer', 'clothes_pile_dress', 'clothes_pile_tall', 'clothes_pile_mountain', 'shopping_bag'],
    food: ['ff_fries', 'ff_burger_box', 'ff_soda_cup', 'ff_paper_bag', 'ff_sauce_napkins', 'fast_food_pile', 'pizza_box', 'takeout_cup', 'soda_can', 'chip_bag', 'candy_wrappers'],
    groceries: ['chip_bag', 'candy_wrappers', 'soda_can', 'plastic_bag', 'shopping_bag'],
    electronics: ['box_open', 'box_sealed', 'bubble_wrap', 'plastic_film'],
    household: ['box_open', 'box_sealed', 'plastic_bag', 'bubble_wrap'],
    beauty: ['shopping_bag', 'plastic_film', 'box_sealed'],
    hobbies: ['box_open', 'box_sealed', 'shopping_bag', 'bubble_wrap'],
    books: ['box_sealed', 'paper_balls', 'shopping_bag'],
    gifts: ['shopping_bag', 'box_sealed', 'plastic_film'],
    health: ['plastic_bag', 'receipt', 'box_sealed'],
    other: ['shopping_bag', 'receipt_pile', 'paper_balls', 'plastic_bag'],
  },
};

/**
 * CLEANING COSTS (spent from availablePoints).
 * Cost is per clutter piece, by size class from assets.js.
 */
export const CLEANING = {
  costBySize: { small: 4, medium: 6, large: 10 },
  /** Discount when tidying everything at once (0.2 = 20% off). */
  cleanAllDiscount: 0.2,
};

/** Purchase categories offered in review + used by the AI. */
export const PURCHASE_CATEGORIES = [
  { id: 'clothing', label: 'Clothing & accessories' },
  { id: 'food', label: 'Eating out & takeaway' },
  { id: 'groceries', label: 'Groceries' },
  { id: 'household', label: 'Home & household' },
  { id: 'electronics', label: 'Electronics' },
  { id: 'beauty', label: 'Beauty & personal care' },
  { id: 'hobbies', label: 'Hobbies & entertainment' },
  { id: 'books', label: 'Books & stationery' },
  { id: 'gifts', label: 'Gifts' },
  { id: 'health', label: 'Health' },
  { id: 'other', label: 'Other' },
];
