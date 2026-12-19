-- O/L English Language, one subject for students of every medium (written in English):
--   * Grade 10: 14 textbook units, Grade 11: 10 textbook units,
--   * Writing Skills (19 modules), listed as "grade" 21 because it covers both grades,
--   * Unit 1 of each grade and the first Writing Skills module are free,
--   * part of the Premium package, and students whose Premium is active now get it too, until the same end date.
-- can_access_chapter() already treats grades 20 and up as both-grade sections (20261210000018_tamil.sql).
-- Safe to run while students are online (it only adds and updates a few rows) and safe to run more than once.

-- 1. The subject. A row from the earlier English subject (removed from the site) is brought up to date.
insert into public.subjects (id, name, level, grade_chapters, free_chapters, is_published, sort_order)
values ('english-ol', 'English (language)', 'O/L', '{"10": 14, "11": 10, "21": 19}', 1, true, 10)
on conflict (id) do update
set name = excluded.name,
    grade_chapters = excluded.grade_chapters,
    free_chapters = excluded.free_chapters,
    is_published = true;

-- 2. The Premium package: add English.
update public.site_settings
set value = jsonb_set(value, '{subjects}', (value -> 'subjects') || '["english-ol"]'::jsonb), updated_at = now()
where key = 'premium'
  and jsonb_typeof(value -> 'subjects') = 'array'
  and not (value -> 'subjects') ? 'english-ol';

-- 3. Students with active Premium get English as well, with the same end date and grades.
--    Revoking their Premium later removes it with the rest.
with active as (
  update public.premium_purchases
  set subjects = array_append(subjects, 'english-ol'), updated_at = now()
  where access_status = 'active'
    and cardinality(subjects) > 0
    and not 'english-ol' = any (subjects)
  returning id, user_id, reference, expires_at, grades
), unlocked as (
  insert into public.subject_unlocks (user_id, subject_id, unlocked_by, note, expires_at, grades, source)
  select user_id, 'english-ol', null, 'Premium ' || reference, expires_at, grades, 'premium'
  from active
  on conflict (user_id, subject_id) do nothing
  returning user_id
), logged as (
  insert into public.unlock_events (user_id, subject_id, action, admin_id, note)
  select user_id, 'english-ol', 'unlock', null, 'Premium: English added to the package'
  from unlocked
  returning 1
)
insert into public.premium_events (purchase_id, user_id, action, admin_id, details)
select id, user_id, 'note', null, jsonb_build_object('note', 'English added to the package')
from active;
