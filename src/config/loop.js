/**
 * THE EVERYDAY GAME: move-in day (sorting the stuff you arrived with) and
 * temptations (fake sales that buzz your in-game phone). Tune numbers here.
 * Prices are pretend CAD and never touch real money.
 */

/** What you can do with a thing on the floor. */
export const SORT_ACTIONS = {
  keep: { label: 'Keep', hint: 'It earns its place', points: 3 },
  donate: { label: 'Donate', hint: 'Someone else gets to use it', points: 6 },
  sell: { label: 'Sell', hint: 'Money back in your jar', points: 5 },
  fix: { label: 'Fix', hint: 'Mend it instead of replacing it', points: 8 },
  recycle: { label: 'Recycle', hint: 'Out of the room, the right way', points: 4 },
  return: { label: 'Return', hint: 'Send it back for a refund', points: 3 },
};

/**
 * Move-in day: the things you moved in with but never really use. `asset` is the
 * clutter model shown on the floor; `sell` is what it fetches second-hand.
 */
export const MOVE_IN_STUFF = [
  { id: 'shoe_box', name: 'Shoes, still in the box', asset: 'box_sealed', emoji: '👟', story: 'Black Friday, 50% off. You were going to start running.', fact: 'Worn 0 times', sell: 45, actions: ['keep', 'donate', 'sell'] },
  { id: 'hoodie_twin', name: 'The other hoodie', asset: 'clothes_pile_hoodie', emoji: '🧥', story: 'You bought it in two colours. You always grab the grey one.', fact: 'Worn twice', sell: 20, actions: ['keep', 'donate', 'sell'] },
  { id: 'free_tees', name: 'Free event t-shirts', asset: 'clothes_pile_tees', emoji: '👕', story: 'Seven of them, from things you barely remember going to.', fact: '7 shirts · 1 worn', sell: 0, actions: ['keep', 'donate', 'recycle'] },
  { id: 'air_fryer', name: 'Air fryer', asset: 'box_open', emoji: '🍟', story: 'It was 40% off and everyone online had one.', fact: 'Used once', sell: 55, actions: ['keep', 'donate', 'sell'] },
  { id: 'headphones', name: 'Headphones with one side out', asset: 'box_open', emoji: '🎧', story: 'The left side crackles. A new pair is $120.', fact: 'A $9 cable fixes it', sell: 0, actions: ['keep', 'fix', 'recycle'] },
  { id: 'wedding_dress', name: 'The one-wedding outfit', asset: 'clothes_pile_dress', emoji: '👗', story: 'Bought for a wedding in 2024. It still has the tag.', fact: 'Worn once', sell: 60, actions: ['keep', 'donate', 'sell'] },
  { id: 'mystery_bag', name: 'A bag you forgot about', asset: 'shopping_bag', emoji: '🛍️', story: 'Inside: a candle, never lit, and a receipt for $34.', fact: 'Forgotten for 8 months', sell: 10, actions: ['keep', 'donate', 'sell'] },
  { id: 'summer_haul', name: 'A summer haul', asset: 'clothes_pile_summer', emoji: '🩳', story: 'A “haul” from an online sale. Two pieces fit.', fact: '5 pieces · 2 fit', sell: 15, actions: ['keep', 'donate', 'sell'] },
  { id: 'packaging', name: 'Packaging from all of it', asset: 'bubble_wrap', emoji: '📦', story: 'Bubble wrap and boxes from every order above.', fact: 'Kept “just in case”', sell: 0, actions: ['keep', 'recycle'] },
];

/** Points for finishing move-in day. */
export const MOVE_IN_BONUS = 20;

/**
 * TEMPTATIONS. Each offer uses one real sales trick; after you decide, Mimo
 * names the trick so you can spot it in real life.
 */
