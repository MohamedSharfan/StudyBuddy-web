-- StudyBuddy Premium: a one-time package (Rs. 500) that a student requests on WhatsApp and an admin
-- activates after checking the bank payment. Access ends on a fixed date (the end of the exams) and
-- never renews. Free chapters per subject are set by admins (Admin → Settings).
--
-- * Islam stays completely free; History, Mathematics and Science have 3 free chapters per grade.
-- * The website stays in free mode until an admin switches "Premium on" in Admin → Settings.
-- * Access is checked on the server (and in can_access_chapter for progress), never only in the browser.
-- * Every payment, activation, expiry change and revocation is written to premium_events.
-- Safe to run more than once.

-- ───────────────────────── subjects and free chapters ─────────────────────────

insert into public.subjects (id, name, level, grade_chapters, free_chapters, is_published, sort_order)
values
  ('islam-ol', 'Islam (Tamil medium)', 'O/L', '{"10": 30, "11": 32}', 1, true, 1),
  ('islam-ol-en', 'Islam (English medium)', 'O/L', '{"10": 30, "11": 32}', 1, true, 2),
  ('history-ol', 'History (Tamil medium)', 'O/L', '{"10": 10, "11": 8}', 1, true, 3),
  ('history-ol-en', 'History (English medium)', 'O/L', '{"10": 10, "11": 8}', 1, true, 4),
  ('maths-ol', 'Mathematics (Tamil medium)', 'O/L', '{"10": 32, "11": 25}', 1, true, 5),
  ('maths-ol-en', 'Mathematics (English medium)', 'O/L', '{"10": 32, "11": 25}', 1, true, 6),
  ('science-ol-en', 'Science (English medium)', 'O/L', '{"10": 20, "11": 15}', 1, true, 7)
on conflict (id) do update set grade_chapters = excluded.grade_chapters, name = excluded.name;

alter table public.subjects drop constraint if exists free_chapters_range;
alter table public.subjects add constraint free_chapters_range check (free_chapters between 0 and 999);

-- First run only (before the premium settings exist): Islam fully free, 3 free chapters per grade elsewhere.
-- Later runs keep whatever the admin has set.
update public.subjects set free_chapters = case when id like 'islam-%' then 999 else 3 end
where not exists (select 1 from public.site_settings where key = 'premium');

-- ───────────────────────── package settings ─────────────────────────

insert into public.site_settings (key, value) values
  ('premium', jsonb_build_object(
    'enabled', false,
    'code', 'premium-2026',
    'name', 'StudyBuddy Premium',
    'price', 500,
    'subjects', jsonb_build_array('history-ol', 'history-ol-en', 'maths-ol', 'maths-ol-en', 'science-ol-en'),
    'grades', jsonb_build_array(10, 11),
    'expires_on', null,
    'promo_start', null,
    'promo_end', null,
    'available', true,
    'description', 'Learn smarter. Revise better. Prepare with confidence.'
  ))
on conflict (key) do nothing;

-- The package as stored in site_settings.
create or replace function public.premium_package()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select value from public.site_settings where key = 'premium'), '{}'::jsonb);
$$;

-- Access lasts until the end of the expiry day in Sri Lanka.
create or replace function public.premium_expiry_ts(p_day date)
returns timestamptz
language sql
immutable
as $$
  select case when p_day is null then null else ((p_day + 1)::timestamp at time zone 'Asia/Colombo') end;
$$;

-- ───────────────────────── subject access with an end date ─────────────────────────

alter table public.subject_unlocks add column if not exists expires_at timestamptz;
alter table public.subject_unlocks add column if not exists grades int[];          -- null = every grade
alter table public.subject_unlocks add column if not exists source text not null default 'manual';
alter table public.subject_unlocks drop constraint if exists subject_unlocks_source;
alter table public.subject_unlocks add constraint subject_unlocks_source check (source in ('manual', 'premium'));

-- ───────────────────────── purchases ─────────────────────────

