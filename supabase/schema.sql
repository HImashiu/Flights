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

-- Ticket files (src/app/wallet.js): photos and PDF pages of tickets, one row each, already encrypted on the phone with a key that never
-- comes here. Without this table the tickets' codes still travel (they are in the trip); a file stays on the phone that added it.
create table if not exists public.trip_files (
  id text primary key check (id ~ '^f[a-z0-9]{8,40}$'),
  trip text not null,
  data text not null check (length(data) between 20 and 500000),
  at timestamptz not null default now()
);
-- the public key can write here, so there is a ceiling: 300 files of at most half a megabyte
create or replace function public.trip_files_cap() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.trip_files) >= 300 then raise exception 'too many files'; end if;
  return new;
end $$;
revoke execute on function public.trip_files_cap() from public, anon, authenticated;
drop trigger if exists trip_files_cap on public.trip_files;
create trigger trip_files_cap before insert on public.trip_files for each row execute function public.trip_files_cap();
alter table public.trip_files enable row level security;
drop policy if exists "file read" on public.trip_files;
drop policy if exists "file write" on public.trip_files;
drop policy if exists "file delete" on public.trip_files;
create policy "file read"   on public.trip_files for select to anon, authenticated using (trip = 'china-japan-2027');
create policy "file write"  on public.trip_files for insert to anon, authenticated with check (trip = 'china-japan-2027');
create policy "file delete" on public.trip_files for delete to anon, authenticated using (trip = 'china-japan-2027');
grant select, insert, delete on public.trip_files to anon, authenticated;