export const TRICKS = {
  countdown: { name: 'Fake countdown', explain: 'The timer starts again for everyone who opens the page. Urgency makes you decide before you think.' },
  scarcity: { name: '“Only 2 left!”', explain: 'Low-stock warnings are often made up or counted per warehouse. Fear of missing out does the selling.' },
  social: { name: 'Everyone’s buying it', explain: '“1,204 bought today” makes it feel normal and safe. What other people buy says nothing about what you need.' },
  bnpl: { name: 'Buy now, pay later', explain: 'Splitting the price into small payments makes it feel cheaper. It costs exactly the same, and missed payments add fees.' },
  anchor: { name: 'The crossed-out price', explain: 'A big “was” price makes the real price look like a win. Many items are never actually sold at the “was” price.' },
  bundle: { name: 'Buy 2, get 1 free', explain: 'Deals that need you to buy more turn one want into three things.' },
  shipping: { name: 'Free shipping over $50', explain: 'You add things you didn’t want to save a few dollars of shipping, and spend more than the shipping would have cost.' },
  influencer: { name: 'The haul video', explain: 'Creators are often paid or gifted. Their life isn’t yours: the video is an ad.' },
  cart: { name: '“You left something behind”', explain: 'Reminder emails are timed to catch you when you’re bored. You left it there for a reason.' },
  drop: { name: 'Limited drop', explain: 'Making something rare on purpose makes it feel more valuable than it is.' },
};

/** emoji = the product picture; asset = what the parcel looks like when it arrives. */
export const OFFERS = [
  { id: 'cloud_lamp', shop: 'Trendly', name: 'Cloud lamp', emoji: '☁️', price: 39, was: 89, trick: 'countdown', pitch: 'FLASH SALE · ends soon', asset: 'box_sealed' },
  { id: 'cord_set', shop: 'ShopNow', name: 'Matching lounge set', emoji: '🧶', price: 58, was: 120, trick: 'scarcity', pitch: 'Your size is almost gone', asset: 'shopping_bag' },
  { id: 'cup_tumbler', shop: 'BoxDrop', name: 'The viral tumbler', emoji: '🥤', price: 45, was: 45, trick: 'social', pitch: 'Everyone has one', asset: 'box_sealed' },
  { id: 'sneakers', shop: 'Kicky', name: 'Chunky sneakers', emoji: '👟', price: 140, was: 140, trick: 'bnpl', pitch: 'Or 4 payments of $35', asset: 'box_sealed' },
  { id: 'skincare', shop: 'Glowbox', name: '10-step skincare kit', emoji: '🧴', price: 64, was: 160, trick: 'anchor', pitch: '60% OFF today', asset: 'shopping_bag' },
  { id: 'scrunchies', shop: 'ShopNow', name: 'Scrunchie 3-pack', emoji: '🎀', price: 18, was: 18, trick: 'bundle', pitch: 'Buy 2 packs, get 1 free', asset: 'shopping_bag' },
  { id: 'desk_plant', shop: 'Leafy', name: 'Faux desk plant', emoji: '🪴', price: 32, was: 32, trick: 'shipping', pitch: 'Add $18 more for free shipping', asset: 'box_sealed' },
  { id: 'haul_hoodie', shop: '@cozywithkay', name: 'Oversized hoodie', emoji: '🧸', price: 72, was: 72, trick: 'influencer', pitch: '“I literally live in this” · link in bio', asset: 'clothes_pile_hoodie' },
  { id: 'earbuds', shop: 'Gadgetry', name: 'Wireless earbuds', emoji: '🎧', price: 89, was: 129, trick: 'cart', pitch: 'Still thinking about these?', asset: 'box_open' },
  { id: 'figurine', shop: 'Blind Box Co.', name: 'Blind box figure', emoji: '🎁', price: 25, was: 25, trick: 'drop', pitch: 'Limited drop · secret figure inside', asset: 'box_sealed' },
  { id: 'phone_case', shop: 'Trendly', name: 'Glitter phone case', emoji: '📱', price: 22, was: 49, trick: 'countdown', pitch: 'Deal ends in 10 minutes', asset: 'plastic_film' },
  { id: 'candles', shop: 'Hygge Home', name: 'Candle set', emoji: '🕯️', price: 48, was: 48, trick: 'social', pitch: '2,381 sold this week', asset: 'shopping_bag' },
];

/** How often temptations come (seconds of play between them), by setting. */
export const TEMPT_PACE = {
  often: { first: 15, min: 35, max: 60 },
  sometimes: { first: 25, min: 75, max: 140 },
  off: null,
};
/** A pretend cooling-off wait: real life deserves days; the demo gets minutes. */
export const WISHLIST_WAIT_SEC = 120;
/** An unopened buzz slides away after this long (that counts as ignoring it). */
export const BUZZ_TIMEOUT_SEC = 25;

export const TEMPT_POINTS = { skip: 10, ignore: 5, wish: 4, letGo: 12, buyAfterWait: 6, buy: 0 };
/** Selling or returning a thing you just bought: how much comes back. */
export const RESALE = { sell: 0.5, return: 1 };
