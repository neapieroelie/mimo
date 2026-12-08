/**
 * CATALOGUE CONFIG — how the catalogue is organised and what it says.
 *   COLLECTIONS: themed groups (a piece's `set` in assets.js)
 *   ROOM_OF:     which room a piece belongs to (for the room filter)
 *   BLURBS:      the one-liner on each card
 * Copy is a first draft: Angel, change freely.
 */

export const COLLECTIONS = {
  basics: { name: 'Room basics', blurb: 'What each room comes with.', color: 'oat-milk' },
  plant_corner: { name: 'Plant Corner', blurb: 'Green things that don’t mind a little attention.', color: 'soft-sage' },
  cozy_bedroom: { name: 'Cozy Bedroom', blurb: 'Soft landings and slow mornings.', color: 'rose-milk' },
  spa_day: { name: 'Spa Day', blurb: 'Fluffy towels, calm corners.', color: 'morning-mist' },
  lounge: { name: 'Lounge', blurb: 'Somewhere to sink into.', color: 'honey-butter' },
  kitchen_corner: { name: 'Kitchen Corner', blurb: 'Warm drinks and full fruit bowls.', color: 'soft-sage' },
  study_nook: { name: 'Study Nook', blurb: 'Little lights for long thoughts.', color: 'lilac-haze' },
  set01: { name: 'Set 1', blurb: 'From the Mimo team.', color: 'rose-milk' },
  set02: { name: 'Set 2', blurb: 'From the Mimo team.', color: 'honey-butter' },
  set03: { name: 'Set 3', blurb: 'From the Mimo team.', color: 'morning-mist' },
};

export const ROOMS_FILTER = [
  { id: 'all', name: 'Everywhere' },
  { id: 'bedroom', name: 'Bedroom' },
  { id: 'bathroom', name: 'Bathroom' },
  { id: 'living_room', name: 'Living room' },
  { id: 'kitchen', name: 'Kitchen' },
  { id: 'office', name: 'Office' },
];

/** The team's pieces don't carry a room, so they get one here. */
export const ROOM_OF = {
  set01_bean_couch: 'living_room', set01_checkered_rug: 'living_room', set01_flower_table: 'living_room',
  set01_paper_ball_light: 'bedroom', set01_wavy_frame: 'bedroom',
  set02_bear_plushie: 'bedroom', set02_book_stack: 'office', set02_candle: 'bathroom', set02_cat_figurine: 'living_room',
  set02_cube_shelf: 'office', set02_desk: 'bedroom', set02_fluffy_bed: 'bedroom', set02_headphones: 'office',
  set02_potted_plant: 'bedroom', set02_rabbit_chair: 'bedroom', set02_round_rug: 'bedroom',
  set03_book_stack: 'living_room', set03_coffee_table: 'living_room', set03_console_table: 'living_room',
  set03_glass_bulb_lamp: 'living_room', set03_l_couch: 'living_room', set03_record_player: 'living_room',
  set03_tripod_side_table: 'living_room', set03_tv: 'living_room',
};

