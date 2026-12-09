/**
 * ASSET REGISTRY — every 3D file the game loads is listed here.
 *
 * To replace an asset: drop the new .glb into public/assets/... and change
 * the `file` path below. Nothing else references file paths.
 *
 * Sizes: placement and collisions use each model's MEASURED footprint
 * (src/config/itemBounds.js, made by `node tools/measure-bounds.mjs`).
 * `footprint` ([x, z] metres, from the "_2x1" file names) is only a fallback.
 *
 * kind:
 *   floor   – stands on the floor and blocks its real footprint
 *   rug     – floor layer under furniture; rugs can't overlap rugs
 *   decor   – small object: on the floor OR anywhere on top of a `surface`
 *   wall    – hangs on the back or left wall
 * seat: true – a chair: may slide under a `tuck: true` table or desk, and
 *              snaps into a spot facing it (round: true = spots all around)
 * surface: height (m) of the top that decor can sit on, + z offset of the
 *          usable top at rotation 0 (some models are back-aligned).
 */

const BASE = import.meta.env?.BASE_URL ?? '/';
const F = (p) => `${BASE}assets/furniture/${p}`;
const C = (p) => `${BASE}assets/clutter/${p}`;
const CH = (p) => `${BASE}assets/characters/${p}`;

export const FURNITURE_SETS = {
  basics: { id: 'basics', name: 'Room basics', placeholder: true },
  plant_corner: { id: 'plant_corner', name: 'Plant Corner', placeholder: true },
  cozy_bedroom: { id: 'cozy_bedroom', name: 'Cozy Bedroom', placeholder: true },
  spa_day: { id: 'spa_day', name: 'Spa Day', placeholder: true },
  lounge: { id: 'lounge', name: 'Lounge', placeholder: true },
  kitchen_corner: { id: 'kitchen_corner', name: 'Kitchen Corner', placeholder: true },
  study_nook: { id: 'study_nook', name: 'Study Nook', placeholder: true },
  set01: { id: 'set01', name: 'Set 1', placeholderName: true },
  set02: { id: 'set02', name: 'Set 2', placeholderName: true },
  set03: { id: 'set03', name: 'Set 3', placeholderName: true },
};

