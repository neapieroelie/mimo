/**
 * JOURNAL CONFIG — prompts and moods for writing a page.
 * Copy is a first draft: change freely.
 */
export const PROMPTS = [
  'Something I wanted today but didn’t buy',
  'What made today feel cozy?',
  'A purchase I’m glad I made, and why',
  'What do I actually need this week?',
  'Something I already own that I love',
  'When do I shop the most? How do I feel then?',
  'Three small things I’m grateful for',
  'What would make my home feel calmer?',
];

/** A different prompt each day. */
export const promptOfTheDay = (date = new Date()) => PROMPTS[Math.floor(date.getTime() / 86400000) % PROMPTS.length];

export const MOODS = [
  { id: 'calm', label: 'Calm', color: 'morning-mist' },
  { id: 'happy', label: 'Happy', color: 'honey-butter' },
  { id: 'okay', label: 'Okay', color: 'warm-linen' },
  { id: 'stressed', label: 'Stressed', color: 'rose-milk' },
  { id: 'low', label: 'Low', color: 'lilac-haze' },
];

/**
 * "About me": what matters to the player and what they're working on.
 * Mimo judges each purchase against THIS, not against a generic idea of need.
 */
export const MATTERS = [
  'Collecting things I love', 'Fashion & feeling good in my clothes', 'Cooking & good food', 'Gaming',
  'Books & learning', 'Art & making things', 'Plants & my home', 'Fitness & sport',
  'Gifts for people I love', 'Music', 'Skincare & self-care', 'Tech & gadgets',
];
export const WORKING_ON = [
  'Buying less just because it’s on sale', 'Fewer impulse buys', 'Less takeaway and eating out',
  'Not shopping when I’m stressed or bored', 'A wardrobe I actually wear', 'Saving up for something big',
  'Fewer, better things', 'Less late-night online shopping',
];
/** How many corrections Mimo remembers (the newest are kept). */
export const NOTES_KEPT = 25;
