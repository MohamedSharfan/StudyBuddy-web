-- Website visitor analytics: every visit (session) and every page view, for the Admin → Analytics page.
--
-- How it works
--   * The browser sends a "view" when a page opens, a "ping" every 30 seconds while the tab is visible,
--     and a "leave" when the tab is hidden or closed. They go to /api/track, which calls track_visit().
--   * A visitor is one browser (an anonymous id kept on the device). A visit (session) ends after
--     30 minutes without activity. No IP addresses are stored; country/city come from Vercel's geo headers.
--   * Admins' own browsing is not counted.
--   * Only admins can read the data (RLS + admin_* functions).
-- Safe to run more than once.

create table if not exists public.site_sessions (
  id uuid primary key,
  visitor_id uuid not null,
  user_id uuid references auth.users(id) on delete set null,
  started_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  is_open boolean not null default true,
  is_new_visitor boolean not null default true,
  page_count int not null default 0,
  landing_path text not null,
  current_path text not null,
  referrer text,
  referrer_host text,
  source text not null default 'Direct',
  utm_source text,
  utm_campaign text,
  device text,
  browser text,
  os text,
  screen_width int,
  country text,
  region text,
  city text,
  medium text
);

create table if not exists public.site_page_views (
  id uuid primary key,
  session_id uuid not null references public.site_sessions(id) on delete cascade,
  visitor_id uuid not null,
  path text not null,
  title text,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create index if not exists site_sessions_started_idx on public.site_sessions (started_at desc);
create index if not exists site_sessions_last_seen_idx on public.site_sessions (last_seen_at desc);
create index if not exists site_sessions_visitor_idx on public.site_sessions (visitor_id);
create index if not exists site_page_views_created_idx on public.site_page_views (created_at desc);
create index if not exists site_page_views_session_idx on public.site_page_views (session_id, created_at);

alter table public.site_sessions enable row level security;
alter table public.site_page_views enable row level security;

drop policy if exists "admins read sessions" on public.site_sessions;
create policy "admins read sessions" on public.site_sessions for select using (public.is_admin());
drop policy if exists "admins read page views" on public.site_page_views;
create policy "admins read page views" on public.site_page_views for select using (public.is_admin());
-- No insert/update policies: rows are only written through track_visit() below.

-- ───────────────────────── writing ─────────────────────────

create or replace function public.track_visit(
  p_kind text,
  p_session uuid,
  p_visitor uuid,
  p_view uuid,
  p_path text default null,
  p_title text default null,
  p_referrer text default null,
  p_referrer_host text default null,
  p_source text default null,
  p_utm_source text default null,
  p_utm_campaign text default null,
  p_device text default null,
  p_browser text default null,
  p_os text default null,
  p_screen_width int default null,
  p_country text default null,
  p_region text default null,
  p_city text default null,
  p_medium text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_path text := left(coalesce(nullif(trim(p_path), ''), '/'), 300);
  v_session public.site_sessions%rowtype;
  v_inserted int;
begin
  if p_session is null or p_visitor is null or p_view is null then return; end if;
  if auth.uid() is not null and public.is_admin() then return; end if;

  if p_kind = 'view' then
    select * into v_session from public.site_sessions where id = p_session;
    if not found then
      insert into public.site_sessions (
        id, visitor_id, user_id, is_new_visitor, landing_path, current_path, referrer, referrer_host, source,
        utm_source, utm_campaign, device, browser, os, screen_width, country, region, city, medium
      ) values (
        p_session, p_visitor, auth.uid(),
        not exists (select 1 from public.site_sessions s where s.visitor_id = p_visitor),
        v_path, v_path, left(p_referrer, 500), left(p_referrer_host, 120), left(coalesce(nullif(p_source, ''), 'Direct'), 40),
        left(p_utm_source, 80), left(p_utm_campaign, 80), left(p_device, 20), left(p_browser, 40), left(p_os, 40),
        least(greatest(p_screen_width, 0), 10000), left(p_country, 2), left(p_region, 80), left(p_city, 80), left(p_medium, 20)
      ) on conflict (id) do nothing;
    elsif v_session.visitor_id <> p_visitor then
      return;
    end if;

    insert into public.site_page_views (id, session_id, visitor_id, path, title)
    values (p_view, p_session, p_visitor, v_path, left(p_title, 200))
    on conflict (id) do nothing;
    get diagnostics v_inserted = row_count;

    update public.site_sessions
       set last_seen_at = now(), is_open = true, current_path = v_path,
           page_count = page_count + v_inserted,
           user_id = coalesce(user_id, auth.uid()),
           medium = coalesce(left(p_medium, 20), medium)
     where id = p_session;

  elsif p_kind in ('ping', 'leave') then
    -- Ignore pings for visits that already ended (30 minutes without activity).
    update public.site_sessions
       set last_seen_at = now(), is_open = (p_kind = 'ping')
     where id = p_session and visitor_id = p_visitor and last_seen_at > now() - interval '30 minutes';
    if found then
      update public.site_page_views set last_seen_at = now() where id = p_view and session_id = p_session;
    end if;
  end if;
end;
$$;

revoke execute on function public.track_visit(text, uuid, uuid, uuid, text, text, text, text, text, text, text, text, text, text, int, text, text, text, text) from public;
grant execute on function public.track_visit(text, uuid, uuid, uuid, text, text, text, text, text, text, text, text, text, text, int, text, text, text, text) to anon, authenticated;

-- ───────────────────────── reading (admins) ─────────────────────────

-- Who is on the site right now: tab open and seen in the last 75 seconds.
create or replace function public.admin_live_visitors()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  result jsonb;
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  with live as (
    select * from public.site_sessions
    where is_open and last_seen_at > now() - interval '75 seconds'
  )
  select jsonb_build_object(
    'online', (select count(distinct visitor_id) from live),
    'last_30_min', (select count(distinct visitor_id) from public.site_sessions where last_seen_at > now() - interval '30 minutes'),
    'views_30_min', (select count(*) from public.site_page_views where created_at > now() - interval '30 minutes'),
    'today', (select count(distinct visitor_id) from public.site_sessions
              where (last_seen_at at time zone 'Asia/Colombo')::date = (now() at time zone 'Asia/Colombo')::date),
    'pages', coalesce((
      select jsonb_agg(t order by t.visitors desc, t.path) from (
        select current_path as path, count(distinct visitor_id) as visitors from live group by current_path
      ) t
    ), '[]'::jsonb),
    'sessions', coalesce((
      select jsonb_agg(t order by t.started_at desc) from (
        select id, visitor_id, started_at, last_seen_at, is_new_visitor, page_count, landing_path, current_path,
               source, device, browser, os, country, region, city, medium, user_id is not null as signed_in
        from live order by started_at desc limit 100
      ) t
    ), '[]'::jsonb),
    'per_minute', coalesce((
      select jsonb_agg(jsonb_build_object('minute', m, 'views', (
        select count(*) from public.site_page_views v where date_trunc('minute', v.created_at) = m
      )) order by m)
      from generate_series(date_trunc('minute', now()) - interval '29 minutes', date_trunc('minute', now()), interval '1 minute') m
    ), '[]'::jsonb)
  ) into result;
  return result;
end;
$$;

-- Everything for the Analytics page, for the last p_days days (1 = today), in Sri Lanka time.
create or replace function public.admin_analytics(p_days int default 7)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_days int := least(greatest(coalesce(p_days, 7), 1), 365);
  v_today date := (now() at time zone 'Asia/Colombo')::date;
  v_from timestamptz := ((v_today - (v_days - 1))::timestamp at time zone 'Asia/Colombo');
  v_prev_from timestamptz := ((v_today - (2 * v_days - 1))::timestamp at time zone 'Asia/Colombo');
  result jsonb;
begin
  if not public.is_admin() then raise exception 'admins only'; end if;

  with s as (
    select *, greatest(extract(epoch from last_seen_at - started_at), 0)::int as secs
    from public.site_sessions where started_at >= v_from
  ),
  prev as (
    select * from public.site_sessions where started_at >= v_prev_from and started_at < v_from
  ),
  v as (
    select pv.*, greatest(extract(epoch from pv.last_seen_at - pv.created_at), 0)::int as secs
    from public.site_page_views pv where pv.created_at >= v_from
  ),
  first_visits as (
    select visitor_id, min(started_at) as first_at from public.site_sessions group by visitor_id
  )
  select jsonb_build_object(
    'days', v_days,
    'visitors', (select count(distinct visitor_id) from s),
    'sessions', (select count(*) from s),
    'page_views', (select count(*) from v),
    'avg_session_secs', coalesce((select round(avg(secs)) from s), 0),
    'total_secs', coalesce((select sum(secs) from s), 0),
    'bounce_rate', coalesce((select round(100.0 * count(*) filter (where page_count <= 1) / nullif(count(*), 0)) from s), 0),
    'pages_per_session', coalesce((select round(avg(page_count)::numeric, 1) from s), 0),
    'new_visitors', (select count(*) from first_visits where first_at >= v_from),
    -- Visitors who had been to the site before (a visitor can be both new and returning in one period).
    'returning_visitors', (select count(distinct visitor_id) from s where not is_new_visitor),
    'signed_in_visitors', (select count(distinct visitor_id) from s where user_id is not null),
    'prev', jsonb_build_object(
      'visitors', (select count(distinct visitor_id) from prev),
      'sessions', (select count(*) from prev),
      'page_views', (select count(*) from public.site_page_views where created_at >= v_prev_from and created_at < v_from)
    ),
    -- Per day (or per hour when looking at today only).
    'series', case when v_days = 1 then coalesce((
      select jsonb_agg(jsonb_build_object(
        'label', to_char(h, 'HH24:00'),
        'visitors', (select count(distinct visitor_id) from s where date_trunc('hour', s.started_at at time zone 'Asia/Colombo') = h),
        'sessions', (select count(*) from s where date_trunc('hour', s.started_at at time zone 'Asia/Colombo') = h),
        'views', (select count(*) from v where date_trunc('hour', v.created_at at time zone 'Asia/Colombo') = h)
      ) order by h)
      from generate_series(v_today::timestamp, v_today::timestamp + interval '23 hours', interval '1 hour') h
    ), '[]'::jsonb) else coalesce((
      select jsonb_agg(jsonb_build_object(
        'label', to_char(d, 'YYYY-MM-DD'),
        'visitors', (select count(distinct visitor_id) from s where (s.started_at at time zone 'Asia/Colombo')::date = d::date),
        'sessions', (select count(*) from s where (s.started_at at time zone 'Asia/Colombo')::date = d::date),
        'views', (select count(*) from v where (v.created_at at time zone 'Asia/Colombo')::date = d::date)
      ) order by d)
      from generate_series(v_today - (v_days - 1), v_today, interval '1 day') d
    ), '[]'::jsonb) end,
    'hours', coalesce((
      select jsonb_agg(jsonb_build_object('hour', h, 'sessions', (
        select count(*) from s where extract(hour from s.started_at at time zone 'Asia/Colombo') = h
      )) order by h)
      from generate_series(0, 23) h
    ), '[]'::jsonb),
    'weekdays', coalesce((
      select jsonb_agg(jsonb_build_object('dow', d, 'sessions', (
        select count(*) from s where extract(isodow from s.started_at at time zone 'Asia/Colombo') = d
      )) order by d)
      from generate_series(1, 7) d
    ), '[]'::jsonb),
    'top_pages', coalesce((
      select jsonb_agg(t) from (
        select path, count(*) as views, count(distinct visitor_id) as visitors, round(avg(secs)) as avg_secs
        from v group by path order by count(*) desc limit 25
      ) t
    ), '[]'::jsonb),
    'landing_pages', coalesce((
      select jsonb_agg(t) from (
        select landing_path as name, count(*) as count from s group by 1 order by 2 desc limit 10
      ) t
    ), '[]'::jsonb),
    'exit_pages', coalesce((
      select jsonb_agg(t) from (
        select current_path as name, count(*) as count from s group by 1 order by 2 desc limit 10
      ) t
    ), '[]'::jsonb),
    'sources', coalesce((select jsonb_agg(t) from (select source as name, count(*) as count from s group by 1 order by 2 desc limit 12) t), '[]'::jsonb),
    'referrers', coalesce((select jsonb_agg(t) from (select referrer_host as name, count(*) as count from s where referrer_host is not null group by 1 order by 2 desc limit 12) t), '[]'::jsonb),
    'campaigns', coalesce((select jsonb_agg(t) from (select coalesce(utm_campaign, utm_source) as name, count(*) as count from s where utm_source is not null or utm_campaign is not null group by 1 order by 2 desc limit 10) t), '[]'::jsonb),
    'devices', coalesce((select jsonb_agg(t) from (select coalesce(device, 'Unknown') as name, count(distinct visitor_id) as count from s group by 1 order by 2 desc) t), '[]'::jsonb),
    'browsers', coalesce((select jsonb_agg(t) from (select coalesce(browser, 'Unknown') as name, count(distinct visitor_id) as count from s group by 1 order by 2 desc limit 10) t), '[]'::jsonb),
    'os', coalesce((select jsonb_agg(t) from (select coalesce(os, 'Unknown') as name, count(distinct visitor_id) as count from s group by 1 order by 2 desc limit 10) t), '[]'::jsonb),
    'countries', coalesce((select jsonb_agg(t) from (select coalesce(country, '??') as name, count(distinct visitor_id) as count from s group by 1 order by 2 desc limit 15) t), '[]'::jsonb),
    'cities', coalesce((select jsonb_agg(t) from (select concat_ws(', ', city, country) as name, count(distinct visitor_id) as count from s where city is not null group by 1 order by 2 desc limit 15) t), '[]'::jsonb),
    'mediums', coalesce((select jsonb_agg(t) from (select coalesce(medium, 'Not chosen') as name, count(distinct visitor_id) as count from s group by 1 order by 2 desc) t), '[]'::jsonb),
    'visit_lengths', coalesce((
      select jsonb_agg(jsonb_build_object('name', b.name, 'count', (select count(*) from s where s.secs >= b.lo and s.secs < b.hi)) order by b.lo)
      from (values ('Under 10 s', 0, 10), ('10–30 s', 10, 30), ('30 s–1 min', 30, 60), ('1–3 min', 60, 180),
                   ('3–10 min', 180, 600), ('10–30 min', 600, 1800), ('30+ min', 1800, 2147483647)) b(name, lo, hi)
    ), '[]'::jsonb),
    'loyalty', coalesce((
      select jsonb_agg(jsonb_build_object('name', b.name, 'count', (
        select count(*) from (select visitor_id, count(*) as n from s group by visitor_id) x where x.n >= b.lo and x.n <= b.hi
      )) order by b.lo)
      from (values ('1 visit', 1, 1), ('2 visits', 2, 2), ('3–5 visits', 3, 5), ('6–10 visits', 6, 10), ('11+ visits', 11, 2147483647)) b(name, lo, hi)
    ), '[]'::jsonb)
  ) into result;
  return result;
end;
$$;

-- Recent visits with each visit's page-by-page journey.
create or replace function public.admin_recent_visits(p_limit int default 40, p_offset int default 0)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  return coalesce((
    select jsonb_agg(t order by t.started_at desc) from (
      select s.id, s.visitor_id, s.started_at, s.last_seen_at, s.is_open, s.is_new_visitor, s.page_count, s.landing_path,
             s.source, s.referrer_host, s.utm_source, s.device, s.browser, s.os, s.country, s.region, s.city, s.medium,
             s.user_id is not null as signed_in,
             (select count(*) from public.site_sessions o where o.visitor_id = s.visitor_id and o.started_at <= s.started_at) as visit_number,
             coalesce((
               select jsonb_agg(jsonb_build_object('path', pv.path, 'title', pv.title, 'at', pv.created_at,
                        'secs', greatest(extract(epoch from pv.last_seen_at - pv.created_at), 0)::int) order by pv.created_at)
               from public.site_page_views pv where pv.session_id = s.id
             ), '[]'::jsonb) as pages
      from public.site_sessions s
      order by s.started_at desc
      limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0)
    ) t
  ), '[]'::jsonb);
end;
$$;

revoke execute on function public.admin_live_visitors() from public, anon;
revoke execute on function public.admin_analytics(int) from public, anon;
revoke execute on function public.admin_recent_visits(int, int) from public, anon;
grant execute on function public.admin_live_visitors() to authenticated;
grant execute on function public.admin_analytics(int) to authenticated;
grant execute on function public.admin_recent_visits(int, int) to authenticated;
