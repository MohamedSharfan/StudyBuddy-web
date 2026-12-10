-- O/L Science in the Tamil medium (20 chapters in Grade 10, 15 in Grade 11), a separate subject from the
-- English medium (science-ol-en), set up the same way:
--   * the same number of free chapters per grade as Science (English medium),
--   * part of the Premium package wherever Science (English medium) is,
--   * students whose Premium is active now get it too, until the same end date.
-- Safe to run while students are online: it only adds and updates a few rows (no table or index changes).
-- Safe to run more than once.

-- 1. The subject. Free chapters follow Science (English medium); 3 if that row is missing.
insert into public.subjects (id, name, level, grade_chapters, free_chapters, is_published, sort_order)
select 'science-ol', 'Science (Tamil medium)', 'O/L', '{"10": 20, "11": 15}',
  coalesce((select free_chapters from public.subjects where id = 'science-ol-en'), 3), true, 8
on conflict (id) do update set grade_chapters = excluded.grade_chapters, name = excluded.name;

-- 2. The Premium package: add Science (Tamil medium) next to Science (English medium).
update public.site_settings
set value = jsonb_set(value, '{subjects}', (value -> 'subjects') || '["science-ol"]'::jsonb), updated_at = now()
where key = 'premium'
  and jsonb_typeof(value -> 'subjects') = 'array'
  and (value -> 'subjects') ? 'science-ol-en'
  and not (value -> 'subjects') ? 'science-ol';

-- 3. Students with active Premium that includes Science (English medium) get Science (Tamil medium) as well,
--    with the same end date and grades. Revoking their Premium later removes both.
with active as (
  update public.premium_purchases
  set subjects = array_append(subjects, 'science-ol'), updated_at = now()
  where access_status = 'active'
    and 'science-ol-en' = any (subjects)
    and not 'science-ol' = any (subjects)
  returning id, user_id, reference, expires_at, grades
), unlocked as (
  insert into public.subject_unlocks (user_id, subject_id, unlocked_by, note, expires_at, grades, source)
  select user_id, 'science-ol', null, 'Premium ' || reference, expires_at, grades, 'premium'
  from active
  on conflict (user_id, subject_id) do nothing
  returning user_id
), logged as (
  insert into public.unlock_events (user_id, subject_id, action, admin_id, note)
  select user_id, 'science-ol', 'unlock', null, 'Premium: Science (Tamil medium) added to the package'
  from unlocked
  returning 1
)
insert into public.premium_events (purchase_id, user_id, action, admin_id, details)
select id, user_id, 'note', null, jsonb_build_object('note', 'Science (Tamil medium) added to the package')
from active;
