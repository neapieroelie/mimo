/**
 * TO-DOS: little everyday chores, done with the things you already have.
 * Three at a time; finish them all and a new list comes after a short break.
 *
 * items: which pieces it's done at (the first one found in your home), or 'pet' for the capybara.
 * how:   'use'  = the item's own action (turn on the shower, water the plant…)
 *        'verb' = a chore-only action shown as a button on the item (Make the bed…)
 * fx:    for 'verb': 'sparkle' (a little shine) or 'tap' (run its tap, then shine)
 * forgot: what happens if it isn't done in time (on top of losing points):
 *         mess = a piece of rubbish left in that room (tidying it costs points),
 *         spend = pretend money spent instead (takeout…), capy = the capybara is sad until you do it,
 *         wilt = the plant droops until watered, tempt = boredom: your phone buzzes with a sale
 */
const PLANTS = ['set02_potted_plant', 'mimo_monstera', 'mimo_fiddle_leaf', 'mimo_snake_plant', 'mimo_cactus', 'mimo_orchid', 'mimo_tulips', 'mimo_succulents', 'mimo_hanging_pothos', 'mimo_herbs', 'mimo_eucalyptus'];

export const CHORES = [
  // anywhere: the capybara
  { id: 'feed_capy', label: 'Feed the capybara', emoji: '🍎', items: 'pet', how: 'verb', verb: 'Feed', fx: 'sparkle', forgot: { line: 'The capybara got hungry and raided your snacks.', mess: 'candy_wrappers', capy: true } },
  { id: 'cuddle_capy', label: 'Give the capybara a cuddle', emoji: '🤗', items: 'pet', how: 'verb', verb: 'Cuddle', fx: 'sparkle', forgot: { line: 'The capybara feels lonely.', capy: true } },
  // bedroom
  { id: 'make_bed', label: 'Make the bed', emoji: '🛏️', items: ['set02_fluffy_bed'], how: 'verb', verb: 'Make the bed', fx: 'sparkle', forgot: { line: 'The bed stayed messy and clothes piled up on it.', mess: 'clothes_pile' } },
  { id: 'water_plant', label: 'Water the plant', emoji: '🪴', items: PLANTS, how: 'use', forgot: { line: 'Your plant is wilting.', wilt: true } },
  { id: 'play_record', label: 'Put on a record', emoji: '🎶', items: ['set03_record_player'], how: 'use', forgot: { line: 'Too quiet, so you scrolled shopping apps instead.', tempt: true } },
  { id: 'tidy_desk', label: 'Tidy your desk', emoji: '✏️', items: ['set02_desk', 'basic_office_desk'], how: 'verb', verb: 'Tidy the desk', fx: 'sparkle', forgot: { line: 'Your desk got buried in paper.', mess: 'paper_balls' } },
  { id: 'fold_clothes', label: 'Fold your clothes', emoji: '👕', items: ['basic_wardrobe'], how: 'verb', verb: 'Fold clothes', fx: 'sparkle', forgot: { line: 'The clothes pile grew.', mess: 'clothes_pile_tall' } },
  // bathroom
  { id: 'brush_teeth', label: 'Brush your teeth', emoji: '🪥', items: ['basic_sink'], how: 'verb', verb: 'Brush your teeth', fx: 'tap', forgot: { line: 'Fuzzy teeth all day.' } },
  { id: 'shower', label: 'Have a shower', emoji: '🚿', items: ['basic_shower'], how: 'use', forgot: { line: 'You skipped your shower.' } },
  { id: 'scrub_tub', label: 'Scrub the bathtub', emoji: '🧽', items: ['basic_bathtub'], how: 'verb', verb: 'Scrub the tub', fx: 'sparkle', forgot: { line: 'The bathtub got grimy.' } },
  // living room
  { id: 'fluff_cushions', label: 'Fluff the sofa cushions', emoji: '🛋️', items: ['basic_sofa', 'set01_bean_couch', 'set03_l_couch'], how: 'verb', verb: 'Fluff the cushions', fx: 'sparkle', forgot: { line: 'Snack wrappers disappeared into the cushions.', mess: 'chip_bag' } },
  { id: 'dust_tv', label: 'Dust the TV', emoji: '🪶', items: ['basic_tv_stand', 'set03_tv'], how: 'verb', verb: 'Dust it', fx: 'sparkle', forgot: { line: 'Dust on everything.' } },
  // kitchen
  { id: 'wash_dishes', label: 'Wash the dishes', emoji: '🍽️', items: ['basic_kitchen_sink'], how: 'verb', verb: 'Wash the dishes', fx: 'tap', forgot: { line: 'No clean plates, so you ordered takeout.', mess: 'pizza_box', spend: 22 } },
  { id: 'cook', label: 'Cook something at home', emoji: '🍳', items: ['basic_stove'], how: 'use', forgot: { line: 'You got fast food instead of cooking.', mess: 'ff_burger_box', spend: 16 } },
  { id: 'make_tea', label: 'Make a cup of tea', emoji: '🍵', items: ['mimo_kettle'], how: 'use', forgot: { line: 'You bought a fancy drink instead.', mess: 'takeout_cup', spend: 7 } },
  // office
  { id: 'sort_books', label: 'Sort the bookshelf', emoji: '📚', items: ['basic_bookshelf'], how: 'verb', verb: 'Sort the books', fx: 'sparkle', forgot: { line: 'The bookshelf is a mess.' } },
];

export const CHORE_RULES = {
  perList: 3,
  points: 3, // each
  allDoneBonus: 8,
  /** seconds of play between finishing a list and the next one */
  breakSec: 45,
  /** seconds of play you have for each list before chores count as forgotten */
  dueSec: 150,
  /** "soon" warning when this much time is left */
  soonSec: 45,
  /** forgetting one: points lost (from your spendable points, never your level) */
  forgotPoints: 3,
  /** doing it late anyway */
  latePoints: 1,
  /** forgetting one also scatters this many extra bits of rubbish (the house gets messier) */
  spreadPieces: 2,
  /** what the extra rubbish can be */
  spread: ['soda_can', 'chip_bag', 'candy_wrappers', 'paper_balls', 'plastic_bag', 'takeout_cup', 'clothes_pile_tees', 'receipt'],
};
