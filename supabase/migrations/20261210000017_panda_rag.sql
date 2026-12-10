-- AI Panda: retrieval index (pgvector + full-text) and question logs.
--
-- panda_chunks holds every piece of study content Panda can quote, with a Gemini embedding (768 dimensions).
-- It is filled by `npm run panda:index` (scripts/build-panda-index.mjs) and read only by the server with the
-- service-role key: students and the anon key can't read it, so locked Premium chapters never leak through it.

create extension if not exists vector;
create extension if not exists pg_trgm;

create table if not exists public.panda_chunks (
  id text primary key,                 -- "<chapter_id>:<kind>:<n>"
  chapter_id text not null,
  subject_id text not null,
  medium text not null,
  grade int not null,
  chapter int not null,
  chapter_title text not null,
  kind text not null,                  -- notes | worked_example | practice | formula | flashcards | past_mcq | past_structured | summary
  year int,
  heading text not null default '',
  context text not null default '',    -- "O/L Science · English medium · Grade 10 · Chapter 1: Biomolecules › Carbohydrates"
  content text not null,
  href text not null,                  -- chapter tab to open, e.g. /learn/science-ol-en/10/1/notes
  content_hash text not null,
  embedding vector(768),
  tsv tsvector generated always as (to_tsvector('simple', coalesce(heading, '') || ' ' || content)) stored,
  updated_at timestamptz not null default now()
);

create index if not exists panda_chunks_embedding_idx on public.panda_chunks using hnsw (embedding vector_cosine_ops);
create index if not exists panda_chunks_tsv_idx on public.panda_chunks using gin (tsv);
create index if not exists panda_chunks_trgm_idx on public.panda_chunks using gin (content gin_trgm_ops);
create index if not exists panda_chunks_subject_idx on public.panda_chunks (subject_id, grade, chapter);

alter table public.panda_chunks enable row level security;
-- No policies: only the service role (which bypasses RLS) can read or write.

-- Hybrid search: vector similarity for each query embedding, plus keywords (full-text phrases and substring
-- matches, which also catch Tamil words with different endings), merged with reciprocal rank fusion (k = 60).
-- Limited to the subjects given; the server also checks each chapter against what the student may open.
create or replace function public.panda_search(
  p_embeddings jsonb,          -- JSON array of 768-number arrays (one per query rewrite); may be empty
  p_keywords text[],           -- key terms in Tamil and English; may be empty
  p_subjects text[],           -- subjects this student may read
  p_boost_chapter text default null,
  p_limit int default 30
)
returns table (id text, similarity real, keyword_rank real, score real)
language sql
stable
set search_path = public
as $$
  with q as (
    select (e.value)::text::vector(768) as v
    from jsonb_array_elements(coalesce(p_embeddings, '[]'::jsonb)) e
  ),
  vec as (
    select c.id, max(c.sim)::real as similarity
    from q
    cross join lateral (
      select pc.id, 1 - (pc.embedding <=> q.v) as sim
      from public.panda_chunks pc
      where pc.subject_id = any(p_subjects) and pc.embedding is not null
      order by pc.embedding <=> q.v
      limit 40
    ) c
    group by c.id
  ),
  vec_ranked as (
    select vec.id, vec.similarity, row_number() over (order by vec.similarity desc) as r from vec
  ),
  terms as (
    select array_agg(t) as list,
      websearch_to_tsquery('simple', string_agg('"' || t || '"', ' or ')) as tsq
    from unnest(coalesce(p_keywords, '{}'::text[])) t
    where length(t) >= 2
  ),
  kw as (
    select pc.id,
      (ts_rank(pc.tsv, terms.tsq)
        + 0.2 * (select count(*) from unnest(terms.list) t where pc.content ilike '%' || t || '%'))::real as rank
    from public.panda_chunks pc, terms
    where terms.list is not null
      and pc.subject_id = any(p_subjects)
      and (pc.tsv @@ terms.tsq or pc.content ilike any (select '%' || t || '%' from unnest(terms.list) t))
    order by rank desc
    limit 40
  ),
  kw_ranked as (
    select kw.id, kw.rank, row_number() over (order by kw.rank desc) as r from kw
  ),
  fused as (
    select coalesce(v.id, k.id) as id,
      v.similarity,
      k.rank as keyword_rank,
      (coalesce(1.0 / (60 + v.r), 0) + coalesce(1.0 / (60 + k.r), 0))::real as score
    from vec_ranked v
    full outer join kw_ranked k on k.id = v.id
  )
  select f.id, f.similarity, f.keyword_rank,
    (f.score * case when p_boost_chapter is not null and split_part(f.id, ':', 1) = p_boost_chapter then 1.1 else 1 end)::real as score
  from fused f
  order by score desc
  limit p_limit;
$$;

revoke all on function public.panda_search(jsonb, text[], text[], text, int) from public, anon, authenticated;

-- One row per question Panda answers. Admins read them in Admin → AI Panda.
create table if not exists public.panda_logs (
  id uuid primary key,
  user_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  question text not null,
  lang text,
  rewrites jsonb,
  chunk_ids text[],
  top_similarity real,
  used_web boolean not null default false,
  web_query text,
  web_error text,
  provider text,
  model text,
  answer text,
  latency_ms int,
  error text,
  feedback smallint                  -- 1 helpful, -1 not helpful
);
create index if not exists panda_logs_created_idx on public.panda_logs (created_at desc);

alter table public.panda_logs enable row level security;
drop policy if exists panda_logs_admin_read on public.panda_logs;
create policy panda_logs_admin_read on public.panda_logs for select to authenticated using (public.is_admin());

-- Who can use Panda: 'off' | 'admins' | 'students'. Starts with admins only.
insert into public.site_settings (key, value)
values ('panda', '{"audience": "admins", "minSimilarity": 0.68}'::jsonb)
on conflict (key) do nothing;