export const BLURBS = {
  // room basics
  basic_nightstand: 'For a glass of water and a good book.',
  basic_wardrobe: 'Room for what you actually wear.',
  basic_shower: 'Hot water, fresh start.',
  basic_toilet: 'Essential. Enough said.',
  basic_sink: 'Wash up, look up.',
  basic_bathtub: 'Bubbles included.',
  basic_mirror: 'Hello, you.',
  basic_bathmat: 'Soft landing for wet feet.',
  basic_sofa: 'The best seat for the TV.',
  basic_armchair: 'One person, one blanket.',
  basic_tv_stand: 'Three cozy channels.',
  basic_low_table: 'Mugs, feet and board games.',
  basic_floor_lamp: 'Evening light, on a stalk.',
  basic_living_rug: 'Ties the room together.',
  basic_fridge: 'Leftovers live here.',
  basic_counter: 'Chop, stir, lean, chat.',
  basic_kitchen_sink: 'Where the dishes wait.',
  basic_stove: 'Something’s always simmering.',
  basic_dining_table: 'Round, so nobody sits at the end.',
  basic_dining_chair: 'Pull up a chair.',
  basic_kitchen_shelf: 'Jars of good things.',
  basic_office_desk: 'Big enough for big ideas.',
  basic_office_chair: 'Spins, if you’re bored.',
  basic_bookshelf: 'Stories, stacked.',
  basic_drawers: 'Paperclips and mysteries.',
  basic_corkboard: 'Pin your plans.',
  // the team's sets
  set01_bean_couch: 'Squishy, round, impossible to sit on just once.',
  set01_checkered_rug: 'A classic check for bare feet.',
  set01_flower_table: 'A table that thinks it’s a flower.',
  set01_paper_ball_light: 'A soft paper moon on a stand.',
  set01_wavy_frame: 'For your favourite reflection.',
  set02_bear_plushie: 'Excellent listener. Very huggable.',
  set02_book_stack: 'The ones you’ll definitely finish.',
  set02_candle: 'A little flame for slow evenings.',
  set02_cat_figurine: 'Never knocks anything off the table.',
  set02_cube_shelf: 'Squares for your favourite things.',
  set02_desk: 'A good spot to think things through.',
  set02_fluffy_bed: 'Bounce-tested. Mostly for sleeping.',
  set02_headphones: 'For when the world is a bit loud.',
  set02_potted_plant: 'Small, green, a little dramatic when ignored.',
  set02_rabbit_chair: 'Ears up, feet up.',
  set02_round_rug: 'Round and soft underfoot.',
  set03_book_stack: 'Coffee-table reading.',
  set03_coffee_table: 'For mugs, books and elbows.',
  set03_console_table: 'A slim spot for keys and candles.',
  set03_glass_bulb_lamp: 'A warm glow in a glass globe.',
  set03_l_couch: 'Room for you, a friend and the capybara.',
  set03_record_player: 'Spin something slow.',
  set03_tripod_side_table: 'Three legs, no wobbles.',
  set03_tv: 'Three channels, all of them cozy.',
  // plant corner
  mimo_monstera: 'Big leaves, bigger personality.',
  mimo_fiddle_leaf: 'Tall, leafy and a little fussy.',
  mimo_snake_plant: 'Thrives on being forgotten.',
  mimo_cactus: 'Low maintenance, high fashion.',
  mimo_orchid: 'Elegant, patient, worth the wait.',
  mimo_tulips: 'A handful of spring, any time.',
  mimo_succulents: 'Three tiny friends in a row.',
  mimo_hanging_pothos: 'Trails down the wall, slowly.',
  mimo_herbs: 'Basil, mint and something green.',
  mimo_eucalyptus: 'Smells like a spa day.',
  // cozy bedroom
  mimo_dresser: 'Six drawers, carefully filled.',
  mimo_bed_bench: 'A soft seat at the foot of the bed.',
  mimo_floor_mirror: 'Leans on the wall, looks you in the eye.',
  mimo_laundry_basket: 'Clean or not? Nobody knows.',
  mimo_vanity: 'A round mirror for slow mornings.',
  mimo_clothes_rack: 'Everything you own, out where you can see it.',
  mimo_table_lamp: 'Bedside glow for one more chapter.',
  mimo_alarm_clock: 'Five more minutes.',
  // spa day
  mimo_towel_ladder: 'Towels, hung with care.',
  mimo_wall_cabinet: 'A mirror with secrets.',
  mimo_hamper: 'Lid on, problem solved.',
  mimo_bath_stool: 'Fresh towels within reach.',
  mimo_round_mirror: 'Rattan frame, sunny mood.',
  // lounge
  mimo_bean_bag: 'You will sink. It’s fine.',
  mimo_pouf: 'Footrest, seat or side table.',
  mimo_arc_lamp: 'Leans in for a closer look.',
  mimo_low_bookcase: 'Books at sitting height.',
  mimo_wall_shelf: 'A floating spot for little things.',
  mimo_art_arches: 'Warm arches over the sofa.',
  mimo_art_waves: 'Gentle waves, no seasickness.',
  mimo_side_table: 'A sage mushroom for your mug.',
  // kitchen corner
  mimo_bar_stool: 'Perch at the counter.',
  mimo_fruit_bowl: 'Oranges, apples and one banana.',
  mimo_kettle: 'Tea o’clock, every o’clock.',
  mimo_coffee_machine: 'Mornings, made easier.',
  mimo_wall_clock: 'Keeps real time. Really.',
  // study nook
  mimo_globe: 'Give it a spin.',
  mimo_desk_lamp: 'Bends to see what you’re writing.',
  mimo_string_lights: 'Little lights, big mood.',
  mimo_photo_frames: 'Your favourite people, on display.',
};
