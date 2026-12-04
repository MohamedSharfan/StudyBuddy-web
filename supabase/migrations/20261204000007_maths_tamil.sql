-- O/L Mathematics in the Tamil medium (32 chapters in Grade 10, 25 in Grade 11; chapter 1 of each grade is free).
-- A separate subject from the English medium (maths-ol-en), unlocked separately. Safe to run more than once.

insert into public.subjects (id, name, level, grade_chapters, free_chapters, is_published, sort_order)
values
  ('maths-ol', 'Mathematics (Tamil medium)', 'O/L', '{"10": 32, "11": 25}', 1, true, 5)
on conflict (id) do update set grade_chapters = excluded.grade_chapters, name = excluded.name;
