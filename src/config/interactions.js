/**
 * INTERACTIONS — the little things you can do with furniture.
 *
 * Tap an item and pick its action in the bar, press E when you're standing near it,
 * or click it in the eyes view. The character walks over first.
 *
 * Points are in the MODEL's own space (metres; origin = centre of the footprint on
 * the floor, front faces +Z), measured from the models with tools/inspect-glb.mjs.
 *
 * kind:
 *   bounce – hop onto it and bounce (beds). top = height of the top.
 *   sit    – sit on it until you move. seats = [x, z] spots, top = seat height.
 *   toggle – on/off, remembered on this device. label = [turn on, turn off].
 *            default: true = starts on (lamps).
 *   pulse  – a one-off moment (splash, flush, run the tap).
 * fx: which effect draws it (src/scene/ItemFx.jsx).
 * always: the effect also runs on its own (bath bubbles).
 */
const lamp = (label = ['Turn on the lamp', 'Turn off the lamp']) => ({ kind: 'toggle', fx: 'light', default: true, label });
const seats = (top, ...spots) => ({ kind: 'sit', label: 'Sit down', top, seats: spots });

export const INTERACTIONS = {
  // ── bounce ──
  set02_fluffy_bed: { kind: 'bounce', label: 'Jump on the bed', top: 0.62, spot: [0, 0.15] },
  basic_bed: { kind: 'bounce', label: 'Jump on the bed', top: 0.47, spot: [0, 0.15] },
  mimo_canopy_bed: { kind: 'bounce', label: 'Jump on the bed', top: 0.64, spot: [0, 0.2] },

  // ── sit ──
  basic_sofa: seats(0.54, [-0.42, 0.14], [0.42, 0.14]),
  basic_armchair: seats(0.54, [0, 0.14]),
  basic_chair: seats(0.48, [0, 0.02]),
  set01_bean_couch: seats(0.42, [-0.45, 0.1], [0.45, 0.1]),
  set03_l_couch: seats(0.46, [-0.35, -0.22], [0.35, -0.22]),
  set02_rabbit_chair: seats(0.47, [0, 0.04]),
  basic_dining_chair: seats(0.51, [0, 0.04]),
  basic_office_chair: seats(0.49, [0, 0.04]),

  // ── toggles ──
  basic_tv_stand: { kind: 'toggle', fx: 'tv', label: ['Watch TV', 'Turn off the TV'], channels: true, screen: { at: [0, 0.91, -0.289], size: [1.06, 0.57] } },
  set03_tv: { kind: 'toggle', fx: 'tv', label: ['Watch TV', 'Turn off the TV'], channels: true, screen: { at: [0, 0.5, 0.036], size: [1.03, 0.56] } },
  basic_floor_lamp: lamp(),
  set01_paper_ball_light: lamp(),
  set03_glass_bulb_lamp: lamp(),
  set02_candle: { ...lamp(['Light the candle', 'Blow out the candle']), flame: [0, 0.1, 0] },
  set03_record_player: { kind: 'toggle', fx: 'music', label: ['Play a record', 'Stop the music'], disc: { at: [-0.06, 0.089, 0.01], r: 0.112 } },
  basic_shower: { kind: 'toggle', fx: 'shower', label: ['Turn on the shower', 'Turn off the shower'], head: [-0.3, 1.71, -0.2], floor: 0.09 },
  basic_stove: {
    kind: 'toggle', fx: 'stove', label: ['Start cooking', 'Turn off the stove'],
    burners: [[-0.2, -0.31], [0.2, -0.31], [-0.2, -0.05], [0.2, -0.05]], hob: 0.876, pot: [0.2, 1.02, -0.05],
  },

  // ── one-off moments ──
  basic_bathtub: { kind: 'pulse', fx: 'bath', always: true, label: 'Splash about', water: { y: 0.615, w: 1.5, d: 0.5 } },
  basic_sink: { kind: 'pulse', fx: 'tap', label: 'Wash your hands', spout: [0, 0.885, -0.315], basin: 0.765, secs: 3 },
  basic_kitchen_sink: { kind: 'pulse', fx: 'tap', label: 'Run the tap', spout: [0, 1.07, -0.285], basin: 0.856, secs: 3 },
  basic_toilet: { kind: 'pulse', fx: 'flush', label: 'Flush', water: [0, 0.444, 0.07], r: 0.17 },
  set02_bear_plushie: { kind: 'pulse', fx: 'boop', label: 'Give it a hug', top: 0.27, particle: 'hearts' },
  set02_cat_figurine: { kind: 'pulse', fx: 'boop', label: 'Pat the cat', top: 0.12, particle: 'hearts' },
  set02_potted_plant: { kind: 'pulse', fx: 'boop', label: 'Water the plant', top: 0.2, particle: 'drops' },
  basic_mirror: { kind: 'pulse', fx: 'boop', label: 'Fix your hair', top: -0.05, particle: 'sparkles', still: true },

  // ── the Mimo collection ──
  mimo_bed_bench: seats(0.46, [-0.25, 0], [0.25, 0]),
  mimo_bean_bag: seats(0.4, [0, 0.08]),
  mimo_pouf: seats(0.38, [0, 0]),
  mimo_bar_stool: seats(0.68, [0, 0]),
  mimo_table_lamp: lamp(),
  basic_lamp: lamp(),
  mimo_arc_lamp: lamp(),
  mimo_desk_lamp: lamp(),
  mimo_string_lights: lamp(['Switch on the lights', 'Switch off the lights']),
  mimo_kettle: { kind: 'pulse', fx: 'steam', label: 'Make some tea', top: 0.24 },
  mimo_coffee_machine: { kind: 'pulse', fx: 'steam', label: 'Make a coffee', top: 0.12, front: 0.12 },
  mimo_globe: { kind: 'pulse', fx: 'spin', label: 'Spin the globe', top: 0.35 },
  mimo_alarm_clock: { kind: 'pulse', fx: 'boop', label: 'Snooze', top: 0.16, particle: 'sparkles' },
  mimo_floor_mirror: { kind: 'pulse', fx: 'boop', label: 'Strike a pose', top: 1.2, particle: 'sparkles', still: true },
  mimo_vanity: { kind: 'pulse', fx: 'boop', label: 'Get ready', top: 1.1, particle: 'sparkles', still: true },
};

// every plant can be watered (and sways a little on its own)
const WATER_AT = {
  mimo_monstera: 1.2, mimo_fiddle_leaf: 1.5, mimo_snake_plant: 0.9, mimo_cactus: 0.95, mimo_orchid: 0.45,
  mimo_tulips: 0.45, mimo_succulents: 0.2, mimo_hanging_pothos: -0.15, mimo_herbs: 0.25, mimo_eucalyptus: 0.6,
};
for (const [id, top] of Object.entries(WATER_AT)) INTERACTIONS[id] = { kind: 'pulse', fx: 'boop', label: 'Water the plant', top, particle: 'drops', soft: true };

/** How close (m) you need to be for E to use something. */
export const REACH = 1.25;

export const interactionFor = (itemId) => INTERACTIONS[itemId] || null;

/** The verb shown on the button for an item's current state. */
export function actionLabel(def, on) {
  if (!def) return null;
  if (def.kind === 'toggle') return on ? def.label[1] : def.label[0];
  return def.label;
}
