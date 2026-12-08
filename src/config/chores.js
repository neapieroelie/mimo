/**
 * TO-DOS: little everyday chores, done with the things you already have.
 * Three at a time; finish them all and a new list comes after a short break.
 *
 * items: which pieces it's done at (the first one found in your home), or 'pet' for the capybara.
 * how:   'use'  = the item's own action (turn on the shower, water the plant…)
 *        'verb' = a chore-only action shown as a button on the item (Make the bed…)
 * fx:    for 'verb': 'sparkle' (a little shine) or 'tap' (run its tap, then shine)
 */
const PLANTS = ['set02_potted_plant', 'mimo_monstera', 'mimo_fiddle_leaf', 'mimo_snake_plant', 'mimo_cactus', 'mimo_orchid', 'mimo_tulips', 'mimo_succulents', 'mimo_hanging_pothos', 'mimo_herbs', 'mimo_eucalyptus'];

export const CHORES = [
  // anywhere: the capybara
  { id: 'feed_capy', label: 'Feed the capybara', emoji: '🍎', items: 'pet', how: 'verb', verb: 'Feed', fx: 'sparkle' },
  { id: 'cuddle_capy', label: 'Give the capybara a cuddle', emoji: '🤗', items: 'pet', how: 'verb', verb: 'Cuddle', fx: 'sparkle' },
  // bedroom
  { id: 'make_bed', label: 'Make the bed', emoji: '🛏️', items: ['set02_fluffy_bed'], how: 'verb', verb: 'Make the bed', fx: 'sparkle' },
  { id: 'water_plant', label: 'Water the plant', emoji: '🪴', items: PLANTS, how: 'use' },
  { id: 'play_record', label: 'Put on a record', emoji: '🎶', items: ['set03_record_player'], how: 'use' },
  { id: 'tidy_desk', label: 'Tidy your desk', emoji: '✏️', items: ['set02_desk', 'basic_office_desk'], how: 'verb', verb: 'Tidy the desk', fx: 'sparkle' },
  { id: 'fold_clothes', label: 'Fold your clothes', emoji: '👕', items: ['basic_wardrobe'], how: 'verb', verb: 'Fold clothes', fx: 'sparkle' },
  // bathroom
  { id: 'brush_teeth', label: 'Brush your teeth', emoji: '🪥', items: ['basic_sink'], how: 'verb', verb: 'Brush your teeth', fx: 'tap' },
  { id: 'shower', label: 'Have a shower', emoji: '🚿', items: ['basic_shower'], how: 'use' },
  { id: 'scrub_tub', label: 'Scrub the bathtub', emoji: '🧽', items: ['basic_bathtub'], how: 'verb', verb: 'Scrub the tub', fx: 'sparkle' },
  // living room
  { id: 'fluff_cushions', label: 'Fluff the sofa cushions', emoji: '🛋️', items: ['basic_sofa', 'set01_bean_couch', 'set03_l_couch'], how: 'verb', verb: 'Fluff the cushions', fx: 'sparkle' },
  { id: 'dust_tv', label: 'Dust the TV', emoji: '🪶', items: ['basic_tv_stand', 'set03_tv'], how: 'verb', verb: 'Dust it', fx: 'sparkle' },
  // kitchen
  { id: 'wash_dishes', label: 'Wash the dishes', emoji: '🍽️', items: ['basic_kitchen_sink'], how: 'verb', verb: 'Wash the dishes', fx: 'tap' },
  { id: 'cook', label: 'Cook something at home', emoji: '🍳', items: ['basic_stove'], how: 'use' },
  { id: 'make_tea', label: 'Make a cup of tea', emoji: '🍵', items: ['mimo_kettle'], how: 'use' },
  // office
  { id: 'sort_books', label: 'Sort the bookshelf', emoji: '📚', items: ['basic_bookshelf'], how: 'verb', verb: 'Sort the books', fx: 'sparkle' },
];

export const CHORE_RULES = {
  perList: 3,
  points: 3, // each
  allDoneBonus: 8,
  /** seconds of play between finishing a list and the next one */
  breakSec: 45,
};
