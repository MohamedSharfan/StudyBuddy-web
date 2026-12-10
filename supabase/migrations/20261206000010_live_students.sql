-- Signed-in students in the admin "Realtime" panel: who is online now, by name, with their
-- grade, medium, mobile, email and Premium status. Run after 20261206000009_premium.sql.
-- Safe to run more than once.

-- 1. A visit belongs to the account that is signed in now. Before, a visit kept the first
--    account it saw, so signing in as someone else in the same tab still showed the old name.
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
           user_id = coalesce(auth.uid(), user_id),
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

create index if not exists site_sessions_user_idx on public.site_sessions (user_id, last_seen_at desc) where user_id is not null;

-- 2. The Realtime panel, now with the signed-in students' details.
--    premium: free | requested (asked to unlock) | active | expired | revoked
create or replace function public.admin_live_visitors()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  result jsonb;
  pkg_code text := public.premium_package() ->> 'code';
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  with live as (
    select * from public.site_sessions
    where is_open and last_seen_at > now() - interval '75 seconds'
  ),
  who as (
    select pr.id as user_id, pr.display_name as name, pr.avatar_url, pr.grade, pr.medium as student_medium, pr.student_code,
           sp.email, coalesce(sp.phone, pp.phone) as phone,
           case
             when pp.id is null then 'free'
             when pp.access_status = 'active' and pp.expires_at <= now() then 'expired'
             when pp.access_status = 'free' then 'requested'
             else pp.access_status
           end as premium,
           pp.expires_at as premium_until
    from public.profiles pr
    left join public.student_private sp on sp.user_id = pr.id
    left join public.premium_purchases pp on pp.user_id = pr.id and pp.package_code = pkg_code
    where pr.id in (select user_id from live where user_id is not null)
  ),
  students as (
    -- One row per student, from their newest open tab.
    select distinct on (l.user_id) l.user_id, l.id as session_id, l.started_at, l.last_seen_at, l.current_path, l.page_count,
           l.device, l.browser, l.os, l.city, l.country, w.name, w.avatar_url, w.grade, w.student_medium, w.student_code,
           w.email, w.phone, w.premium, w.premium_until
    from live l join who w on w.user_id = l.user_id
    order by l.user_id, l.last_seen_at desc
  )
  select jsonb_build_object(
    'online', (select count(distinct visitor_id) from live),
    'signed_in_online', (select count(*) from students),
    'premium_online', (select count(*) from students where premium = 'active'),
    'last_30_min', (select count(distinct visitor_id) from public.site_sessions where last_seen_at > now() - interval '30 minutes'),
    'views_30_min', (select count(*) from public.site_page_views where created_at > now() - interval '30 minutes'),
    'today', (select count(distinct visitor_id) from public.site_sessions
              where (last_seen_at at time zone 'Asia/Colombo')::date = (now() at time zone 'Asia/Colombo')::date),
    'pages', coalesce((
      select jsonb_agg(t order by t.visitors desc, t.path) from (
        select current_path as path, count(distinct visitor_id) as visitors from live group by current_path
      ) t
    ), '[]'::jsonb),
    'students', coalesce((
      select jsonb_agg(t order by t.started_at) from (select * from students) t
    ), '[]'::jsonb),
    'sessions', coalesce((
      select jsonb_agg(t order by t.started_at desc) from (
        select l.id, l.visitor_id, l.started_at, l.last_seen_at, l.is_new_visitor, l.page_count, l.landing_path, l.current_path,
               l.source, l.device, l.browser, l.os, l.country, l.region, l.city, l.medium, l.user_id is not null as signed_in,
               l.user_id, w.name, w.avatar_url, w.grade, w.phone, w.premium
        from live l left join who w on w.user_id = l.user_id
        order by l.started_at desc limit 100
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

revoke execute on function public.admin_live_visitors() from public, anon;
grant execute on function public.admin_live_visitors() to authenticated;
