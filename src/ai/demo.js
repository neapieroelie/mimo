/**
 * DEMO MODE — simulated AI, used when no API key is configured.
 * It does NOT read receipt images and is not AI: it returns sample receipts
 * and uses simple keyword rules. The UI labels every result from here as
 * "Demo mode". Replace nothing here to go live — just add the server key.
 */

import { todayLocal as today } from '../game/logic/receipts.js';

const SAMPLES = [
  {
    store: 'Corner Market (sample)',
    currency: 'CAD',
    items: [
      { name: 'Oat milk', quantity: 2, price: 7.98, category: 'groceries' },
      { name: 'Sourdough loaf', quantity: 1, price: 6.5, category: 'groceries' },
      { name: 'Chocolate bar', quantity: 3, price: 8.97, category: 'groceries' },
    ],
  },
  {
    store: 'Threadline Apparel (sample)',
    currency: 'CAD',
    items: [
      { name: 'Running shoes', quantity: 1, price: 119.0, category: 'clothing' },
      { name: 'Knit sweater', quantity: 1, price: 39.99, category: 'clothing' },
    ],
  },
  {
    store: 'Sunny Side Café (sample)',
    currency: 'CAD',
    items: [
      { name: 'Iced latte', quantity: 1, price: 6.25, category: 'food' },
      { name: 'Breakfast sandwich', quantity: 1, price: 8.5, category: 'food' },
    ],
  },
  {
    store: 'Paper & Pine (sample)',
    currency: 'CAD',
    items: [
      { name: 'Watercolour set', quantity: 1, price: 34.0, category: 'hobbies' },
      { name: 'Birthday card', quantity: 1, price: 5.5, category: 'gifts' },
    ],
  },
];

let sampleIndex = 0;
export async function demoReadReceipt() {
  await wait(1400);
  const s = SAMPLES[sampleIndex++ % SAMPLES.length];
  const total = Math.round(s.items.reduce((a, i) => a + i.price, 0) * 100) / 100;
  return { readable: true, demo: true, issue: 'Demo mode can’t read photos. This is sample data — edit it to match your receipt.', ...s, date: today(), total };
}

const INTENTIONAL = [
  [/\b(need(ed)?|necessary|essential)\b/, 'need_or_value'],
  [/\b(replac\w*|broke(n)?|worn|wore out|ripped|old one)\b/, 'replacement'],
  [/\b(sav(ed|ing)|planned|plan|on my list|for (a few |several )?(weeks|months)|wanted for a long)\b/, 'planned'],
  [/\b(gift|present|birthday|for my (mum|mom|dad|friend|sister|brother|partner))\b/, 'gift'],
  [/\b(hobby|project|practice|class|learn\w*|paint\w*|for work|for school|use (it )?(every ?day|daily|often))\b/, 'intended_use'],
  [/\b(groceries|meal prep|cook\w*|weekly shop)\b/, 'need_or_value'],
];
const EXCESS = [
  [/\b(on sale|sale|discount|deal|clearance|bogo|cheap)\b/, 'sale_driven'],
  [/\b(stress\w*|sad|bored|anxious|bad day|upset|lonely)\b/, 'emotional'],
  [/\b(impulse|just because|couldn'?t resist|spur of the moment|didn'?t need|no reason)\b/, 'reason'],
  [/\b(already (have|own)|another|similar|same one|more of)\b/, 'similar_items'],
  [/\b(trend\w*|tiktok|influencer|everyone has)\b/, 'reason'],
];

function score(text) {
  const t = text.toLowerCase();
  const pos = INTENTIONAL.filter(([re]) => re.test(t)).map(([, f]) => f);
  const neg = EXCESS.filter(([re]) => re.test(t)).map(([, f]) => f);
  return { pos, neg };
}

export async function demoAssess({ purchase, history }) {
  await wait(1600);
  const recent = (history || []).filter((h) => daysAgo(h.date) <= 14);
  const items = purchase.items.map((item) => {
    const text = `${item.reflection || ''} ${item.clarification || ''}`.trim();
    const { pos, neg } = score(text);
    const sameCat = recent.filter((h) => h.category === item.category);
    const recentExcess = sameCat.filter((h) => h.verdict === 'excess').length;
    const pattern = recentExcess >= 2;

    if (!text || (text.length < 15 && !pos.length && !neg.length) || (!pos.length && !neg.length && !item.clarification)) {
      return {
        id: item.id,
        verdict: 'unclear',
        explanation: `I'd love a little more context about the ${item.name.toLowerCase()} before deciding.`,
        followUpQuestion: pickQuestion(item),
        factors: ['reason'],
      };
    }
    const negScore = neg.length + (pattern ? 1 : 0);
    if (negScore > pos.length) {
      const why = neg.includes('emotional')
        ? 'It sounds like this was more about how you were feeling than the item itself — totally human.'
        : neg.includes('sale_driven')
          ? 'The sale seems to have done most of the deciding here.'
          : neg.includes('similar_items')
            ? 'It sounds like you already have something similar at home.'
            : 'This one sounds more spur-of-the-moment than planned.';
      const tip = neg.includes('emotional')
        ? 'Next time, a short walk or a cup of tea first might help you check in.'
        : 'Next time, try waiting a day before buying to see if you still want it.';
      return { id: item.id, verdict: 'excess', explanation: `${why} ${pattern ? `You've logged a few similar ${item.category} purchases lately. ` : ''}${tip}`, factors: [...new Set([...neg, ...(pattern ? ['pattern'] : [])])] };
    }
    if (!pos.length && item.clarification) {
      // Clarified but still neutral: give the benefit of the doubt.
      return { id: item.id, verdict: 'intentional', explanation: `Thanks for explaining — that sounds like a considered choice.`, factors: ['reason'] };
    }
    const nice = pos.includes('replacement')
      ? 'Replacing something that wore out is a thoughtful reason to buy.'
      : pos.includes('planned')
        ? 'Planning and saving for this shows real intention.'
        : pos.includes('gift')
          ? 'Buying for someone you care about is a lovely, intentional choice.'
          : pos.includes('intended_use')
            ? 'You have a clear use in mind — that makes it meaningful.'
            : 'This sounds like it meets a real need.';
    return { id: item.id, verdict: 'intentional', explanation: nice, factors: [...new Set(pos)] };
  });
  const good = items.filter((i) => i.verdict === 'intentional').length;
  const overallMessage = good === items.length
    ? 'Lovely — every item here had a clear reason behind it.'
    : good > 0
      ? 'A good mix — noticing the difference is what mindful spending is all about.'
      : 'Thanks for reflecting honestly — that’s the most important step.';
  return { demo: true, items, overallMessage };
}

function pickQuestion(item) {
  const qs = {
    clothing: `Is the ${item.name.toLowerCase()} replacing something, or adding to what you already have?`,
    food: 'Was this a planned meal, or more of a spur-of-the-moment treat?',
    electronics: 'Did you plan this purchase, and what will you use it for?',
  };
  return qs[item.category] || 'Was this something you planned to buy, or more of a spur-of-the-moment pick?';
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const daysAgo = (d) => (Date.now() - new Date(d).getTime()) / 86400000;