create table if not exists public.premium_purchases (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  package_code text not null,
  reference text not null unique,                 -- e.g. SBP-7KQ2MX, sent in the WhatsApp message
  package_name text not null,
  price int not null check (price >= 0),
  subjects text[] not null default '{}',
  grades int[],
  phone text,                                     -- the mobile number when the student asked
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid', 'pending', 'verified', 'rejected')),
  access_status text not null default 'free' check (access_status in ('free', 'active', 'revoked')),
  payment_reference text,                         -- the bank transaction reference
  admin_notes text not null default '',
  activated_at timestamptz,
  expires_at timestamptz,
  verified_at timestamptz,
  verified_by uuid references auth.users(id) on delete set null,
  whatsapp_opened_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint one_purchase_per_package unique (user_id, package_code),
  constraint admin_notes_len check (char_length(admin_notes) <= 2000),
  constraint payment_reference_len check (payment_reference is null or char_length(payment_reference) <= 80)
);
create index if not exists premium_purchases_payment_ref_idx on public.premium_purchases (upper(payment_reference)) where payment_reference is not null;
create index if not exists premium_purchases_status_idx on public.premium_purchases (payment_status, access_status);

create table if not exists public.premium_events (
  id bigint generated always as identity primary key,
  purchase_id bigint references public.premium_purchases(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  action text not null,     -- created, whatsapp, payment, payment_reference, activate, extend, expiry, revoke, note
  admin_id uuid references auth.users(id) on delete set null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists premium_events_user_idx on public.premium_events (user_id, created_at desc);

alter table public.premium_purchases enable row level security;
alter table public.premium_events enable row level security;

-- Students can read their own purchase (not the admin notes or bank reference); admins read all.
-- Nobody writes directly: students use premium_start(), admins use the admin_premium_* functions.
drop policy if exists purchases_read on public.premium_purchases;
create policy purchases_read on public.premium_purchases for select to authenticated
  using (auth.uid() = user_id or public.is_admin());
revoke all on public.premium_purchases from anon, authenticated;
grant select (id, user_id, package_code, reference, package_name, price, subjects, grades, payment_status, access_status,
  activated_at, expires_at, whatsapp_opened_at, created_at, updated_at) on public.premium_purchases to authenticated;

drop policy if exists premium_events_read on public.premium_events;
create policy premium_events_read on public.premium_events for select to authenticated using (public.is_admin());
revoke all on public.premium_events from anon, authenticated;
grant select on public.premium_events to authenticated;

-- subject_unlocks: still read-only for students
revoke insert, update, delete on public.subject_unlocks from anon, authenticated;

-- ───────────────────────── access check ─────────────────────────

-- p_item = '<subject>-<grade>-<chapter>' e.g. 'history-ol-10-04'
create or replace function public.can_access_chapter(p_user uuid, p_item text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  m text[];
  s public.subjects;
  max_ch int;
  grade int;
begin
  m := regexp_match(p_item, '^([a-z0-9-]+)-(\d{2})-(\d{2})$');
  if m is null then return false; end if;
  select * into s from public.subjects where id = m[1] and is_published;
  if not found then return false; end if;
  grade := m[2]::int;
  max_ch := coalesce((s.grade_chapters ->> grade::text)::int, 0);
  if m[3]::int < 1 or m[3]::int > max_ch then return false; end if;
  -- While Premium is off the whole website is free.
  if not coalesce((public.premium_package() ->> 'enabled')::boolean, false) then return true; end if;
  if m[3]::int <= s.free_chapters then return true; end if;
  return exists (select 1 from public.admin_users where user_id = p_user)
      or exists (
        select 1 from public.subject_unlocks su
        where su.user_id = p_user and su.subject_id = s.id
          and (su.expires_at is null or su.expires_at > now())
          and (su.grades is null or grade = any (su.grades))
      );
end;
$$;

-- ───────────────────────── student: start a purchase ─────────────────────────

create or replace function public.generate_purchase_reference()
returns text
language plpgsql
as $$
declare
  alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  code text;
begin
  loop
    code := 'SBP-';
    for i in 1..6 loop
      code := code || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
    end loop;
    exit when not exists (select 1 from public.premium_purchases where reference = code);
  end loop;
  return code;
end;
$$;

-- Called when a signed-in student taps "Unlock Premium". Creates (or reuses) their purchase and returns
-- the reference for the WhatsApp message. It never marks anything as paid.
create or replace function public.premium_start()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  pkg jsonb := public.premium_package();
  today date := (now() at time zone 'Asia/Colombo')::date;
  v_phone text;
  p public.premium_purchases;
  v_subjects text[];
  v_grades int[];
begin
  if uid is null then raise exception 'Please sign in first.'; end if;
  if not coalesce((pkg ->> 'enabled')::boolean, false) or not coalesce((pkg ->> 'available')::boolean, true) then
    raise exception 'Premium is not available right now.';
  end if;
  if (pkg ->> 'promo_start') is not null and today < (pkg ->> 'promo_start')::date
     or (pkg ->> 'promo_end') is not null and today > (pkg ->> 'promo_end')::date then
    raise exception 'This offer is not available right now.';
  end if;
  select phone into v_phone from public.student_private where user_id = uid;
  if coalesce(v_phone, '') = '' then raise exception 'Please add your mobile number first.'; end if;

  select coalesce(array_agg(x), '{}') into v_subjects from jsonb_array_elements_text(coalesce(pkg -> 'subjects', '[]')) x;
  select array_agg(x::int) into v_grades from jsonb_array_elements_text(coalesce(pkg -> 'grades', '[]')) x;

  select * into p from public.premium_purchases where user_id = uid and package_code = pkg ->> 'code' for update;
  if not found then
    insert into public.premium_purchases (user_id, package_code, reference, package_name, price, subjects, grades, phone, whatsapp_opened_at)
    values (uid, pkg ->> 'code', public.generate_purchase_reference(), pkg ->> 'name', (pkg ->> 'price')::int, v_subjects, v_grades, v_phone, now())
    returning * into p;
    insert into public.premium_events (purchase_id, user_id, action, details) values (p.id, uid, 'created', jsonb_build_object('reference', p.reference));
  else
    -- Nothing paid yet: keep the purchase in step with the current offer.
    update public.premium_purchases set
      phone = v_phone,
      whatsapp_opened_at = now(),
      package_name = case when payment_status in ('unpaid', 'rejected') and access_status = 'free' then pkg ->> 'name' else package_name end,
      price = case when payment_status in ('unpaid', 'rejected') and access_status = 'free' then (pkg ->> 'price')::int else price end,
      subjects = case when payment_status in ('unpaid', 'rejected') and access_status = 'free' then v_subjects else subjects end,
      grades = case when payment_status in ('unpaid', 'rejected') and access_status = 'free' then v_grades else grades end,
      payment_status = case when payment_status = 'rejected' and access_status = 'free' then 'unpaid' else payment_status end,
      updated_at = now()
    where id = p.id
    returning * into p;
    insert into public.premium_events (purchase_id, user_id, action) values (p.id, uid, 'whatsapp');
  end if;

  return jsonb_build_object('reference', p.reference, 'package_name', p.package_name, 'price', p.price,
    'payment_status', p.payment_status, 'access_status', p.access_status, 'expires_at', p.expires_at, 'phone', v_phone);
end;
$$;

-- ───────────────────────── admin: helpers ─────────────────────────

-- The student's purchase of the current package, created (unpaid) if they never asked on the website.
create or replace function public.admin_premium_purchase(p_user uuid)
returns public.premium_purchases
language plpgsql
security definer
set search_path = public
as $$
declare
  pkg jsonb := public.premium_package();
  p public.premium_purchases;
  v_subjects text[];
  v_grades int[];
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  if not exists (select 1 from public.profiles where id = p_user) then raise exception 'Student not found.'; end if;
  select * into p from public.premium_purchases where user_id = p_user and package_code = pkg ->> 'code' for update;
  if found then return p; end if;
  select coalesce(array_agg(x), '{}') into v_subjects from jsonb_array_elements_text(coalesce(pkg -> 'subjects', '[]')) x;
  select array_agg(x::int) into v_grades from jsonb_array_elements_text(coalesce(pkg -> 'grades', '[]')) x;
  insert into public.premium_purchases (user_id, package_code, reference, package_name, price, subjects, grades, phone)
  values (p_user, pkg ->> 'code', public.generate_purchase_reference(), pkg ->> 'name', (pkg ->> 'price')::int, v_subjects, v_grades,
    (select phone from public.student_private where user_id = p_user))
  returning * into p;
  insert into public.premium_events (purchase_id, user_id, action, admin_id, details)
  values (p.id, p_user, 'created', auth.uid(), jsonb_build_object('reference', p.reference, 'by', 'admin'));
  return p;
end;
$$;

-- A bank reference may only be used once, unless the admin has checked and allows it.
create or replace function public.premium_check_payment_ref(p_purchase bigint, p_ref text, p_allow boolean)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ref text := nullif(upper(regexp_replace(trim(coalesce(p_ref, '')), '\s+', ' ', 'g')), '');
  other record;
begin
  if v_ref is null then return null; end if;
  select pp.reference, pr.display_name into other
  from public.premium_purchases pp join public.profiles pr on pr.id = pp.user_id
  where upper(pp.payment_reference) = v_ref and pp.id <> p_purchase
  limit 1;
  if found and not coalesce(p_allow, false) then
    raise exception 'DUPLICATE_REF: Payment reference % is already used for % (%). Check the bank statement, then tick "Allow a used payment reference" to continue.',
      v_ref, other.display_name, other.reference;
  end if;
  return v_ref;
end;
$$;

-- ───────────────────────── admin: actions ─────────────────────────

create or replace function public.admin_premium_set_payment(p_user uuid, p_status text, p_payment_ref text default null, p_allow_duplicate boolean default false, p_note text default '')
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  p public.premium_purchases;
  v_ref text;
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  if p_status not in ('unpaid', 'pending', 'verified', 'rejected') then raise exception 'Unknown payment status.'; end if;
  p := public.admin_premium_purchase(p_user);
  v_ref := public.premium_check_payment_ref(p.id, p_payment_ref, p_allow_duplicate);
  update public.premium_purchases set
    payment_status = p_status,
    payment_reference = coalesce(v_ref, payment_reference),
    verified_at = case when p_status = 'verified' then now() else verified_at end,
    verified_by = case when p_status = 'verified' then auth.uid() else verified_by end,
    updated_at = now()
  where id = p.id;
  insert into public.premium_events (purchase_id, user_id, action, admin_id, details)
  values (p.id, p_user, 'payment', auth.uid(), jsonb_strip_nulls(jsonb_build_object(
    'from', p.payment_status, 'to', p_status, 'payment_reference', v_ref,
    'duplicate_allowed', case when coalesce(p_allow_duplicate, false) and v_ref is not null then true end,
    'note', nullif(trim(coalesce(p_note, '')), ''))));
end;
$$;

-- One click after checking the bank: payment verified, every included subject unlocked until the expiry date.
create or replace function public.admin_premium_activate(p_user uuid, p_payment_ref text default null, p_expires date default null, p_allow_duplicate boolean default false, p_note text default '')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  pkg jsonb := public.premium_package();
  p public.premium_purchases;
  v_ref text;
  v_day date := coalesce(p_expires, (pkg ->> 'expires_on')::date);
  v_until timestamptz;
  sub text;
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  if v_day is null then raise exception 'Set the access expiry date first (Admin → Settings → Premium package).'; end if;
  v_until := public.premium_expiry_ts(v_day);
  if v_until <= now() then raise exception 'The expiry date has already passed.'; end if;
  p := public.admin_premium_purchase(p_user);
  if cardinality(p.subjects) = 0 then raise exception 'This package has no subjects.'; end if;
  v_ref := public.premium_check_payment_ref(p.id, coalesce(p_payment_ref, p.payment_reference), p_allow_duplicate);

  update public.premium_purchases set
    payment_status = 'verified',
    payment_reference = coalesce(v_ref, payment_reference),
    verified_at = coalesce(case when payment_status = 'verified' then verified_at end, now()),
    verified_by = coalesce(case when payment_status = 'verified' then verified_by end, auth.uid()),
    access_status = 'active',
    activated_at = now(),
    expires_at = v_until,
    updated_at = now()
  where id = p.id
  returning * into p;

  foreach sub in array p.subjects loop
    if exists (select 1 from public.subjects where id = sub) then
      insert into public.subject_unlocks (user_id, subject_id, unlocked_by, note, expires_at, grades, source)
      values (p_user, sub, auth.uid(), 'Premium ' || p.reference, v_until, p.grades, 'premium')
      on conflict (user_id, subject_id) do update set unlocked_by = excluded.unlocked_by, note = excluded.note, unlocked_at = now(),
        expires_at = excluded.expires_at, grades = excluded.grades, source = 'premium';
      insert into public.unlock_events (user_id, subject_id, action, admin_id, note)
      values (p_user, sub, 'unlock', auth.uid(), 'Premium ' || p.reference || ' until ' || v_day);
    end if;
  end loop;
  update public.unlock_requests set status = 'done', resolved_at = now() where user_id = p_user and status = 'pending';

  insert into public.premium_events (purchase_id, user_id, action, admin_id, details)
  values (p.id, p_user, 'activate', auth.uid(), jsonb_strip_nulls(jsonb_build_object(
    'expires_on', v_day, 'payment_reference', v_ref, 'subjects', to_jsonb(p.subjects),
    'duplicate_allowed', case when coalesce(p_allow_duplicate, false) and v_ref is not null then true end,
    'note', nullif(trim(coalesce(p_note, '')), ''))));
  return jsonb_build_object('reference', p.reference, 'expires_at', v_until);
end;
$$;

-- Extend or change the end date (also brings an expired student back, if the new date is later).
create or replace function public.admin_premium_set_expiry(p_user uuid, p_expires date, p_note text default '')
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  p public.premium_purchases;
  v_until timestamptz := public.premium_expiry_ts(p_expires);
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  if p_expires is null then raise exception 'Choose a date.'; end if;
  p := public.admin_premium_purchase(p_user);
  if p.access_status <> 'active' then raise exception 'Premium is not active for this student. Activate it instead.'; end if;
  update public.premium_purchases set expires_at = v_until, updated_at = now() where id = p.id;
  update public.subject_unlocks set expires_at = v_until
  where user_id = p_user and subject_id = any (p.subjects) and source = 'premium';
  insert into public.premium_events (purchase_id, user_id, action, admin_id, details)
  values (p.id, p_user, case when p.expires_at is null or v_until > p.expires_at then 'extend' else 'expiry' end, auth.uid(),
    jsonb_strip_nulls(jsonb_build_object('from', p.expires_at, 'to', v_until, 'note', nullif(trim(coalesce(p_note, '')), ''))));
end;
$$;

create or replace function public.admin_premium_revoke(p_user uuid, p_note text default '')
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  p public.premium_purchases;
  sub text;
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  p := public.admin_premium_purchase(p_user);
  update public.premium_purchases set access_status = 'revoked', updated_at = now() where id = p.id;
  foreach sub in array p.subjects loop
    if exists (select 1 from public.subject_unlocks where user_id = p_user and subject_id = sub) then
      delete from public.subject_unlocks where user_id = p_user and subject_id = sub;
      insert into public.unlock_events (user_id, subject_id, action, admin_id, note)
      values (p_user, sub, 'lock', auth.uid(), 'Premium revoked');
    end if;
  end loop;
  insert into public.premium_events (purchase_id, user_id, action, admin_id, details)
  values (p.id, p_user, 'revoke', auth.uid(), jsonb_strip_nulls(jsonb_build_object('from', p.access_status, 'note', nullif(trim(coalesce(p_note, '')), ''))));
end;
$$;

create or replace function public.admin_premium_note(p_user uuid, p_note text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  p public.premium_purchases;
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  p := public.admin_premium_purchase(p_user);
  update public.premium_purchases set admin_notes = left(coalesce(p_note, ''), 2000), updated_at = now() where id = p.id;
  insert into public.premium_events (purchase_id, user_id, action, admin_id, details)
  values (p.id, p_user, 'note', auth.uid(), jsonb_build_object('note', left(coalesce(p_note, ''), 300)));
end;
$$;

-- Move the end date for every active student of the current package (e.g. the exams were rescheduled).
create or replace function public.admin_premium_bulk_expiry(p_expires date)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  pkg jsonb := public.premium_package();
  v_until timestamptz := public.premium_expiry_ts(p_expires);
  r record;
  n int := 0;
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  if p_expires is null then raise exception 'Choose a date.'; end if;
  for r in select * from public.premium_purchases where package_code = pkg ->> 'code' and access_status = 'active' loop
    update public.premium_purchases set expires_at = v_until, updated_at = now() where id = r.id;
    update public.subject_unlocks set expires_at = v_until where user_id = r.user_id and subject_id = any (r.subjects) and source = 'premium';
    insert into public.premium_events (purchase_id, user_id, action, admin_id, details)
    values (r.id, r.user_id, case when r.expires_at is null or v_until > r.expires_at then 'extend' else 'expiry' end, auth.uid(),
      jsonb_build_object('from', r.expires_at, 'to', v_until, 'bulk', true));
    n := n + 1;
  end loop;
  return n;
end;
$$;

create or replace function public.admin_set_free_chapters(p_subject text, p_free int)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  if p_free is null or p_free < 0 or p_free > 999 then raise exception 'Free chapters must be between 0 and 999.'; end if;
  update public.subjects set free_chapters = p_free where id = p_subject;
  if not found then raise exception 'Unknown subject %', p_subject; end if;
end;
$$;

-- Per-subject unlocks by an admin end with the package's expiry date, when one is set.
create or replace function public.admin_set_unlock(p_user uuid, p_subject text, p_unlock boolean, p_note text default '')
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_until timestamptz := public.premium_expiry_ts((public.premium_package() ->> 'expires_on')::date);
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  if v_until is not null and v_until <= now() then v_until := null; end if;
  if p_unlock then
    insert into public.subject_unlocks (user_id, subject_id, unlocked_by, note, expires_at, grades, source)
    values (p_user, p_subject, auth.uid(), coalesce(p_note, ''), v_until, null, 'manual')
    on conflict (user_id, subject_id) do update set unlocked_by = excluded.unlocked_by, note = excluded.note, unlocked_at = now(),
      expires_at = excluded.expires_at, grades = null, source = 'manual';
    update public.unlock_requests set status = 'done', resolved_at = now()
      where user_id = p_user and subject_id = p_subject and status = 'pending';
  else
    delete from public.subject_unlocks where user_id = p_user and subject_id = p_subject;
  end if;
  insert into public.unlock_events (user_id, subject_id, action, admin_id, note)
  values (p_user, p_subject, case when p_unlock then 'unlock' else 'lock' end, auth.uid(), coalesce(p_note, ''));
end;
$$;

-- ───────────────────────── admin: lists ─────────────────────────

-- Every student with their purchase of the current package (if any).
-- p_payment: all | unpaid | pending | verified | rejected;  p_access: all | free | active | expired | revoked
create or replace function public.admin_premium_list(
  p_search text default '',
  p_payment text default 'all',
  p_access text default 'all',
  p_from date default null,
  p_to date default null,
  p_limit int default 50,
  p_offset int default 0
)
returns table (
  user_id uuid,
  display_name text,
  student_code text,
  avatar_url text,
  email text,
  phone text,
  registered_at timestamptz,
  purchase_id bigint,
  reference text,
  package_name text,
  price int,
  payment_status text,
  access_status text,
  payment_reference text,
  admin_notes text,
  activated_at timestamptz,
  expires_at timestamptz,
  whatsapp_opened_at timestamptz,
  updated_at timestamptz,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  pkg jsonb := public.premium_package();
  q text := trim(coalesce(p_search, ''));
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  return query
  with base as (
    select pr.id as uid, pr.display_name, pr.student_code, pr.avatar_url, sp.email, coalesce(pp.phone, sp.phone) as phone,
      pr.created_at as registered_at, pp.id as pid, pp.reference, coalesce(pp.package_name, pkg ->> 'name') as package_name,
      coalesce(pp.price, (pkg ->> 'price')::int) as price, coalesce(pp.payment_status, 'unpaid') as pay,
      case
        when pp.access_status = 'active' and pp.expires_at <= now() then 'expired'
        else coalesce(pp.access_status, 'free')
      end as acc,
      pp.payment_reference, coalesce(pp.admin_notes, '') as admin_notes, pp.activated_at, pp.expires_at, pp.whatsapp_opened_at,
      coalesce(pp.updated_at, pr.created_at) as upd
    from public.profiles pr
    left join public.student_private sp on sp.user_id = pr.id
    left join public.premium_purchases pp on pp.user_id = pr.id and pp.package_code = pkg ->> 'code'
    where not exists (select 1 from public.admin_users a where a.user_id = pr.id)
  )
  select b.uid, b.display_name, b.student_code, b.avatar_url, b.email, b.phone, b.registered_at, b.pid, b.reference, b.package_name,
         b.price, b.pay, b.acc, b.payment_reference, b.admin_notes, b.activated_at, b.expires_at, b.whatsapp_opened_at, b.upd,
         count(*) over ()
  from base b
  where (q = ''
         or b.display_name ilike '%' || q || '%'
         or b.student_code ilike '%' || q || '%'
         or b.email ilike '%' || q || '%'
         or (q ~ '^[+0-9 ()-]{6,}$'
             and regexp_replace(coalesce(b.phone, ''), '[^0-9]', '', 'g') like '%' || regexp_replace(regexp_replace(q, '[^0-9]', '', 'g'), '^(94|0)', '') || '%')
         or b.reference ilike '%' || q || '%'
         or b.payment_reference ilike '%' || q || '%')
    and (coalesce(p_payment, 'all') = 'all' or b.pay = p_payment)
    and (coalesce(p_access, 'all') = 'all' or b.acc = p_access)
    and (p_from is null or (b.registered_at at time zone 'Asia/Colombo')::date >= p_from)
    and (p_to is null or (b.registered_at at time zone 'Asia/Colombo')::date <= p_to)
  order by (b.pay = 'pending') desc, (b.pid is not null and b.pay = 'unpaid' and b.acc = 'free') desc, b.upd desc
  limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
end;
$$;

create or replace function public.admin_premium_detail(p_user uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  return jsonb_build_object(
    'purchases', coalesce((select jsonb_agg(to_jsonb(pp) order by pp.created_at desc) from public.premium_purchases pp where pp.user_id = p_user), '[]'::jsonb),
    'events', coalesce((
      select jsonb_agg(jsonb_build_object('id', e.id, 'action', e.action, 'details', e.details, 'created_at', e.created_at,
        'admin', (select display_name from public.profiles where id = e.admin_id)) order by e.created_at desc)
      from public.premium_events e where e.user_id = p_user), '[]'::jsonb)
  );
end;
$$;

create or replace function public.admin_premium_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  pkg jsonb := public.premium_package();
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  return (
    select jsonb_build_object(
      'requested', count(*) filter (where access_status = 'free' and payment_status in ('unpaid', 'pending')),
      'pending', count(*) filter (where payment_status = 'pending'),
      'active', count(*) filter (where access_status = 'active' and expires_at > now()),
      'expired', count(*) filter (where access_status = 'active' and expires_at <= now()),
      'revoked', count(*) filter (where access_status = 'revoked'),
      'revenue', coalesce(sum(price) filter (where payment_status = 'verified'), 0)
    )
    from public.premium_purchases where package_code = pkg ->> 'code'
  );
end;
$$;

-- Students list: only unlocks that haven't ended, plus the Premium status.
drop function if exists public.admin_list_students(text, text, int, int);
create or replace function public.admin_list_students(
  p_search text default '',
  p_filter text default 'all',     -- all | unlocked | locked | requested | premium
  p_limit int default 50,
  p_offset int default 0
)
returns table (
  id uuid,
  display_name text,
  username text,
  student_code text,
  email text,
  phone text,
  grade int,
  province text,
  avatar_url text,
  coins int,
  streak_days int,
  current_rank text,
  created_at timestamptz,
  last_activity_day date,
  unlocked_subjects text[],
  pending_requests bigint,
  completions bigint,
  is_admin boolean,
  premium_status text,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  pkg jsonb := public.premium_package();
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  return query
  with base as (
    select p.*, sp.email, sp.phone,
      coalesce((select array_agg(su.subject_id) from public.subject_unlocks su
                where su.user_id = p.id and (su.expires_at is null or su.expires_at > now())), '{}') as unlocked,
      (select count(*) from public.unlock_requests r where r.user_id = p.id and r.status = 'pending') as pending,
      (select count(*) from public.study_completions c where c.user_id = p.id) as comps,
      exists (select 1 from public.admin_users a where a.user_id = p.id) as adm,
      (select case when pp.access_status = 'active' and pp.expires_at <= now() then 'expired'
                   when pp.access_status = 'free' and pp.payment_status in ('unpaid', 'pending') then 'requested'
                   else pp.access_status end
       from public.premium_purchases pp where pp.user_id = p.id and pp.package_code = pkg ->> 'code') as prem
    from public.profiles p
    left join public.student_private sp on sp.user_id = p.id
    where coalesce(p_search, '') = ''
       or p.display_name ilike '%' || p_search || '%'
       or p.username ilike '%' || p_search || '%'
       or p.student_code ilike '%' || p_search || '%'
       or sp.email ilike '%' || p_search || '%'
       or sp.phone ilike '%' || p_search || '%'
  ), filtered as (
    select * from base b
    where p_filter = 'all'
       or (p_filter = 'unlocked' and cardinality(b.unlocked) > 0)
       or (p_filter = 'locked' and cardinality(b.unlocked) = 0)
       or (p_filter = 'requested' and (b.pending > 0 or b.prem = 'requested'))
       or (p_filter = 'premium' and b.prem = 'active')
  )
  select f.id, f.display_name, f.username, f.student_code, f.email, f.phone, f.grade, f.province, f.avatar_url,
         f.coins, f.streak_days, f.current_rank, f.created_at, f.last_activity_day,
         f.unlocked, f.pending, f.comps, f.adm, f.prem, count(*) over ()
  from filtered f
  order by (f.pending > 0 or f.prem = 'requested') desc, f.created_at desc
  limit least(greatest(p_limit, 1), 200) offset greatest(p_offset, 0);
end;
$$;

-- Overview numbers: count only unlocks that haven't ended; add Premium numbers.
create or replace function public.admin_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  result jsonb;
  pkg jsonb := public.premium_package();
begin
  if not public.is_admin() then raise exception 'admins only'; end if;
  select jsonb_build_object(
    'students', (select count(*) from public.profiles),
    'new_this_week', (select count(*) from public.profiles where created_at > now() - interval '7 days'),
    'unlocked_students', (select count(distinct user_id) from public.subject_unlocks where expires_at is null or expires_at > now()),
    'pending_requests', (select count(*) from public.unlock_requests where status = 'pending')
      + (select count(*) from public.premium_purchases where package_code = pkg ->> 'code' and access_status = 'free' and payment_status in ('unpaid', 'pending')),
    'premium_active', (select count(*) from public.premium_purchases where package_code = pkg ->> 'code' and access_status = 'active' and expires_at > now()),
    'active_today', (select count(*) from public.profiles where last_activity_day = (now() at time zone 'Asia/Colombo')::date),
    'completions_week', (select count(*) from public.study_completions where completed_at > now() - interval '7 days'),
    'signups_by_day', coalesce((
      select jsonb_agg(jsonb_build_object('day', d::date, 'count', (
        select count(*) from public.profiles p where (p.created_at at time zone 'Asia/Colombo')::date = d::date
      )) order by d)
      from generate_series((now() at time zone 'Asia/Colombo')::date - 13, (now() at time zone 'Asia/Colombo')::date, interval '1 day') d
    ), '[]'::jsonb),
    'top_chapters', coalesce((
      select jsonb_agg(t) from (
        select item_id, count(*) as completions from public.study_completions
        group by item_id order by count(*) desc limit 6
      ) t
    ), '[]'::jsonb)
  ) into result;
  return result;
end;
$$;

-- ───────────────────────── permissions ─────────────────────────

revoke execute on function public.premium_package() from public, anon, authenticated;
revoke execute on function public.premium_start() from public, anon;
revoke execute on function public.generate_purchase_reference() from public, anon, authenticated;
revoke execute on function public.admin_premium_purchase(uuid) from public, anon, authenticated;
revoke execute on function public.premium_check_payment_ref(bigint, text, boolean) from public, anon, authenticated;
revoke execute on function public.admin_premium_set_payment(uuid, text, text, boolean, text) from public, anon;
revoke execute on function public.admin_premium_activate(uuid, text, date, boolean, text) from public, anon;
revoke execute on function public.admin_premium_set_expiry(uuid, date, text) from public, anon;
revoke execute on function public.admin_premium_revoke(uuid, text) from public, anon;
revoke execute on function public.admin_premium_note(uuid, text) from public, anon;
revoke execute on function public.admin_premium_bulk_expiry(date) from public, anon;
revoke execute on function public.admin_set_free_chapters(text, int) from public, anon;
revoke execute on function public.admin_set_unlock(uuid, text, boolean, text) from public, anon;
revoke execute on function public.admin_premium_list(text, text, text, date, date, int, int) from public, anon;
revoke execute on function public.admin_premium_detail(uuid) from public, anon;
revoke execute on function public.admin_premium_stats() from public, anon;
revoke execute on function public.admin_list_students(text, text, int, int) from public, anon;
revoke execute on function public.admin_stats() from public, anon;
revoke execute on function public.can_access_chapter(uuid, text) from public, anon;

grant execute on function public.premium_start() to authenticated;
grant execute on function public.admin_premium_set_payment(uuid, text, text, boolean, text) to authenticated;
grant execute on function public.admin_premium_activate(uuid, text, date, boolean, text) to authenticated;
grant execute on function public.admin_premium_set_expiry(uuid, date, text) to authenticated;
grant execute on function public.admin_premium_revoke(uuid, text) to authenticated;
grant execute on function public.admin_premium_note(uuid, text) to authenticated;
grant execute on function public.admin_premium_bulk_expiry(date) to authenticated;
grant execute on function public.admin_set_free_chapters(text, int) to authenticated;
grant execute on function public.admin_set_unlock(uuid, text, boolean, text) to authenticated;
grant execute on function public.admin_premium_list(text, text, text, date, date, int, int) to authenticated;
grant execute on function public.admin_premium_detail(uuid) to authenticated;
grant execute on function public.admin_premium_stats() to authenticated;
grant execute on function public.admin_list_students(text, text, int, int) to authenticated;
grant execute on function public.admin_stats() to authenticated;
grant execute on function public.can_access_chapter(uuid, text) to authenticated;
