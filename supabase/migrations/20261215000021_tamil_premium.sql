-- Tamil Language and Literature only. Grade unlocks and existing purchases are unchanged.
update public.subjects
set free_chapters = 0
where id = 'tamil-ol' and free_chapters <> 0;