export const FURNITURE = [
  // ── Room basics ────────────────────────────────────────
  // ⚠️ PLACEHOLDERS built in code (src/scene/fixtures.js) until the team models them
  // (checklist E12). Each room comes with its basics when it opens; see
  // src/config/rooms.js → basics. They unlock with their room's level.
  // `room` is just a hint for the catalogue: basics can go in any room.
  ...[
    // bedroom
    ['nightstand', 'Nightstand', 'bedroom', 'floor', [1, 1], { surface: { height: 0.52, z: -0.22 } }],
    ['wardrobe', 'Wardrobe', 'bedroom', 'floor', [1, 1]],
    // bathroom
    ['shower', 'Shower', 'bathroom', 'floor', [1, 1]],
    ['toilet', 'Toilet', 'bathroom', 'floor', [1, 1]],
    ['sink', 'Sink', 'bathroom', 'floor', [1, 1], { surface: { height: 0.76, z: -0.22 } }],
    ['bathtub', 'Bathtub', 'bathroom', 'floor', [2, 1]],
    ['mirror', 'Mirror', 'bathroom', 'wall', [1, 1], { wallHeight: 1.45 }],
    ['bathmat', 'Bath Mat', 'bathroom', 'rug', [1, 1]],
    // living room
    ['sofa', 'Sofa', 'living_room', 'floor', [2, 1]],
    ['armchair', 'Armchair', 'living_room', 'floor', [1, 1]],
    ['tv_stand', 'TV & Stand', 'living_room', 'floor', [2, 1]],
    ['low_table', 'Low Table', 'living_room', 'floor', [1, 1], { surface: { height: 0.42, z: 0 } }],
    ['floor_lamp', 'Floor Lamp', 'living_room', 'floor', [1, 1], { light: { y: 1.3, color: '#ffe2b8' } }],
    ['living_rug', 'Living Room Rug', 'living_room', 'rug', [2, 2]],
    // kitchen
    ['fridge', 'Fridge', 'kitchen', 'floor', [1, 1]],
    ['counter', 'Counter', 'kitchen', 'floor', [2, 1], { surface: { height: 0.85, z: -0.2 } }],
    ['kitchen_sink', 'Kitchen Sink', 'kitchen', 'floor', [1, 1]],
    ['stove', 'Stove', 'kitchen', 'floor', [1, 1]],
    ['dining_table', 'Dining Table', 'kitchen', 'floor', [1, 1], { surface: { height: 0.745, z: 0 }, tuck: true, round: true }],
    ['dining_chair', 'Dining Chair', 'kitchen', 'floor', [1, 1], { seat: true }],
    ['kitchen_shelf', 'Jar Shelf', 'kitchen', 'wall', [1, 1], { wallHeight: 1.5 }],
    // office
    ['office_desk', 'Office Desk', 'office', 'floor', [2, 1], { surface: { height: 0.75, z: 0.12 }, tuck: true }],
    ['office_chair', 'Office Chair', 'office', 'floor', [1, 1], { seat: true }],
    ['bookshelf', 'Bookshelf', 'office', 'floor', [1, 1]],
    ['drawers', 'Drawer Unit', 'office', 'floor', [1, 1], { surface: { height: 0.7, z: -0.2 } }],
    ['corkboard', 'Corkboard', 'office', 'wall', [1, 1], { wallHeight: 1.4 }],
    // bedroom, level 1: plain on purpose
    ['bed', 'Single Bed', 'bedroom', 'floor', [1, 2]],
    ['desk', 'Plain Desk', 'bedroom', 'floor', [2, 1], { surface: { height: 0.74, z: 0 }, tuck: true }],
    ['chair', 'Plain Chair', 'bedroom', 'floor', [1, 1], { seat: true }],
    ['lamp', 'Plain Lamp', 'bedroom', 'decor', [1, 1], { light: { y: 0.36, color: '#fff4e0', intensity: 0.6, distance: 2 } }],
    ['mug', 'Plain Mug', 'bedroom', 'decor', [1, 1]],
  ].map(([name, label, room, kind, footprint, extra]) => ({
    id: `basic_${name}`, name: label, set: 'basics', room, file: `proc:${name}`, kind, footprint, placeholder: true, ...extra,
  })),
  // ── Set 1 ──────────────────────────────────────────────
  { id: 'set01_bean_couch', name: 'Bean Couch', set: 'set01', file: F('set01/set01_bean_couch_2x1.glb'), kind: 'floor', footprint: [2, 1] },
  { id: 'set01_checkered_rug', name: 'Checkered Rug', set: 'set01', file: F('set01/set01_checkered_rug_2x2.glb'), kind: 'rug', footprint: [2, 2] },
  { id: 'set01_flower_table', name: 'Flower Table', set: 'set01', file: F('set01/set01_flower_table_1x1.glb'), kind: 'floor', footprint: [1, 1], surface: { height: 0.5, z: 0 } },
  { id: 'set01_paper_ball_light', name: 'Paper Ball Light', set: 'set01', file: F('set01/set01_paper_ball_light_1x1.glb'), kind: 'floor', footprint: [1, 1], light: { y: 1.1, color: '#ffd9a8' } },
  { id: 'set01_wavy_frame', name: 'Wavy Frame', set: 'set01', file: F('set01/set01_wavy_frame_1x1.glb'), kind: 'wall', footprint: [1, 1], wallHeight: 1.0 },
  // ── Set 2 ──────────────────────────────────────────────
  { id: 'set02_bear_plushie', name: 'Bear Plushie', set: 'set02', file: F('set02/set02_bear_plushie_1x1.glb'), kind: 'decor', footprint: [1, 1] },
  { id: 'set02_book_stack', name: 'Book Stack', set: 'set02', file: F('set02/set02_book_stack_1x1.glb'), kind: 'decor', footprint: [1, 1] },
  { id: 'set02_candle', name: 'Candle', set: 'set02', file: F('set02/set02_candle_1x1.glb'), kind: 'decor', footprint: [1, 1], light: { y: 0.12, color: '#ffc98a', intensity: 0.25, distance: 1.4 } },
  { id: 'set02_cat_figurine', name: 'Cat Figurine', set: 'set02', file: F('set02/set02_cat_figurine_1x1.glb'), kind: 'decor', footprint: [1, 1] },
  { id: 'set02_cube_shelf', name: 'Cube Shelf', set: 'set02', file: F('set02/set02_cube_shelf_1x1.glb'), kind: 'floor', footprint: [1, 1], surface: { height: 0.735, z: -0.3 } },
  { id: 'set02_desk', name: 'Desk', set: 'set02', file: F('set02/set02_desk_2x1.glb'), kind: 'floor', footprint: [2, 1], surface: { height: 0.74, z: -0.2 }, tuck: true },
  { id: 'set02_fluffy_bed', name: 'Fluffy Bed', set: 'set02', file: F('set02/set02_fluffy_bed_1x2.glb'), kind: 'floor', footprint: [1, 2] },
  { id: 'set02_headphones', name: 'Headphones', set: 'set02', file: F('set02/set02_headphones_1x1.glb'), kind: 'decor', footprint: [1, 1] },
  {
    id: 'set02_potted_plant', name: 'Potted Plant', set: 'set02', kind: 'decor', footprint: [1, 1],
    file: F('set02/set02_potted_plant_1x1_healthy.glb'),
    // The team supplied a wilting variant: shown when the room gets messy.
    variants: { wilting: F('set02/set02_potted_plant_1x1_wilting.glb') },
  },
  { id: 'set02_rabbit_chair', name: 'Rabbit Chair', set: 'set02', file: F('set02/set02_rabbit_chair_1x1.glb'), kind: 'floor', footprint: [1, 1], seat: true },
  { id: 'set02_round_rug', name: 'Round Rug', set: 'set02', file: F('set02/set02_round_rug_2x2.glb'), kind: 'rug', footprint: [2, 2] },
  // ── Set 3 ──────────────────────────────────────────────
  { id: 'set03_book_stack', name: 'Book Stack', set: 'set03', file: F('set03/set03_book_stack_1x1.glb'), kind: 'decor', footprint: [1, 1] },
  { id: 'set03_coffee_table', name: 'Coffee Table', set: 'set03', file: F('set03/set03_coffee_table_1x1.glb'), kind: 'floor', footprint: [1, 1], surface: { height: 0.424, z: 0 } },
  { id: 'set03_console_table', name: 'Console Table', set: 'set03', file: F('set03/set03_console_table_2x1.glb'), kind: 'floor', footprint: [2, 1], surface: { height: 0.52, z: -0.25 } },
  { id: 'set03_glass_bulb_lamp', name: 'Glass Bulb Lamp', set: 'set03', file: F('set03/set03_glass_bulb_lamp_1x1.glb'), kind: 'floor', footprint: [1, 1], light: { y: 1.5, color: '#ffe2b8' } },
  { id: 'set03_l_couch', name: 'L Couch', set: 'set03', file: F('set03/set03_l_couch_2x2.glb'), kind: 'floor', footprint: [2, 2] },
  { id: 'set03_record_player', name: 'Record Player', set: 'set03', file: F('set03/set03_record_player_1x1.glb'), kind: 'decor', footprint: [1, 1] },
  { id: 'set03_tripod_side_table', name: 'Tripod Side Table', set: 'set03', file: F('set03/set03_tripod_side_table_1x1.glb'), kind: 'floor', footprint: [1, 1], surface: { height: 0.5, z: 0 } },
  { id: 'set03_tv', name: 'TV', set: 'set03', file: F('set03/set03_tv_1x1.glb'), kind: 'decor', footprint: [1, 1] },
  // ── The Mimo collection ────────────────────────────────
  // ⚠️ PLACEHOLDERS built in code (src/scene/collection.js) so there's more to
  // discover while the team models the real pieces. Collections, rooms and the
  // one-liners: src/config/catalogue.js. Which level unlocks each: progression.js.
  ...[
    // plant corner
    ['monstera', 'Monstera', 'plant_corner', 'living_room', 'floor', { plant: true }],
    ['fiddle_leaf', 'Fiddle-leaf Fig', 'plant_corner', 'office', 'floor', { plant: true }],
    ['snake_plant', 'Snake Plant', 'plant_corner', 'bedroom', 'floor', { plant: true }],
    ['cactus', 'Tall Cactus', 'plant_corner', 'office', 'floor', { plant: true }],
    ['orchid', 'Orchid', 'plant_corner', 'bathroom', 'decor', { plant: true }],
    ['tulips', 'Tulip Vase', 'plant_corner', 'living_room', 'decor', { plant: true }],
    ['succulents', 'Succulent Trio', 'plant_corner', 'bedroom', 'decor', { plant: true }],
    ['hanging_pothos', 'Hanging Pothos', 'plant_corner', 'kitchen', 'wall', { plant: true, wallHeight: 2.1 }],
    ['herbs', 'Herb Pots', 'plant_corner', 'kitchen', 'decor', { plant: true }],
    ['eucalyptus', 'Eucalyptus Vase', 'plant_corner', 'bathroom', 'decor', { plant: true }],
    // cozy bedroom
    ['dresser', 'Dresser', 'cozy_bedroom', 'bedroom', 'floor', { surface: { height: 0.83, z: 0 } }],
    ['bed_bench', 'Bed Bench', 'cozy_bedroom', 'bedroom', 'floor', { seat: true }],
    ['floor_mirror', 'Floor Mirror', 'cozy_bedroom', 'bedroom', 'floor'],
    ['laundry_basket', 'Laundry Basket', 'cozy_bedroom', 'bedroom', 'floor'],
    ['vanity', 'Vanity', 'cozy_bedroom', 'bedroom', 'floor', { surface: { height: 0.75, z: 0.08 } }],
    ['clothes_rack', 'Clothes Rack', 'cozy_bedroom', 'bedroom', 'floor'],
    ['table_lamp', 'Table Lamp', 'cozy_bedroom', 'bedroom', 'decor', { light: { y: 0.33, color: '#ffe2b8', intensity: 0.8, distance: 2.2 } }],
    ['alarm_clock', 'Alarm Clock', 'cozy_bedroom', 'bedroom', 'decor'],
    ['canopy_bed', 'Canopy Bed', 'cozy_bedroom', 'bedroom', 'floor', { footprint: [2, 2] }],
    ['jewelry_box', 'Jewellery Box', 'cozy_bedroom', 'bedroom', 'decor'],
    ['perfume_set', 'Perfume Tray', 'cozy_bedroom', 'bedroom', 'decor'],
    ['diffuser', 'Reed Diffuser', 'cozy_bedroom', 'bedroom', 'decor'],
    // spa day
    ['towel_ladder', 'Towel Ladder', 'spa_day', 'bathroom', 'floor'],
    ['wall_cabinet', 'Mirror Cabinet', 'spa_day', 'bathroom', 'wall', { wallHeight: 1.85 }],
    ['hamper', 'Wicker Hamper', 'spa_day', 'bathroom', 'floor'],
    ['bath_stool', 'Towel Stool', 'spa_day', 'bathroom', 'floor'],
    ['round_mirror', 'Round Mirror', 'spa_day', 'bathroom', 'wall', { wallHeight: 1.75 }],
    // lounge
    ['bean_bag', 'Bean Bag', 'lounge', 'living_room', 'floor', { seat: true }],
    ['pouf', 'Knit Pouf', 'lounge', 'living_room', 'floor'],
    ['arc_lamp', 'Arc Lamp', 'lounge', 'living_room', 'floor', { light: { y: 1.5, color: '#ffe2b8' } }],
    ['low_bookcase', 'Low Bookcase', 'lounge', 'living_room', 'floor', { surface: { height: 0.62, z: 0 } }],
    ['wall_shelf', 'Floating Shelf', 'lounge', 'living_room', 'wall', { wallHeight: 1.7 }],
    ['art_arches', 'Arches Print', 'lounge', 'living_room', 'wall', { wallHeight: 1.95 }],
    ['art_waves', 'Waves Print', 'lounge', 'living_room', 'wall', { wallHeight: 1.85 }],
    ['side_table', 'Mushroom Table', 'lounge', 'living_room', 'floor', { surface: { height: 0.48, z: 0 } }],
    // kitchen corner
    ['bar_stool', 'Bar Stool', 'kitchen_corner', 'kitchen', 'floor'],
    ['fruit_bowl', 'Fruit Bowl', 'kitchen_corner', 'kitchen', 'decor'],
    ['kettle', 'Kettle', 'kitchen_corner', 'kitchen', 'decor'],
    ['coffee_machine', 'Coffee Machine', 'kitchen_corner', 'kitchen', 'decor'],
    ['wall_clock', 'Wall Clock', 'kitchen_corner', 'kitchen', 'wall', { wallHeight: 1.95 }],
    // study nook
    ['globe', 'Globe', 'study_nook', 'office', 'decor'],
    ['desk_lamp', 'Desk Lamp', 'study_nook', 'office', 'decor', { light: { y: 0.35, color: '#ffe8c4', intensity: 0.7, distance: 1.8 } }],
    ['string_lights', 'String Lights', 'study_nook', 'office', 'wall', { wallHeight: 2.2, light: { y: -0.25, color: '#ffd9a0', intensity: 0.6, distance: 2.4 } }],
    ['photo_frames', 'Photo Frames', 'study_nook', 'office', 'decor'],
  ].map(([name, label, set, room, kind, extra]) => ({
    id: `mimo_${name}`, name: label, set, room, file: `proc:${name}`, kind, footprint: [1, 1], placeholder: true, ...extra,
  })),
];

