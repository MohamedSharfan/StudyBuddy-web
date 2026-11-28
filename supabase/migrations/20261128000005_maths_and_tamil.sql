-- O/L Tamil language & literature (35 topics, listed under grade 10 as "Grade 10 & 11"). Chapter 1 is free.
-- Safe to run more than once.

insert into public.subjects (id, name, level, grade_chapters, free_chapters, is_published, sort_order)
values
  ('tamil-ol', 'Tamil (Tamil medium)', 'O/L', '{"10": 35}', 1, true, 5)
on conflict (id) do update set grade_chapters = excluded.grade_chapters, name = excluded.name;
