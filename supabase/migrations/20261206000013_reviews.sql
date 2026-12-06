-- Student reviews: a star rating (1–5) and an optional short review, asked once per device in a pop-up.
-- New reviews wait for an admin (Admin → Reviews). Approved ones show on the website as "StudyBuddy learner".
-- Safe to run more than once.

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  rating smallint not null check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 600),
  name text not null default '' check (char_length(name) <= 60),
  -- The signed-in student who wrote it, if any (admins only; never shown on the website).
  user_id uuid references auth.users (id) on delete set null,
  -- The browser's anonymous visitor id: one review per device.
  device_id text check (char_length(device_id) <= 64),
  status text not null default 'pending' check (status in ('pending', 'approved', 'hidden')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create unique index if not exists reviews_one_per_device on public.reviews (device_id) where device_id is not null;
create index if not exists reviews_status_created on public.reviews (status, created_at desc);

alter table public.reviews enable row level security;

-- Only admins read and change the table directly. Students send reviews through submit_review(), and the
-- website reads approved reviews through public_reviews(), which leaves out who wrote them.
drop policy if exists reviews_admin_read on public.reviews;
create policy reviews_admin_read on public.reviews for select to authenticated using (public.is_admin());
drop policy if exists reviews_admin_update on public.reviews;
create policy reviews_admin_update on public.reviews for update to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists reviews_admin_delete on public.reviews;
create policy reviews_admin_delete on public.reviews for delete to authenticated using (public.is_admin());

-- Sends a review. One per device; at most 60 new reviews an hour across the website (stops floods).
create or replace function public.submit_review(p_rating int, p_comment text, p_name text, p_device text)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_comment text := left(btrim(coalesce(p_comment, '')), 600);
  v_name text := left(btrim(coalesce(p_name, '')), 60);
  v_device text := nullif(left(btrim(coalesce(p_device, '')), 64), '');
begin
  if p_rating is null or p_rating < 1 or p_rating > 5 then
    raise exception 'Choose 1 to 5 stars.';
  end if;
  if v_device is not null and exists (select 1 from public.reviews where device_id = v_device) then
    return 'already';
  end if;
  if (select count(*) from public.reviews where created_at > now() - interval '1 hour') >= 60 then
    raise exception 'Too many reviews right now. Please try again later.';
  end if;
  insert into public.reviews (rating, comment, name, user_id, device_id)
  values (p_rating, v_comment, v_name, auth.uid(), v_device);
  return 'ok';
end;
$$;

revoke all on function public.submit_review(int, text, text, text) from public;
grant execute on function public.submit_review(int, text, text, text) to anon, authenticated;

-- Approved reviews for the website: the average, how many, and the newest ones that have words.
create or replace function public.public_reviews(p_limit int default 60)
returns json
language sql
stable
security definer
set search_path = public
as $$
  select json_build_object(
    'count', (select count(*) from public.reviews where status = 'approved'),
    'average', (select round(avg(rating)::numeric, 1) from public.reviews where status = 'approved'),
    'reviews', coalesce((
      select json_agg(r order by r.created_at desc)
      from (
        select id, rating, comment, name, created_at
        from public.reviews
        where status = 'approved' and comment <> ''
        order by created_at desc
        limit least(greatest(coalesce(p_limit, 60), 1), 200)
      ) r
    ), '[]'::json)
  );
$$;

revoke all on function public.public_reviews(int) from public;
grant execute on function public.public_reviews(int) to anon, authenticated;
