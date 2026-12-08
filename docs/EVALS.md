# Want vs need: test results

The test set (`tools/evals/cases.mjs`) gives the AI the same kinds of purchases from different people and checks
the verdict against what a fair, kind friend would say. Run it after changing the AI instructions
(`server/prompts.mjs`): `node --env-file=.env tools/run-evals.mjs`.

## 7 Dec 2026 · claude-sonnet-5-5 · 11 / 11 as expected

| Person | Item | Verdict | What Mimo said (short) |
|---|---|---|---|
| Sale shopper, working on sales | Ribbed tank top (“on sale… I wanted it”) | excess ✓ | Thanks them for the honesty; the sale pulled them in; try waiting a day |
| Sale shopper, working on sales | Winter boots (old ones have a hole) | intentional ✓ | A clear replacement |
| Needs the same top | Ribbed tank top (only work top ripped) | intentional ✓ | Real replacement; the sale just made it easier |
| Closet revamp with a plan | Jeans (“piece 3 of my 5”) | intentional ✓ | Inside their own limit, fits their goal |
| Closet revamp that drifted | Another cardigan (“just felt like it”) | excess ✓ | Plan reached at piece 5; second cardigan after a haul video |
| Pokémon collector | 1 booster pack (finishing the set, card 100) | intentional ✓ | Fits what matters to them; “a nice milestone” |
| Pokémon collector | 10 packs (streamer hype) | excess ✓ | Hype did the deciding, past their own plan |
| Stress shopping, working on it | Bubble tea (bad day) | excess ✓ | “Very human”; a short pause next time |
| Stress shopping, working on it | Groceries for meal prep | intentional ✓ | Planned routine |
| Not enough to go on | Phone case (“idk”) | unclear ✓ | Asks: replacing a broken one, or an extra? |
| Taught Mimo before (candles = ritual) | Lavender candle (“another one”) | intentional ✓ | Used the remembered note: a ritual, a replacement |
