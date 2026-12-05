-- O/L Science in the English medium (20 chapters in Grade 10, 15 in Grade 11; chapter 1 of each grade is free).
-- A Tamil medium can be added later as a separate subject, unlocked separately. Safe to run more than once.

insert into public.subjects (id, name, level, grade_chapters, free_chapters, is_published, sort_order)
values
  ('science-ol-en', 'Science (English medium)', 'O/L', '{"10": 20, "11": 15}', 1, true, 7)
on conflict (id) do update set grade_chapters = excluded.grade_chapters, name = excluded.name;
