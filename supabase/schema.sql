-- Live sync for the trip planner. Run once in the Supabase SQL editor of the project you choose.
-- One row holds the whole trip as JSON; the page merges copies item by item, so nothing is lost.
create table if not exists public.trips (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create or replace function public.touch_trip() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists trips_touch on public.trips;
create trigger trips_touch before insert or update on public.trips for each row execute function public.touch_trip();

-- Row level security: only the trip's row is readable and writable with the public (anon) key.
-- Change 'china-japan-2027' if you change SYNC_CFG.trip in src/app/share.js.
alter table public.trips enable row level security;
drop policy if exists "trip read" on public.trips;
drop policy if exists "trip write" on public.trips;
drop policy if exists "trip update" on public.trips;
create policy "trip read"   on public.trips for select to anon, authenticated using (id = 'china-japan-2027');
create policy "trip write"  on public.trips for insert to anon, authenticated with check (id = 'china-japan-2027');
create policy "trip update" on public.trips for update to anon, authenticated using (id = 'china-japan-2027') with check (id = 'china-japan-2027');
grant select, insert, update on public.trips to anon, authenticated;
