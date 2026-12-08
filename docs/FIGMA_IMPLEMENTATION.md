# Figma → code map

Source: Angel's Figma file **"mockup"**, page **Design** (node 34:49).
Variables, type styles, the 10 vector assets and component layouts were read through the Figma API.
Vectors were exported as SVG (coordinates rounded to 2 decimals). Nothing was redrawn.

## Tokens (`src/styles/tokens.css`)

| Figma variable | Value | Used for |
|---|---|---|
| Primitives/Oat Milk | #F7F2EB | receipt menus, paper, wells |
| Primitives/Porcelain | #FFFDF8 | notebook and shop pages, cards, button rings |
| Primitives/Warm Linen | #DED5C5 | app and 3D background, shop item tiles |
| Primitives/Warm Cocoa · Semantic/Text/Secondary | #75695C | notebook and shop covers, secondary text |
| Primitives/Dark Cocoa · Semantic/Text/Primary | #51483F | body text, dashed rules |
| Rose Milk / Honey Butter / Soft Sage / Morning Mist / Lilac Haze | brief palette | tab markers (in that order), states |
| Start Button :hover fill | #7F8C94 | button hover |

Type scale ("Type hierarchy"): Display 48, H1 32, H2 24, H3 20 (Fredoka Medium); Body L 18, Default 16, Small 14 (Figtree Regular); Button L 18, Default 16 (Figtree SemiBold); Label 14; Caption 12 (Figtree Medium); Numbers/XP 20 (Fredoka Medium).

## Components

| Figma | Node | Code |
|---|---|---|
| mimo-logo (full lockup) | team file `mimo-logo.svg` | `src/assets/brand/mimo-logo.svg` → `<Logo>` in `src/ui/brand/Brand.jsx` (HUD, loading screen) |
| mimo-logo (mark only) | 74:359, 78:733 | `src/assets/brand/mimo-mark.svg` (receipt footers, favicon) |
| menu-2.5 (start menu) | 78:805 | `src/ui/Menus.jsx` → `StartMain` (receipt card, 313 px) |
| settingsMenu | 78:990 | `Menus.jsx` → `SettingsMain` (gear button in the HUD opens it) |
| menu-options (default / :hover) | 78:873 | `<MenuRow>`: hover = SemiBold, Dark Cocoa, underline |
| Sound Slider | 94:1193 | `SoundRow` (mute/volume icons 90:1149, 90:1146) |
| Start Button (default / :hover) | 70:208 | `.btn-big`, and the ring/pill style of every `.btn` |
| Bool modal (4 variants) | 120:1403 | `<Notebook>` → Journal; finished steps' tabs flip to the left edge, as in Variant 2–4 |
| Recpt Bool screen | 118:1324 | Journal step 1: "Upload receipt" left page, Morning Mist scan circle right page |
| shop modal | 120:1515 (+ 152:4xx, 163:17xx) | `<ShopCard>` → Catalogue: 146 px Warm Linen tiles (r 26), lowercase Fredoka 16.5 names, dashed 4/4 Dark Cocoa grid rules |
| ReceiptButton | 163:1724 | HUD "receipts" button (opens Journal); label set live in Figtree |
| cart icon | 115:1320 | HUD "catalogue" button and Catalogue title |
| Closebtn | 204:1762 | notebook and shop close |
| gear (Subtract) | 120:1615 | SETTINGS row and HUD settings button |
| barcode_code128 | 78:697 | receipt footers |
| Start Page screen | 73:276 | shown over the live room at launch (see below) |

## Where the code differs from Figma, and why

1. **Button text colour.** Oat Milk on Morning Mist is 1.6:1 contrast. The prototype uses Dark Cocoa (4.9:1), with Porcelain on the hover slate. *(Checklist B11)*
2. **Start menu.** The brief says the game opens straight into the room. The room loads behind the menu, and START GAME dismisses it. Turn it off with `SHOW_START_MENU` in `src/config/ui.js`. *(G12)*
3. **QUIT GAME** can't close a browser tab. On the start menu it says the room is saved; in settings it goes back to the start menu.
4. **"Upload Recept"** is built as "Upload receipt". *(B13)*
5. **Tab meanings** are my mapping; the Figma tabs have no labels. They have tooltips and screen-reader labels. *(B12)*
6. **Colour swatches** under shop items are left out: no colour-variant models exist yet. *(E10)*
7. **Additions in the same visual language (please review):**
   - the CREDITS receipt;
   - the level-up shown as a "LEVEL UP" receipt;
   - the torn-paper bottom edge on receipt cards;
   - the HUD layout: receipts and catalogue buttons at the bottom, gear top right;
   - inner Journal pages and a Levels tab in the Catalogue.

   None of these has a mockup. *(B4)*
8. **Mobile:** the notebook collapses to one page with the tabs on the right edge.
9. **Still Lucide icons:** mic, camera, upload, pencil, trash, plus, rotate, move, put away, lock, leaf, verdict icons. *(B2)*
