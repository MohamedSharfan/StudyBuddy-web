-- O/L Mathematics in the English medium (32 chapters in Grade 10, 25 in Grade 11; chapter 1 of each grade is free).
-- The Tamil medium will be a separate subject (maths-ol), unlocked separately. Safe to run more than once.

insert into public.subjects (id, name, level, grade_chapters, free_chapters, is_published, sort_order)
values
  ('maths-ol-en', 'Mathematics (English medium)', 'O/L', '{"10": 32, "11": 25}', 1, true, 6)
on conflict (id) do update set grade_chapters = excluded.grade_chapters, name = excluded.name;
