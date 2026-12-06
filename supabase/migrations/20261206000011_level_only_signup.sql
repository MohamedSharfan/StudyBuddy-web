-- Sign-up asks only "O/L or A/L": no grade, medium or A/L stream questions.
-- An A/L student can now be saved without a stream (they choose one later, when A/L subjects open).
-- Safe to run more than once.

alter table public.profiles drop constraint if exists stream_valid;
alter table public.profiles add constraint stream_valid check (
  (education_level = 'O/L' and stream is null and grade in (10, 11))
  or (education_level = 'A/L' and grade in (12, 13)
      and (stream is null or stream in ('physical', 'biology', 'commerce', 'arts', 'technology')))
);
