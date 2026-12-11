-- AI Panda beta students: Admin → AI Panda can open Panda to admins and a list of students (by student code).
-- The list is kept in site_settings under the key 'panda_beta'. Like the bank details ('payment'), only admins may
-- read that row; the server reads it with the service role. Every other setting stays public.
-- Safe to run while students are online: it only replaces one read policy. Run it before adding beta students
-- (until it runs, Admin → AI Panda refuses to save the list).
-- Safe to run more than once.

drop policy if exists settings_read on public.site_settings;
create policy settings_read on public.site_settings for select to anon, authenticated
  using (key not in ('payment', 'panda_beta') or public.is_admin());
