/**
 * CHARACTER LOOK — skin tones, hair, faces and extras the player can choose.
 * The team's avatar is untouched: skin and hair are recoloured in a shader, extra
 * hair styles and accessories are built in code (src/scene/look.js).
 */
export const SKIN_TONES = [
  { id: 'porcelain', name: 'Porcelain', color: '#F5DBCA' }, // the original
  { id: 'light', name: 'Light', color: '#EDC9AE' },
  { id: 'warm', name: 'Warm beige', color: '#DDB08C' },
  { id: 'golden', name: 'Golden', color: '#C9925F' },
  { id: 'tan', name: 'Tan', color: '#AD7349' },
  { id: 'brown', name: 'Brown', color: '#8A5636' },
  { id: 'deep', name: 'Deep brown', color: '#67402A' },
  { id: 'rich', name: 'Rich ebony', color: '#4A2E20' },
];

export const HAIR_STYLES = [
  { id: 'short', name: 'Short (original)' },
  { id: 'bob', name: 'Bob' },
  { id: 'long', name: 'Long' },
  { id: 'ponytail', name: 'Ponytail' },
  { id: 'buns', name: 'Space buns' },
  { id: 'curls', name: 'Curls' },
  { id: 'braids', name: 'Braids' },
  { id: 'bald', name: 'Shaved' },
];

export const HAIR_COLORS = [
  { id: 'black', name: 'Black', color: '#1F1A17' },
  { id: 'dark', name: 'Dark brown', color: '#523F34' }, // the original
  { id: 'brown', name: 'Brown', color: '#7A5236' },
  { id: 'auburn', name: 'Auburn', color: '#8E4A30' },
  { id: 'blonde', name: 'Blonde', color: '#D9B57A' },
  { id: 'grey', name: 'Silver', color: '#BDB8B2' },
  { id: 'rose', name: 'Rose', color: '#D6A2A8' },
  { id: 'lilac', name: 'Lilac', color: '#A99BC0' },
];

/** Resting faces (morph targets on the avatar's Face). The room's mood still shows through when it gets messy. */
export const FACES = [
  { id: 'calm', name: 'Calm', morphs: {} },
  { id: 'smiley', name: 'Smiley', morphs: { happy: 0.75 } },
  { id: 'cheeky', name: 'Cheeky', morphs: { pout: 0.55, happy: 0.2 } },
  { id: 'curious', name: 'Curious', morphs: { surprised: 0.45 } },
  { id: 'sleepy', name: 'Sleepy', morphs: { blink: 0.55, happy: 0.25 } },
];

export const DEFAULT_LOOK = { skin: 'porcelain', hair: 'short', hairColor: 'dark', face: 'smiley', glasses: false, freckles: false, blush: true };

export const lookColor = (list, id, fallback) => (list.find((x) => x.id === id) || list.find((x) => x.id === fallback)).color;
