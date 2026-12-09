/**
 * PROGRESSION CONFIG — the one place to tune Mimo's rules.
 *
 * ⚠️  Every number in this file is a TEMPORARY prototype value.
 *     None of them has been approved by the team. Change freely;
 *     no other file needs editing. See docs/DECISIONS.md.
 *
 * One number: XP (stored as lifetimePoints). It drives your level. Cleaning a
 * messy room costs the XP you've made in your current level (you start the
 * level over, but never drop a level): the design's "Your Room is Dirty!" card.
 */

/** Other ways to earn XP (besides receipts). */
export const XP_RULES = {
  /** writing a journal page: the first page each day */
  journalPage: 10,
  /** setting a goal: up to goalsPerDay goals a day */
  goal: 10,
  goalsPerDay: 3,
};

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
 * Levels. `threshold` = XP needed to reach the level.
 * `unlocks` = furniture, `accessories` = small decor (both catalogue ids, src/config/assets.js).
 * `clothing` = clothing item ids unlocked at that level.
 * `label` = the set's name in the catalogue and on the level-up card.
 */
export const LEVELS = [
  // One room (the bedroom) and five levels. Each level is a look:
  // 1 plain, 2 soft and cute, 3 textured, 4 lounge and music, 5 dream bedroom.
  // `unlocks` = furniture, `accessories` = small things to style it with (more every level).
  {
    level: 1,
    threshold: 0,
    label: 'Bare Basics',
    blurb: 'Plain, grey, and it all works. Make it yours as you grow.',
    room: 'bedroom',
    unlocks: ['basic_bed', 'basic_desk', 'basic_chair', 'basic_nightstand', 'basic_wardrobe'],
    accessories: ['basic_lamp', 'basic_mug', 'mimo_alarm_clock'],
    clothing: ['cloth_knit_sweater', 'cloth_wide_pants', 'cloth_round_shoes'],
  },
  {
    level: 2,
    threshold: 40,
    label: 'Soft & Cute',
    blurb: 'Round edges, pastel colours and a bear to hug.',
    unlocks: ['set02_fluffy_bed', 'set02_desk', 'set02_rabbit_chair', 'set02_cube_shelf', 'set02_round_rug', 'set01_paper_ball_light'],
    accessories: ['set02_bear_plushie', 'set02_cat_figurine', 'set02_candle', 'set02_potted_plant', 'mimo_succulents', 'set01_wavy_frame'],
    clothing: ['cloth_tshirt', 'cloth_shorts'],
  },
  {
    level: 3,
    threshold: 100,
    label: 'Cozy Textures',
    blurb: 'Wood grain, chunky knit, wicker and bouclé.',
    unlocks: ['mimo_dresser', 'mimo_bed_bench', 'mimo_pouf', 'mimo_bean_bag', 'set01_checkered_rug', 'mimo_hamper', 'mimo_floor_mirror'],
    accessories: ['set02_book_stack', 'set02_headphones', 'mimo_tulips', 'mimo_art_arches', 'mimo_wall_shelf', 'mimo_snake_plant', 'mimo_table_lamp'],
    clothing: ['cloth_pajama_top', 'cloth_pajama_pants', 'cloth_slippers'],
  },
  {
    level: 4,
    threshold: 180,
    label: 'Lounge & Music',
    blurb: 'Velvet, oak and a record player for slow evenings.',
    unlocks: ['set01_bean_couch', 'set03_console_table', 'set03_tripod_side_table', 'set03_glass_bulb_lamp', 'mimo_low_bookcase', 'basic_bookshelf', 'mimo_arc_lamp'],
    accessories: ['set03_record_player', 'set03_tv', 'set03_book_stack', 'mimo_wall_clock', 'mimo_hanging_pothos', 'mimo_art_waves', 'mimo_orchid', 'mimo_round_mirror'],
    clothing: [],
  },
  {
    level: 5,
    threshold: 280,
    label: 'Dream Bedroom',
    blurb: 'A canopy bed, a vanity and plants everywhere.',
    unlocks: ['mimo_canopy_bed', 'mimo_vanity', 'mimo_clothes_rack', 'mimo_side_table', 'mimo_monstera', 'mimo_fiddle_leaf'],
    accessories: ['mimo_string_lights', 'mimo_photo_frames', 'mimo_jewelry_box', 'mimo_perfume_set', 'mimo_diffuser', 'mimo_globe', 'mimo_desk_lamp', 'mimo_eucalyptus', 'mimo_cactus'],
    clothing: [],
  },
];

/** Furniture in a brand-new room: none. You start in an empty room and decorate it as you level up. */
// pos = metres from the bedroom's back-left corner (the model's footprint centre);
// `on` + `local` = sits on that item, offset from its centre.
export const STARTING_ROOM = [];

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