/**
 * CLUTTER — from public/assets/clutter/garbage_manifest.json (team-supplied).
 * size: small | medium | large → cleaning cost class (see progression.js).
 */
export const CLUTTER_ITEMS = [
  { id: 'box_open', file: C('boxes_bags/garbage_box_open.glb'), size: 'medium' },
  { id: 'box_sealed', file: C('boxes_bags/garbage_box_sealed.glb'), size: 'small' },
  { id: 'shopping_bag', file: C('boxes_bags/garbage_shopping_bag.glb'), size: 'small' },
  { id: 'pizza_box', file: C('food_drink/garbage_pizza_box.glb'), size: 'medium' },
  { id: 'takeout_cup', file: C('food_drink/garbage_takeout_cup.glb'), size: 'small' },
  { id: 'soda_can', file: C('food_drink/garbage_soda_can.glb'), size: 'small' },
  { id: 'chip_bag', file: C('food_drink/garbage_chip_bag.glb'), size: 'small' },
  { id: 'candy_wrappers', file: C('food_drink/garbage_candy_wrappers.glb'), size: 'small' },
  { id: 'ff_fries', file: C('fast_food/garbage_ff_fries.glb'), size: 'small' },
  { id: 'ff_burger_box', file: C('fast_food/garbage_ff_burger_box.glb'), size: 'small' },
  { id: 'ff_soda_cup', file: C('fast_food/garbage_ff_soda_cup.glb'), size: 'small' },
  { id: 'ff_paper_bag', file: C('fast_food/garbage_ff_paper_bag.glb'), size: 'small' },
  { id: 'ff_sauce_napkins', file: C('fast_food/garbage_ff_sauce_napkins.glb'), size: 'small' },
  { id: 'fast_food_pile', file: C('fast_food/garbage_fast_food_pile.glb'), size: 'large' },
  { id: 'paper_balls', file: C('paper/garbage_paper_balls.glb'), size: 'small' },
  { id: 'receipt', file: C('paper/garbage_receipt.glb'), size: 'small' },
  { id: 'receipt_pile', file: C('paper/garbage_receipt_pile.glb'), size: 'small' },
  { id: 'plastic_bag', file: C('plastic/garbage_plastic_bag.glb'), size: 'small' },
  { id: 'plastic_film', file: C('plastic/garbage_plastic_film.glb'), size: 'small' },
  { id: 'bubble_wrap', file: C('plastic/garbage_bubble_wrap.glb'), size: 'small' },
  { id: 'clothes_pile', file: C('clothes/garbage_clothes_pile.glb'), size: 'medium' },
  { id: 'clothes_pile_tees', file: C('clothes/garbage_clothes_pile_tees.glb'), size: 'medium' },
  { id: 'clothes_pile_hoodie', file: C('clothes/garbage_clothes_pile_hoodie.glb'), size: 'medium' },
  { id: 'clothes_pile_summer', file: C('clothes/garbage_clothes_pile_summer.glb'), size: 'small' },
  { id: 'clothes_pile_dress', file: C('clothes/garbage_clothes_pile_dress.glb'), size: 'medium' },
  { id: 'clothes_pile_tall', file: C('clothes/garbage_clothes_pile_tall.glb'), size: 'large' },
  { id: 'clothes_pile_mountain', file: C('clothes/garbage_clothes_pile_mountain.glb'), size: 'large' },
];

