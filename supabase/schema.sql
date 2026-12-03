-- DICE or PIGGY? shared ranking and play counter.
-- Run this once in the Supabase dashboard: SQL Editor -> New query -> paste -> Run.
-- It is safe to run again.

-- ---------------------------------------------------------------- scores
create table if not exists public.scores (
  id         bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  day        date not null default ((now() at time zone 'utc')::date),
  name       text not null check (name ~ '^[A-Za-z0-9 _.-]{1,12}$'),
  coins      integer not null check (coins between -40 and 160)   -- 40 picks: worst -40, best 160
);
create index if not exists scores_day_coins on public.scores (day, coins desc, created_at);

alter table public.scores enable row level security;

drop policy if exists "read scores" on public.scores;
create policy "read scores" on public.scores
  for select to anon, authenticated using (true);

drop policy if exists "add a score for today" on public.scores;
create policy "add a score for today" on public.scores
  for insert to anon, authenticated
  with check (day = (now() at time zone 'utc')::date);

-- Visitors may read everything but write only a name and a score; the day and
-- the time are always filled in by the database. No updates, no deletes.
revoke all on public.scores from anon, authenticated;
grant select on public.scores to anon, authenticated;
grant insert (name, coins) on public.scores to anon, authenticated;

-- -------------------------------------------------------------- counters
create table if not exists public.counters (
  key text primary key,
  n   bigint not null default 0
);
insert into public.counters (key) values ('visits'), ('games') on conflict do nothing;

alter table public.counters enable row level security;

drop policy if exists "read counters" on public.counters;
create policy "read counters" on public.counters
  for select to anon, authenticated using (true);

revoke all on public.counters from anon, authenticated;
grant select on public.counters to anon, authenticated;

-- The only way to change a counter: add one to a known key.
create or replace function public.bump(k text)
returns bigint
language sql
security definer
set search_path = public
as $$
  update public.counters set n = n + 1
  where key = k and k in ('visits', 'games')
  returning n;
$$;
revoke all on function public.bump(text) from public;
grant execute on function public.bump(text) to anon, authenticated;
