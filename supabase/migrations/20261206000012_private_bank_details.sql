-- The bank details for the Premium payment message (Admin → Settings → Bank details) are kept in
-- site_settings under the key 'payment'. Only admins may read that row; every other setting stays public.
-- Safe to run more than once.

drop policy if exists settings_read on public.site_settings;
create policy settings_read on public.site_settings for select to anon, authenticated
  using (key <> 'payment' or public.is_admin());
