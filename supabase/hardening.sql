-- Optional extra protection for the public ranking. Run once in the Supabase
-- SQL Editor, after schema.sql. Safe to run again.
--
-- Anyone can call the public endpoints directly, so a script could flood the
-- table. These limits keep the damage small on a free plan:
--   * at most 20 new scores per minute across all players,
--   * at most 3000 scores per day,
--   * counters stop at one billion.

create or replace function public.scores_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (select count(*) from public.scores where created_at > now() - interval '1 minute') >= 20 then
    raise exception 'Too many scores right now. Try again in a minute.';
  end if;
  if (select count(*) from public.scores where day = (now() at time zone 'utc')::date) >= 3000 then
    raise exception 'The ranking is full for today.';
  end if;
  return new;
end;
$$;

drop trigger if exists scores_limit on public.scores;
create trigger scores_limit before insert on public.scores
  for each row execute function public.scores_limit();

create index if not exists scores_created_at on public.scores (created_at);

create or replace function public.bump(k text)
returns bigint
language sql
security definer
set search_path = public
as $$
  update public.counters set n = n + 1
  where key = k and k in ('visits', 'games') and n < 1000000000
  returning n;
$$;
revoke all on function public.bump(text) from public;
grant execute on function public.bump(text) to anon, authenticated;

-- Housekeeping you can run by hand now and then: drop scores older than 90 days.
-- delete from public.scores where day < (now() at time zone 'utc')::date - 90;
