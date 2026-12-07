-- Fewer requests per page, so the website uses less server time (Vercel) and less database work.
--
-- Safe to run while students are using the website: it only adds two functions. No table is changed or locked.
-- Until it runs, the website works exactly as before. Safe to run more than once.

-- 1. Everything the website needs about the signed-in student, in one request instead of five (profile, admin
--    or not, unlocks, finished items and Premium purchases). Used on every page a signed-in student opens.
--    It runs with the student's own rights (security invoker), so the same security rules (RLS) apply as before.

create or replace function public.viewer_state()
returns jsonb
language sql
stable
security invoker
set search_path = public
as $$
  select case when auth.uid() is null then null else jsonb_build_object(
    'profile', (
      select to_jsonb(p) from (
        select id, username, display_name, student_code, education_level, stream, grade, medium, province, bio, headline,
               avatar_url, onboarded, coins, streak_days, current_rank, lifetime_earned, last_activity_day, badge_codes, created_at
        from public.profiles where id = auth.uid()
      ) p
    ),
    'is_admin', public.is_admin(),
    'unlocks', coalesce((
      select jsonb_agg(jsonb_build_object('subject_id', u.subject_id, 'expires_at', u.expires_at, 'grades', u.grades))
      from public.subject_unlocks u where u.user_id = auth.uid()
    ), '[]'::jsonb),
    'completions', coalesce((
      select jsonb_agg(jsonb_build_object('item_id', c.item_id, 'kind', c.kind, 'score_percent', c.score_percent, 'completed_at', c.completed_at))
      from public.study_completions c where c.user_id = auth.uid()
    ), '[]'::jsonb),
    'purchases', coalesce((
      select jsonb_agg(jsonb_build_object(
               'reference', pp.reference, 'package_code', pp.package_code, 'package_name', pp.package_name, 'price', pp.price,
               'payment_status', pp.payment_status, 'access_status', pp.access_status, 'activated_at', pp.activated_at,
               'expires_at', pp.expires_at) order by pp.created_at desc)
      from public.premium_purchases pp where pp.user_id = auth.uid()
    ), '[]'::jsonb)
  ) end;
$$;

revoke all on function public.viewer_state() from public;
grant execute on function public.viewer_state() to authenticated;

-- 2. A page view inside a visit that /api/track has already started. The browser sends these straight to the
--    database, so only the first page of a visit costs a Vercel function call (that one also records device,
--    browser, location and the signed-in student). It never starts a visit itself: a visit /api/track didn't
--    record (an admin's, or one that ended after 30 minutes) is left alone.
create or replace function public.track_page(p_session uuid, p_visitor uuid, p_view uuid, p_path text, p_title text default null)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_path text := left(coalesce(nullif(trim(p_path), ''), '/'), 300);
  v_inserted int;
begin
  if p_session is null or p_visitor is null or p_view is null then return false; end if;
  perform 1 from public.site_sessions
   where id = p_session and visitor_id = p_visitor and last_seen_at > now() - interval '30 minutes';
  if not found then return false; end if;

  insert into public.site_page_views (id, session_id, visitor_id, path, title)
  values (p_view, p_session, p_visitor, v_path, left(p_title, 200))
  on conflict (id) do nothing;
  get diagnostics v_inserted = row_count;

  update public.site_sessions
     set last_seen_at = now(), is_open = true, current_path = v_path, page_count = page_count + v_inserted
   where id = p_session;
  return true;
end;
$$;

revoke all on function public.track_page(uuid, uuid, uuid, text, text) from public;
grant execute on function public.track_page(uuid, uuid, uuid, text, text) to anon, authenticated;
