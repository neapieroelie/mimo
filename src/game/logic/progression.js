// Pure progression rules. No React, no storage — easy to test and tune.
import { ROOMS } from '../../config/rooms.js';
import { LEVELS, POINTS, CLEANING } from '../../config/progression.js';
import { clutterById } from '../../config/assets.js';

export function levelForPoints(lifetimePoints, levels = LEVELS) {
  let current = levels[0];
  for (const l of levels) if (lifetimePoints >= l.threshold) current = l;
  return current.level;
}

export function levelInfo(lifetimePoints, levels = LEVELS) {
  const level = levelForPoints(lifetimePoints, levels);
  const idx = levels.findIndex((l) => l.level === level);
  const cur = levels[idx];
  const next = levels[idx + 1] || null;
  const into = lifetimePoints - cur.threshold;
  const span = next ? next.threshold - cur.threshold : 0;
  return {
    level,
    isMax: !next,
    nextThreshold: next?.threshold ?? null,
    pointsIntoLevel: into,
    pointsForLevel: span,
    progress: next ? Math.min(1, into / span) : 1,
    toNext: next ? next.threshold - lifetimePoints : 0,
  };
}

/** Everything unlocked at or below the given level. */
/** The room basics a level brings (the furniture its room comes with). */
export function basicsFor(l) {
  const room = ROOMS.find((r) => r.id === l.room);
  return [...new Set((room?.basics || []).map((b) => b.itemId))];
}

export function unlockedAt(level, levels = LEVELS) {
  const furniture = new Set();
  const clothing = new Set();
  for (const l of levels) {
    if (l.level <= level) {
      l.unlocks.forEach((id) => furniture.add(id));
      basicsFor(l).forEach((id) => furniture.add(id));
      (l.clothing || []).forEach((id) => clothing.add(id));
    }
  }
  return { furniture, clothing };
}

export function requiredLevel(id, levels = LEVELS) {
  for (const l of levels) if (l.unlocks.includes(id) || basicsFor(l).includes(id) || (l.clothing || []).includes(id)) return l.level;
  return null;
}

/** Levels crossed when going from `before` to `after` lifetime points. */
export function levelsGained(before, after, levels = LEVELS) {
  const a = levelForPoints(before, levels);
  const b = levelForPoints(after, levels);
  return levels.filter((l) => l.level > a && l.level <= b);
}

/** Points for a finished assessment. `verdicts` = [{verdict}] */
export function pointsForAssessment(verdicts, { reflected = true } = {}, points = POINTS) {
  const intentional = verdicts.filter((v) => v.verdict === 'intentional').length;
  const excess = verdicts.filter((v) => v.verdict === 'excess').length;
  const base = intentional * points.perIntentionalItem + excess * points.perExcessItem;
  // the bonus is for reflecting honestly, whatever the verdicts
  const bonus = reflected && intentional + excess > 0 ? points.reflectionBonus : 0;
  return { base, bonus, total: base + bonus, intentional, excess, noticed: excess * points.perExcessItem };
}

export function cleaningCost(clutterInstances, { all = false } = {}, cleaning = CLEANING) {
  const raw = clutterInstances.reduce((sum, c) => {
    const size = clutterById[c.assetId]?.size || 'small';
    return sum + (cleaning.costBySize[size] ?? cleaning.costBySize.small);
  }, 0);
  if (!all || clutterInstances.length < 2) return raw;
  return Math.max(1, Math.round(raw * (1 - cleaning.cleanAllDiscount)));
}
