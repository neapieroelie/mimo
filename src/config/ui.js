// UI-level switches. Change freely.

/**
 * Angel's Figma has a receipt-style start menu ("Start Page"), while the brief
 * says the game should open straight into the room. Compromise: the room
 * loads and shows behind the start menu; START GAME just dismisses it.
 * Set to false to skip the menu entirely.
 */
export const SHOW_START_MENU = true;

/** Shown in CREDITS (start menu and in-game settings). Roles from the brief. */
export const CREDITS = [
  { name: 'Angel', role: 'Branding, UI/UX design, game flows, interface components' },
  { name: 'Ava', role: '3D modelling: environments, furniture, characters, game assets' },
  { name: 'Yoon', role: '3D modelling: environments, furniture, characters, game assets' },
  { name: 'Nea', role: 'AI-assisted development, asset integration, implementation, testing' },
];
