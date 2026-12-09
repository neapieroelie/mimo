/**
 * HELP TEXT — the "?" panel and the Settings pages (How to play, What is Mimo).
 * Plain text, edit freely. In `steps`, **bold** marks a control.
 */

export const WHAT_IS_MIMO = {
  title: 'What is Mimo?',
  lead: 'Mimo (Mindful Moments) is a cozy room game about the things you buy.',
  body: [
    'Every receipt you log becomes a small moment to pause and ask: did I really need this?',
    'Purchases you made on purpose earn XP. XP levels you up and unlocks furniture for your room.',
    'Impulse buys show up as clutter: shopping bags, takeaway boxes, piles of clothes. Your room gets messy, your capybara gets sad, and cleaning up costs the XP you’ve earned this level.',
    'It isn’t about never spending. It’s about noticing why you spend, so there’s room for what matters.',
  ],
  tagline: 'make room for what matters',
};

export const HOW_TO_PLAY = [
  { title: 'Scan a receipt', text: 'Tap **scan receipt** on the right (or press **R**). Take a photo, upload one, type it in, or try the sample. Check the items look right.' },
  { title: 'Say why you bought it', text: 'For each item, write (or say) why you got it. “My shoes were broken” is different from “I was bored”.' },
  { title: 'Get feedback', text: 'Mimo says if each item was **Intentional** or **Unintentional**. Not quite right? Explain more before you apply it.' },
  { title: 'Earn XP', text: 'Intentional buys earn XP. Watch the bar at the top left: fill it to level up and unlock furniture in the **catalogue**.' },
  { title: 'Clean up', text: 'Unintentional buys make a mess. Tap the **broom** to clean it: it costs the XP you’ve earned this level, but you never drop a level.' },
  { title: 'Earn more', text: 'In your **journal**, write a page (+10 XP, once a day) or set a goal (+10 XP, up to 3 a day).' },
  { title: 'Decorate', text: 'Place, move and turn furniture, dress your character, and hang out with your capybara.' },
];

/** The FAQ in the "?" panel. Each answer is a list of short lines. */
export const FAQ = [
  {
    q: 'How do I play?',
    a: HOW_TO_PLAY.map((s) => `**${s.title}.** ${s.text}`),
  },
  {
    q: 'Where do I write in my journal?',
    a: [
      'Tap **journal** on the right (or press **J**). Receipts have their own button: **scan receipt**.',
      'In the journal, **Record Journal** is free writing: pick a mood, use a prompt if you like, then save. You can also speak instead of typing.',
      'The tabs on the edge: **+** new entry, **receipt** past receipts (date, purchase type, XP), **star** level & XP, **notebook** your pages, **target** goals.',
      'A receipt you’re halfway through waits for you.',
    ],
  },
  {
    q: 'How do I move my character?',
    a: [
      '**Tap or click the floor** to walk there. Your character finds a way around the furniture.',
      'On a keyboard: **WASD** or the **arrow keys** to walk, **Space** to jump.',
    ],
  },
  {
    q: 'How do I move, turn or put away furniture?',
    a: [
      '**Drag** a piece of furniture to move it, and let go to put it down. On a touch screen, tap it first, then drag.',
      '**Click it once** to select it. **Click it again** (or press **R**) to turn it 45°. **Right-click** turns it too.',
      'While you’re holding it: **R** turns 45°, **Q / E** turn 15°, **Esc** puts it back where it was.',
      'Selected: **Delete** puts it away (it stays in your catalogue), **M** picks it up, **Esc** or **Enter** is done.',
      'Chairs tuck under tables and desks. Small things go on any table, shelf or desk top.',
    ],
  },
  {
    q: 'How do I use things?',
    a: [
      'Walk up to something and press **E**, or tap the little bubble that shows up above it.',
      'Or select it and press the pink button in its bar. In the eyes view, just click it.',
      'Bounce on the bed, sit in the armchair, play a record, switch lamps off…',
    ],
  },
  {
    q: 'How do I see through my character’s eyes?',
    a: [
      'Press **V** or the round **eyes** button.',
      '**Drag** to look around, **WASD** to walk where you’re looking, **← →** to turn. On phones, use the joystick.',
      '**V**, **Esc** or the ✕ takes you back to the room.',
    ],
  },
  {
    q: 'How do I play music or my own playlist?',
    a: [
      'Your record player sits on your desk. Walk up to it and press **E** (or select it → **Play a record**).',
      'To choose what it plays: select it → **Choose music**, or **Pause → Music**. Pick Mimo lo-fi, **My songs** (add music files from your computer; they stay on this device) or **Spotify** (paste a playlist link).',
      'Spotify plays full songs if you’re signed in to Spotify in this browser, otherwise 30-second previews. The volume slider is in the pause menu.',
    ],
  },
  {
    q: 'How do I pause or change how I look?',
    a: [
      'Press **Esc** or the pause button (top right). The game stops, your receipt is on the left and you are on the right.',
      'Choose **Customise me** for skin tone, hair, hair colour, face and extras like glasses. Tap the moves under your character to make them wave or dance.',
    ],
  },
  {
    q: 'Is my progress saved?',
    a: [
      'Yes, automatically. Add an email under **Settings → Your save** to keep it if you clear your browser or switch device.',
    ],
  },
];

/** The keyboard directory in the "?" panel. */
export const SHORTCUTS = [
  { group: 'Moving around', keys: [
    [['W', 'A', 'S', 'D'], 'Walk (or the arrow keys)'],
    [['Space'], 'Jump'],
    [['E'], 'Use the thing in front of you'],
    [['V'], 'Eyes view on / off'],
    [['←', '→'], 'Turn your head (eyes view)'],
  ] },
  { group: 'Furniture', keys: [
    [['Drag'], 'Move it'],
    [['Click'], 'Select · click again to turn 45°'],
    [['Right-click'], 'Turn 45°'],
    [['R'], 'Turn 45° (Shift + R: the other way)'],
    [['Q', 'E'], 'Turn 15° while holding it'],
    [['M'], 'Pick up the selected piece'],
    [['Delete'], 'Put the selected piece away'],
    [['Enter'], 'Put it down / done'],
    [['Esc'], 'Cancel / close'],
  ] },
  { group: 'Menus', keys: [
    [['R'], 'Scan a receipt (when nothing is selected)'],
    [['J'], 'Journal'],
    [['C'], 'Catalogue'],
    [['?'], 'This help'],
    [['Esc'], 'Close a panel · pause the game'],
  ] },
];
