-- O/L Tamil (language and literature), one subject for students of every medium:
--   * Grade 10 and Grade 11: 18 chapters each (9 textbook lessons, 9 literature lessons),
--   * Grammar (33 topics) and Writing (16 skills), listed as "grades" 20 and 21 because they cover both grades,
--   * the first 3 chapters of each grade, and of Grammar and Writing, are free,
--   * part of the Premium package, and students whose Premium is active now get it too, until the same end date.
-- Safe to run while students are online: it only adds and updates a few rows (no table or index changes).
-- Safe to run more than once.

-- 1. The subject. An older Tamil row (from a removed migration, without Grammar and Writing) is brought up to date.
insert into public.subjects (id, name, level, grade_chapters, free_chapters, is_published, sort_order)
values ('tamil-ol', 'Tamil (language and literature)', 'O/L', '{"10": 18, "11": 18, "20": 33, "21": 16}', 3, true, 9)
on conflict (id) do nothing;

update public.subjects
set name = 'Tamil (language and literature)', grade_chapters = '{"10": 18, "11": 18, "20": 33, "21": 16}', free_chapters = 3, is_published = true
where id = 'tamil-ol'
  and not (grade_chapters ? '20');

-- 2. The Premium package: add Tamil.
update public.site_settings
set value = jsonb_set(value, '{subjects}', (value -> 'subjects') || '["tamil-ol"]'::jsonb), updated_at = now()
where key = 'premium'
  and jsonb_typeof(value -> 'subjects') = 'array'
  and not (value -> 'subjects') ? 'tamil-ol';

-- 3. Students with active Premium get Tamil as well, with the same end date and grades.
--    Revoking their Premium later removes it with the rest.
with active as (
  update public.premium_purchases
  set subjects = array_append(subjects, 'tamil-ol'), updated_at = now()
  where access_status = 'active'
    and cardinality(subjects) > 0
    and not 'tamil-ol' = any (subjects)
  returning id, user_id, reference, expires_at, grades
), unlocked as (
  insert into public.subject_unlocks (user_id, subject_id, unlocked_by, note, expires_at, grades, source)
  select user_id, 'tamil-ol', null, 'Premium ' || reference, expires_at, grades, 'premium'
  from active
  on conflict (user_id, subject_id) do nothing
  returning user_id
), logged as (
  insert into public.unlock_events (user_id, subject_id, action, admin_id, note)
  select user_id, 'tamil-ol', 'unlock', null, 'Premium: Tamil added to the package'
  from unlocked
  returning 1
)
insert into public.premium_events (purchase_id, user_id, action, admin_id, details)
select id, user_id, 'note', null, jsonb_build_object('note', 'Tamil added to the package')
from active;

-- 4. Progress for Grammar and Writing (grades 20 and 21): they cover both grades, so an unlock of any grade
--    opens them. Same function as before (20261206000009_premium.sql) apart from that one rule; replacing a
--    function doesn't lock any table.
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
          and (su.grades is null or grade = any (su.grades) or (grade >= 20 and cardinality(su.grades) > 0))
      );
end;
$$;

revoke execute on function public.can_access_chapter(uuid, text) from public, anon;
grant execute on function public.can_access_chapter(uuid, text) to authenticated;