/**
 * CHARACTER — not skinned (rig is a separate Mixamo FBX), so clothing is
 * layered as rigid meshes that the team modelled to fit the base body.
 * Expressions are morph targets on the "Face" mesh.
 */
export const CHARACTER = {
  base: CH('avatar/avatar_base.glb'),
  expressions: ['sad', 'happy', 'angry', 'surprised', 'pout', 'blink'],
};

export const CLOTHING = [
  { id: 'cloth_knit_sweater', name: 'Knit Sweater', slot: 'top', file: CH('clothes/cloth_knit_sweater.glb') },
  { id: 'cloth_tshirt', name: 'T-shirt', slot: 'top', file: CH('clothes/cloth_tshirt.glb') },
  { id: 'cloth_pajama_top', name: 'Pajama Top', slot: 'top', file: CH('clothes/cloth_pajama_top.glb') },
  { id: 'cloth_wide_pants', name: 'Wide Pants', slot: 'bottom', file: CH('clothes/cloth_wide_pants.glb') },
  { id: 'cloth_shorts', name: 'Shorts', slot: 'bottom', file: CH('clothes/cloth_shorts.glb') },
  { id: 'cloth_pajama_pants', name: 'Pajama Pants', slot: 'bottom', file: CH('clothes/cloth_pajama_pants.glb') },
  { id: 'cloth_round_shoes', name: 'Round Shoes', slot: 'shoes', file: CH('clothes/cloth_round_shoes.glb') },
  { id: 'cloth_slippers', name: 'Slippers', slot: 'shoes', file: CH('clothes/cloth_slippers.glb') },
];

