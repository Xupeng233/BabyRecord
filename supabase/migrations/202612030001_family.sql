begin;
alter table public.entries add column if not exists milestone text;
alter table public.entries add column if not exists recorded_by text;

create table if not exists public.baby_members (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  member_id uuid not null references auth.users(id) on delete cascade,
  nickname text not null check (length(trim(nickname)) between 1 and 32),
  primary key (owner_id, member_id),
  check (owner_id <> member_id)
);
alter table public.baby_members enable row level security;
revoke all on public.baby_members from anon, authenticated;
grant select, insert, delete on public.baby_members to authenticated;
drop policy if exists manage_own_members on public.baby_members;
create policy manage_own_members on public.baby_members for all to authenticated
using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create or replace function public.shared_babies()
returns table(owner_id uuid, baby_name text, birth_date date)
language sql stable security definer set search_path = '' as $$
  select m.owner_id, coalesce(p.baby_name, '')::text, s.birth_date::date
  from public.baby_members m join public.settings s on s.user_id = m.owner_id
  left join public.profiles p on p.user_id = m.owner_id
  where m.member_id = auth.uid()
$$;

create or replace function public.shared_records(baby uuid)
returns setof jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', e.id, 'date', e.date, 'height', e.height,
    'weight', e.weight, 'photos', e.photo_urls, 'author', e.recorded_by, 'milestone', e.milestone)
  from public.entries e join public.baby_members m on m.owner_id = e.user_id
  where m.member_id = auth.uid() and e.user_id = baby order by e.date desc
$$;

create or replace function public.add_shared_record(baby uuid, measured date, cm numeric, kg numeric, photos jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  author text;
  born date;
  payload public.entries;
begin
  select m.nickname, s.birth_date::date into author, born
  from public.baby_members m join public.settings s on s.user_id = m.owner_id
  where m.member_id = auth.uid() and m.owner_id = baby for share of m;
  if author is null or born is null or measured is null or measured < born
    or cm is null or kg is null or cm <= 0 or kg <= 0
    or photos is null or jsonb_typeof(photos) <> 'array' then
    raise exception 'Invalid shared record or membership';
  end if;
  payload := jsonb_populate_record(null::public.entries, jsonb_build_object('photo_urls', photos));
  insert into public.entries(user_id, date, days_old, height, weight, photo_urls, recorded_by)
  values (baby, measured, measured - born, cm, kg, payload.photo_urls, author);
end;
$$;
revoke all on function public.shared_babies(), public.shared_records(uuid),
  public.add_shared_record(uuid,date,numeric,numeric,jsonb) from public, anon;
grant execute on function public.shared_babies(), public.shared_records(uuid),
  public.add_shared_record(uuid,date,numeric,numeric,jsonb) to authenticated;
notify pgrst, 'reload schema';
commit;
