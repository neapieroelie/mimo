# Putting Mimo online (GitHub → Vercel, saves in Supabase)

**Live at https://playmimo.vercel.app** · **Current setup (Dec 2026):** GitHub `neapieroelie/mimo` (private) → Vercel project `mimo` (team “Nea's projects”,
deploys on every push to `main`) · Supabase project `mimo` (ref `vtisicrfrquesewyehum`, Canada Central),
migration applied. The steps below are how it was done, for redoing it or for a teammate's copy.

**What runs where**

- **Vercel** hosts the game (the `vite build` output) and runs the AI as server functions (`api/ai/*.js`,
  sharing `server/ai.mjs` with the local Express server). The Anthropic key lives only in Vercel's settings.
- **Supabase** keeps each player's save (`saves` table) and signs players in. Everyone starts as a
  **guest** (anonymous sign-in) and can add an email later. It also counts AI use (`ai_usage` + `use_ai()`)
  so one player, or a shared link, can't run up the bill: `AI_DAILY_LIMIT` checks per player per day,
  `AI_GLOBAL_DAILY_LIMIT` for everyone.
- The game still saves in the browser first; the cloud copy follows a second or two later. Without the
  Supabase settings it simply runs browser-only, as before.

## 1. Supabase (database + sign-in)

1. Create a project at supabase.com (the free plan is enough). Region: closest to your players.
2. **SQL editor** → run `supabase/migrations/001_mimo_saves_and_ai_limits.sql`.
3. **Authentication → Sign In / Providers**: turn on **Allow anonymous sign-ins**. Email is on by default.
4. **Authentication → URL Configuration**: set **Site URL** to your Vercel address (`https://playmimo.vercel.app`) and add it under **Redirect URLs** (also `http://localhost:5173` for local work).
   Email links come back here.
5. **Project Settings → API** (or **API Keys**): copy the **Project URL** and the **anon / publishable** key.
   That's all Mimo needs: the AI functions count use with each player's own sign-in, so the all-access
   `service_role` key is never used anywhere.
6. Optional: anonymous sign-ins can be abused by bots. Supabase lets you turn on CAPTCHA (Authentication →
   Attack Protection) if that ever happens.

## 2. Vercel (the live site)

1. vercel.com → **Add New… → Project** → import the GitHub repo `neapieroelie/mimo`
   (give Vercel access to it when asked). Framework: Vite is detected; `vercel.json` sets the rest.
2. **Environment Variables** (Production and Preview):

   | Name | Value |
   |---|---|
   | `ANTHROPIC_API_KEY` | your Anthropic key |
   | `ANTHROPIC_MODEL` | `claude-sonnet-5-5` |
   | `AI_DAILY_LIMIT` | `20` (AI checks per player per day) |
   | `AI_GLOBAL_DAILY_LIMIT` | `300` (for everyone, per day) |
   | `VITE_SUPABASE_URL` | Supabase Project URL |
   | `VITE_SUPABASE_ANON_KEY` | Supabase anon / publishable key |

3. **Deploy**. Every push to `main` redeploys; other branches get preview links.
4. Back in Supabase, put the final Vercel address in the URL Configuration (step 1.4).

On Vercel the live AI only switches on when **both** the Anthropic key and the Supabase settings are
there (so the daily limits always apply). Without them, the game shows demo mode.

## 3. Check it

- Open the site → **Settings → Your save** should say *Saved to the cloud · Guest*.
- Play a bit, reload: progress is still there. In Supabase → Table editor → `saves` there's one row.
- **Add my email** → open the link → the page says your email. On another browser:
  **Your save → Use my save here** → open the link there → same room.
- Log a receipt: the result says **Live AI**. Supabase → `ai_usage` counts it.

## Costs

- Supabase free plan: 500 MB database, 50,000 monthly active users. A save is a few KB.
- Vercel Hobby: free for personal, non-commercial projects. A team project for school is fine; if Mimo ever
  becomes commercial it needs a Pro plan.
- Known gap: anyone signed in (a guest counts) could spend the shared daily AI allowance by calling the
  counter directly. It can't raise the bill (the caps hold), only use up the day's AI for others. If that
  happens, turn on CAPTCHA for sign-ins in Supabase.
- Anthropic: pay per use. Each receipt read or assessment is one call. The daily limits cap it:
  20 per player and 300 overall per day by default. Set a monthly spend limit in the Anthropic console too.

## Privacy

Saves include each player's purchases and reflections. Row-level security means a player can only read
and write their own save; nobody can read the AI usage table, and `use_ai()` only counts against the
signed-in caller. Receipt photos are sent to
the AI and never stored. If you collect real players' data beyond your team, add a short privacy note
(what's stored, where, and how to delete it: deleting the Supabase user deletes their save).
