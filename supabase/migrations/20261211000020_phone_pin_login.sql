-- Students sign in with their mobile number, their name and a 4-digit PIN (no email, no password).
--
--   * The number is student_private.phone (+94…) and the name is profiles.display_name, so a student who
--     changes either on their profile logs in with the new one.
--   * One number can have several accounts (brothers and sisters share a parent's phone): the name tells
--     them apart.
--   * Only the PIN's scrypt hash is kept here. The server reads and writes this table with the service-role
--     key; row-level security is on with no policies, so students and admins can't read it through the API.
--   * pin_hash null means "no PIN yet" (an older Google / email account, or an admin pressed Reset PIN):
--     the student chooses one the next time they log in.

create table if not exists public.phone_logins (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  pin_hash text,
  failed_attempts int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.phone_logins enable row level security;
revoke all on public.phone_logins from anon, authenticated;

-- Logging in looks accounts up by mobile number.
create index if not exists student_private_phone_idx on public.student_private (phone);

-- Admins see whether a student has a PIN (not the PIN itself).
create or replace function public.admin_pin_status(p_user uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  r public.phone_logins;
begin
  if not public.is_admin() then
    raise exception 'admins only';
  end if;
  select * into r from public.phone_logins where user_id = p_user;
  return jsonb_build_object(
    'has_pin', coalesce(r.pin_hash is not null, false),
    'locked_until', r.locked_until,
    'failed_attempts', coalesce(r.failed_attempts, 0)
  );
end;
$$;

-- "Reset PIN" on the admin student page: the student picks a new PIN at their next login.
create or replace function public.admin_reset_pin(p_user uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'admins only';
  end if;
  insert into public.phone_logins (user_id, pin_hash, failed_attempts, locked_until, updated_at)
  values (p_user, null, 0, null, now())
  on conflict (user_id) do update set pin_hash = null, failed_attempts = 0, locked_until = null, updated_at = now();
end;
$$;

revoke all on function public.admin_pin_status(uuid) from public, anon;
revoke all on function public.admin_reset_pin(uuid) from public, anon;
grant execute on function public.admin_pin_status(uuid) to authenticated;
grant execute on function public.admin_reset_pin(uuid) to authenticated;
