// Day and night from the player's own clock (their device's time zone).
// The sky outside the window and the room's light follow the local hour.
// Pure functions (no three.js) so they can be tested in node.

/** Sky colours through the day: [hour, top of the sky, horizon, night amount 0–1]. */
export const SKY_KEYS = [
  [0, '#0E1A33', '#23324F', 1],
  [5, '#17223F', '#34426A', 1],
  [6, '#5F78AE', '#F1AE95', 0.45], // dawn
  [7.5, '#8EC3E6', '#F7E2C6', 0],
  [12, '#7DBBE6', '#DDEFF7', 0],
  [17, '#8ABBE0', '#F4E0C4', 0],
  [19, '#6A7DB4', '#F2A086', 0.3], // sunset
  [20.5, '#2A3560', '#5A4F79', 0.85],
  [22, '#101C38', '#26345A', 1],
  [24, '#0E1A33', '#23324F', 1],
];

const hexToRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
const mix = (a, b, t) => a + (b - a) * t;
const mixRgb = (a, b, t) => a.map((v, i) => mix(v, b[i], t));

/** Local hour as a number (13.5 = 1:30 pm). `?hour=21` in the address bar overrides it (for demos). */
export function localHour(date = new Date()) {
  if (typeof location !== 'undefined') {
    const forced = new URLSearchParams(location.search).get('hour');
    if (forced != null && forced !== '' && !Number.isNaN(Number(forced))) return ((Number(forced) % 24) + 24) % 24;
  }
  return date.getHours() + date.getMinutes() / 60;
}

/** Everything the window and the lights need for an hour of the day. */
export function skyAt(hour) {
  const h = ((hour % 24) + 24) % 24;
  let i = 0;
  while (i < SKY_KEYS.length - 2 && SKY_KEYS[i + 1][0] <= h) i++;
  const [h0, top0, hor0, n0] = SKY_KEYS[i];
  const [h1, top1, hor1, n1] = SKY_KEYS[i + 1];
  const t = h1 === h0 ? 0 : (h - h0) / (h1 - h0);
  const night = mix(n0, n1, t);
  // the sun rises at 6 and sets at 19; the moon takes the other half
  const dayT = (h - 6) / 13;
  const sunUp = dayT >= 0 && dayT <= 1;
  const arc = sunUp ? dayT : (((h + 24 - 19) % 24) / 11);
  return {
    hour: h,
    top: mixRgb(hexToRgb(top0), hexToRgb(top1), t),
    horizon: mixRgb(hexToRgb(hor0), hexToRgb(hor1), t),
    night,
    /** 0 at night, 1 in full day */
    day: 1 - night,
    /** the sun (or moon) across the window: x −1 (left) … 1 (right), y = height above the horizon */
    body: { moon: !sunUp, x: mix(-1, 1, arc), y: Math.sin(Math.PI * arc) },
    /** golden hour: 1 near sunrise and sunset */
    golden: Math.max(0, 1 - Math.min(Math.abs(h - 6.5), Math.abs(h - 18.7)) / 1.2),
  };
}

/** How bright the room's lights are: full in the day, softer (but still playable) at night. */
export function roomLight(sky) {
  return {
    ambient: mix(0.72, 1.1, sky.day),
    sun: mix(0.55, 1.6, sky.day),
    sunColor: sky.night > 0.6 ? '#C9D4F2' : sky.golden > 0.3 ? '#FFD9B0' : '#FFF1DD',
  };
}
