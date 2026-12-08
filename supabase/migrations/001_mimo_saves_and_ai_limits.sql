-- Mimo: cloud saves + AI usage limits.
-- Run once in the Supabase SQL editor (or via the Supabase connector).

-- ── Saves: one row per player ───────────────────────────────────────────────
-- `data` is the game's save exactly as the browser stores it ({ state, version }).
-- It includes the player's purchase history and reflections, so only the
-- player can read or write their own row (row-level security below).
create table if not exists public.saves (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  data       jsonb       not null,
  version    integer     not null default 0,
  updated_at timestamptz not null default now()
);

alter table public.saves enable row level security;

drop policy if exists "saves: read own"   on public.saves;
drop policy if exists "saves: insert own" on public.saves;
drop policy if exists "saves: update own" on public.saves;
drop policy if exists "saves: delete own" on public.saves;
create policy "saves: read own"   on public.saves for select to authenticated using ((select auth.uid()) = user_id);
create policy "saves: insert own" on public.saves for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "saves: update own" on public.saves for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "saves: delete own" on public.saves for delete to authenticated using ((select auth.uid()) = user_id);

-- ── AI usage: counted per player per day (only the server can touch this) ───
create table if not exists public.ai_usage (
  user_id uuid    not null references auth.users (id) on delete cascade,
  day     date    not null default current_date,
  count   integer not null default 0,
  primary key (user_id, day)
);
alter table public.ai_usage enable row level security; -- no policies: players can't read or change it

-- Count one AI call for the signed-in player (taken from their sign-in token,
-- never from an argument). Refuses past their daily limit or everyone's.
-- Players can call it, but it only ever counts against themselves, and the
-- limits passed in are capped (50 per player, 5000 overall).
create or replace function public.use_ai(p_limit integer, p_global integer)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  me    uuid := auth.uid();
  lim   integer := least(greatest(coalesce(p_limit, 0), 0), 50);
  glob  integer := least(greatest(coalesce(p_global, 0), 0), 5000);
  mine  integer;
  total integer;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  select coalesce(sum(count), 0) into total from public.ai_usage where day = current_date;
  if total >= glob then
    return json_build_object('ok', false, 'reason', 'global');
  end if;
  insert into public.ai_usage (user_id, day, count) values (me, current_date, 1)
    on conflict (user_id, day) do update set count = public.ai_usage.count + 1
    returning count into mine;
  if mine > lim then
    update public.ai_usage set count = count - 1 where user_id = me and day = current_date;
    return json_build_object('ok', false, 'reason', 'player');
  end if;
  return json_build_object('ok', true, 'used', mine, 'limit', lim);
end;
$$;

revoke all on function public.use_ai(integer, integer) from public, anon;
grant execute on function public.use_ai(integer, integer) to authenticated;
