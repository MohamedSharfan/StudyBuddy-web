-- AI Panda daily limits: questions per student a day, and AI answers a day for the whole site
-- (set in Admin → AI Panda; counted from panda_logs).
-- This index keeps the per-student counts (last hour, today) fast as the log grows.
-- Safe to run while students are online: it only adds one index. Until it runs, the limits still work, only slower.
-- Safe to run more than once.

create index if not exists panda_logs_user_created_idx on public.panda_logs (user_id, created_at desc);