export const PET = {
  file: `${BASE}assets/pets/capybara/pet_capybara.glb`,
  /** Morph targets on Capy_Face */
  moods: ['happy', 'sad', 'angry', 'sleepy', 'surprised', 'sick'],
  /** Mesh-name prefixes for mood props (shown/hidden by room condition) */
  props: { apple: 'Capy_Apple', rottenApple: 'Capy_Apple_Rotten', bandage: 'Capy_Bandage', sweat: 'Capy_Sweat', tears: 'Capy_Tears', blush: 'Capy_Blush' },
};

/**
 * PLACEHOLDERS — things the team hasn't supplied yet. Built in code and
 * clearly labelled in-game. Swap by supplying the file and setting `file`.
 */
export const PLACEHOLDERS = {
  roomShell: { file: null, note: 'Placeholder room (floor + 2 walls) generated in code — awaiting team room model.' },
  icons: { file: null, note: 'Some small UI icons (mic, trash, rotate, move, lock, leaf) are still Lucide: the Figma file has no equivalents yet.' },
};

export const furnitureById = Object.fromEntries(FURNITURE.map((f) => [f.id, f]));
export const clutterById = Object.fromEntries(CLUTTER_ITEMS.map((c) => [c.id, c]));
export const clothingById = Object.fromEntries(CLOTHING.map((c) => [c.id, c]));
