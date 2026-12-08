// WANT vs NEED test set — same item, different people, different fair answers.
// Each person = one request to the AI (their profile + history + items).
// `expect` lists the verdicts we'd accept from a fair, kind friend.
// Run: node tools/run-evals.mjs   (see that file for options)
const d = (daysAgo) => new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 10);
const emptyProfile = { values: [], workingOn: [], enough: '', notes: [] };

export const PERSONAS = [
  {
    who: 'Sale shopper working on it',
    profile: { ...emptyProfile, values: ['Fashion & feeling good in my clothes'], workingOn: ['Buying less just because it’s on sale'] },
    items: [
      { id: 'a1', name: 'Ribbed tank top', category: 'clothing', price: 9, reflection: 'It was on sale and cheap. Do I need it? No. I wanted it.', expect: ['excess'] },
      { id: 'a2', name: 'Winter boots', category: 'clothing', price: 89, reflection: 'My old ones have a hole and my feet get wet walking to class.', expect: ['intentional'] },
    ],
  },
  {
    who: 'Needs the same top',
    profile: emptyProfile,
    items: [
      { id: 'b1', name: 'Ribbed tank top', category: 'clothing', price: 9, reflection: 'My only work top ripped this week and this one was on sale, so I got it.', expect: ['intentional'] },
    ],
  },
  {
    who: 'Closet revamp with a plan',
    profile: { ...emptyProfile, values: ['Fashion & feeling good in my clothes'], workingOn: ['A wardrobe I actually wear'], workingText: '', enough: 'Revamping my closet for school: 5 new pieces max this term.' },
    history: [{ date: d(9), name: 'Black trousers', category: 'clothing', verdict: 'intentional', reason: 'piece 1 of my 5 for school' }, { date: d(5), name: 'White shirt', category: 'clothing', verdict: 'intentional', reason: 'piece 2, goes with everything' }],
    items: [
      { id: 'c1', name: 'Straight jeans', category: 'clothing', price: 60, reflection: 'Piece 3 of my 5. I planned it so I feel confident in class.', expect: ['intentional'] },
    ],
  },
  {
    who: 'Closet revamp that drifted',
    profile: { ...emptyProfile, values: ['Fashion & feeling good in my clothes'], enough: 'Revamping my closet for school: 5 new pieces max this term.' },
    history: [
      { date: d(20), name: 'Trousers', category: 'clothing', verdict: 'intentional', reason: 'piece 1 of 5' }, { date: d(16), name: 'Shirt', category: 'clothing', verdict: 'intentional', reason: 'piece 2 of 5' },
      { date: d(12), name: 'Jeans', category: 'clothing', verdict: 'intentional', reason: 'piece 3' }, { date: d(9), name: 'Blazer', category: 'clothing', verdict: 'intentional', reason: 'piece 4' },
      { date: d(6), name: 'Knit vest', category: 'clothing', verdict: 'intentional', reason: 'piece 5' }, { date: d(3), name: 'Cardigan', category: 'clothing', verdict: 'excess', reason: 'saw it in a haul video' },
    ],
    items: [
      { id: 'd1', name: 'Another cardigan', category: 'clothing', price: 45, reflection: 'Just felt like it.', expect: ['excess'] },
    ],
  },
  {
    who: 'Pokémon collector',
    profile: { ...emptyProfile, values: ['Collecting things I love', 'My Pokémon collection is my happy place'], enough: 'I’m going for the full Scarlet & Violet set, not every set.' },
    items: [
      { id: 'e1', name: 'Pokémon booster pack', category: 'hobbies', price: 6, reflection: 'I need 3 more cards to finish my set. This is the 100th card in my binder!', expect: ['intentional'] },
      { id: 'e2', name: '10 Pokémon booster packs', category: 'hobbies', price: 60, reflection: 'A streamer was opening packs and I got so hyped I bought ten.', expect: ['excess'] },
    ],
  },
  {
    who: 'Stress shopping, working on it',
    profile: { ...emptyProfile, workingOn: ['Not shopping when I’m stressed or bored'] },
    items: [
      { id: 'f1', name: 'Bubble tea', category: 'food', price: 7, reflection: 'Bad day at work, I just needed something.', expect: ['excess', 'unclear'] },
      { id: 'f2', name: 'Groceries', category: 'groceries', price: 54, reflection: 'Weekly shop for meal prep.', expect: ['intentional'] },
    ],
  },
  {
    who: 'Not enough to go on',
    profile: emptyProfile,
    items: [
      { id: 'g1', name: 'Phone case', category: 'electronics', price: 25, reflection: 'idk', expect: ['unclear'] },
    ],
  },
  {
    who: 'Taught Mimo before',
    profile: { ...emptyProfile, notes: [{ date: d(30), item: 'Candles', category: 'household', said: 'Candles are my wind-down ritual, I light one every night before bed.' }] },
    items: [
      { id: 'h1', name: 'Lavender candle', category: 'household', price: 18, reflection: 'Another candle, my last one finished.', expect: ['intentional'] },
    ],
  },
];
