/**
 * FINISHES — real-looking materials for the higher catalogue levels.
 * Level 1 is plain, level 2 is the team's soft, cute sets, and from level 3 the
 * pieces get textures: wood grain, linen, knit, wicker, bouclé, velvet, corduroy.
 *
 * item id → a finish for the whole piece ('wood'), or rules that pick parts:
 *   'Fabric': 'velvet'   a team model's material name (MAT_Fabric, MAT_Wood…)
 *   '#d2ae82': 'wood'    a code-built piece's colour (src/scene/kit.js → C)
 *   '*': 'linen'         everything else
 * The textures are drawn in src/scene/textures.js.
 */
const WOOD = { '#d2ae82': 'wood', '#a0805e': 'wood', '#b9946a': 'wood', '#ddbf96': 'wood' };

export const FINISHES = {
  // level 3: cozy textures
  mimo_dresser: { ...WOOD, '#ebdad6': 'wood', '#f2e5e2': 'wood' },
  mimo_bed_bench: { ...WOOD, '#d6b4b0': 'boucle' },
  mimo_pouf: 'knit',
  mimo_bean_bag: 'corduroy',
  set01_checkered_rug: 'linen',
  mimo_hamper: 'wicker',
  mimo_floor_mirror: WOOD,
  mimo_wall_shelf: WOOD,
  // level 4: lounge & music
  set01_bean_couch: { Fabric: 'velvet' },
  set03_console_table: { Wood: 'wood', Fabric: 'linen' },
  set03_tripod_side_table: { Wood: 'wood' },
  mimo_low_bookcase: WOOD,
  basic_bookshelf: WOOD,
  // level 5: dream bedroom
  mimo_canopy_bed: { ...WOOD, '#ded5c5': 'linen', '#fffdf8': 'linen', '#efe6da': 'boucle', '#f7f2eb': 'boucle', '#d6b4b0': 'velvet', '#b6c1a8': 'knit' },
  mimo_clothes_rack: WOOD,
  mimo_jewelry_box: { ...WOOD, '#d6b4b0': 'velvet' },
  mimo_photo_frames: { '#e4d3a5': 'wood' },
};
