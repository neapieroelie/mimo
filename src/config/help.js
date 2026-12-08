/**
 * HELP TEXT — the "?" panel and the Settings pages (How to play, What is Mimo).
 * Plain text, edit freely. In `steps`, **bold** marks a control.
 */

export const WHAT_IS_MIMO = {
  title: 'What is Mimo?',
  lead: 'Mimo (Mindful Moments) is a cozy room game about the things you buy.',
  body: [
    'Every receipt you log becomes a small moment to pause and ask: did I really need this?',
    'Purchases you made on purpose earn mindful points. Points level you up, open new rooms of your house and unlock furniture to make them yours.',
    'Impulse buys show up as clutter: shopping bags, takeaway boxes, piles of clothes. Your room gets messy, your capybara gets sad, and tidying up costs points.',
    'It isn’t about never spending. It’s about noticing why you spend, so there’s room for what matters.',
  ],
  tagline: 'make room for what matters',
};

export const HOW_TO_PLAY = [
  { title: 'Log a receipt', text: 'Open your **journal** (bottom of the screen) and choose **Log a receipt**. Take a photo, upload one, or type it in. Check the items look right.' },
  { title: 'Say why you bought it', text: 'For each item, write (or say) why you got it. “My shoes were broken” is different from “I was bored”.' },
  { title: 'See what Mimo thinks', text: 'Each item is **Intentional**, **Excess** or needs a bit more context. Not quite right? Explain more before you apply it.' },
  { title: 'Grow your home', text: 'Intentional buys give points. Points level you up: every level opens a room and a set of furniture in the **catalogue**.' },
  { title: 'Keep it tidy', text: 'Excess buys drop clutter in your room. Tap it to tidy it away with your points, or leave it and live with the mess.' },
  { title: 'Make it yours', text: 'Place, move and turn furniture, dress your character, and walk around your house with your capybara.' },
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
      'Tap **journal** at the bottom of the screen (or press **J**). It opens on the **Contents** page.',
      '**Write a page** for free writing: pick a mood, use one of the prompts if you like, then **Save page**. You can also speak instead of typing.',
      '**My pages** keeps everything you wrote: read, edit or delete a page. **Past receipts** has your receipts and reflections.',
      'The coloured tabs on the edge of the notebook jump between sections. A receipt you’re halfway through waits for you.',
    ],
  },
  {
    q: 'How do I move my character?',
    a: [
      '**Tap or click the floor** to walk there. Your character finds a way around the furniture.',
      'On a keyboard: **WASD** or the **arrow keys** to walk, **Space** to jump.',
      'Walk into a **door** (or tap it) to go to the next room. The **house map** at the top left takes you to any open room.',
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
      'Bounce on the bed, sit on the sofa, watch TV, play a record, switch lamps off, run the bath…',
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
    q: 'What’s the to-do list?',
    a: [
      'Three little chores at a time, done with things you already have: feed the capybara, make the bed, water the plant, wash the dishes…',
      'Click one and your character goes and does it, or do it yourself: click the capybara to feed it, or select the bed and press **Make the bed**. Chores in another room show its name; clicking one walks you there.',
      'Each list has a timer (it only runs while you’re playing). When a chore turns **yellow**, it’s almost due.',
      'Forget one and there are consequences: you lose points, and sometimes worse. No clean dishes means you order takeout (pretend money spent and a pizza box on the floor). A hungry capybara raids your snacks and gets sad. Plants wilt. Mess costs points to tidy up.',
      'You can still do a forgotten chore late for +1, which also cheers the capybara up and perks the plant back up. Finish all three on time for a bonus.',
    ],
  },
  {
    q: 'What are the things with a ? above them?',
    a: [
      'Things you own but don’t really use. Click one to decide: **keep**, **donate**, **sell** (money goes in your savings jar), **fix** or **recycle**. There’s no wrong answer.',
      'Parcels (with a 📦 above them) are things you bought from a temptation. You can keep them, return them for a full refund, donate or sell them.',
    ],
  },
  {
    q: 'Why does my phone keep buzzing?',
    a: [
      'Temptations: pretend sales, drops and hauls, like the ones on your real phone. **Buy it**, put it on your **wishlist** (Mimo asks you again after a short wait) or choose **Not today**. Ignoring the notification is fine too.',
      'After you decide, Mimo names the sales trick it used (fake countdowns, “only 2 left”, buy now pay later…) so you can spot it in real life.',
      'It’s all pretend money. Click your **savings jar** (top left) to see your wishlist and to make temptations come more often, less often or not at all.',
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
    [['J'], 'Journal'],
    [['C'], 'Catalogue'],
    [['?'], 'This help'],
    [['Esc'], 'Close a panel · pause the game'],
  ] },
];
