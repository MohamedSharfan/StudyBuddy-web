-- Keeps the free-plan database (500 MB) from filling up with visitor statistics. On the free plan Supabase
-- makes a full database read-only, and then sign-ups, progress and Premium requests would stop working.
--
-- Safe to run while students are using the website: it only adds a function. No table is changed or locked.
-- Safe to run more than once.
--
-- What is kept:
--   page views (site_page_views)  120 days
--   visits     (site_sessions)    400 days (so "12 months" in Admin → Analytics keeps working)
-- If the whole database passes 350 MB anyway, it keeps less (30 days of page views, 120 days of visits).
--
-- /api/track calls this now and then by itself (about once every 200 page views), in small batches, so old
-- rows go a little at a time and nobody waits for it. Nothing to schedule.

create or replace function public.prune_visitor_analytics()
returns int
language plpgsql
security definer
set search_path = public
set statement_timeout = '5s'
as $$
declare
  v_full boolean;
  v_deleted int := 0;
  n int;
begin
  -- One clean-up at a time; a second caller just returns.
  if not pg_try_advisory_xact_lock(hashtext('public.prune_visitor_analytics')) then
    return 0;
  end if;

  v_full := pg_database_size(current_database()) > 350 * 1024 * 1024;

  delete from public.site_page_views
   where id in (
     select id from public.site_page_views
      where created_at < now() - case when v_full then interval '30 days' else interval '120 days' end
      order by created_at
      limit 5000
   );
  get diagnostics n = row_count;
  v_deleted := v_deleted + n;

  -- Deleting a visit also deletes its page views (on delete cascade).
  delete from public.site_sessions
   where id in (
     select id from public.site_sessions
      where started_at < now() - case when v_full then interval '120 days' else interval '400 days' end
      order by started_at
      limit 2000
   );
  get diagnostics n = row_count;
  v_deleted := v_deleted + n;

  return v_deleted;
end;
$$;

revoke execute on function public.prune_visitor_analytics() from public;
grant execute on function public.prune_visitor_analytics() to anon, authenticated;
