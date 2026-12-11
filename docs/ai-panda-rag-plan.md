# AI Panda: plan for a proper RAG tutor

Status: first version built on 2026-12-10, admins only. Written 2026-12-10.

## What was built: the free version

You asked for free services only, so the build differs from the plan below in these places:

| Plan below | Built |
|---|---|
| Claude Haiku rewrites the question | Gemini Flash-Lite (free), Groq `gpt-oss-20b` as backup |
| Claude Opus writes the answer, with citations | Gemini Flash (free), Groq `gpt-oss-120b` as backup. Sources are numbered in the prompt and the answer cites them as [1], [2]; the panel shows them as chips |
| Claude's web search tool | Tavily search API (free: 1,000 searches a month). Our code still decides: web search runs only when the best note is below the threshold |
| Paid embeddings | Gemini `gemini-embedding-001`, 768 dimensions (free tier) |
| Reranker | Not yet: hybrid search (vector + keywords, fused with RRF) only. Add one if the test set shows it's needed |
| ElevenLabs speech-to-text and voice | Groq Whisper `whisper-large-v3` (free) for speech-to-text; the browser's own voice for reading answers aloud. ElevenLabs' free plan doesn't allow commercial use |

Files: `supabase/migrations/20261210000017_panda_rag.sql`, `scripts/build-panda-index.mjs`, `src/lib/panda/*`, `src/app/api/panda/*`, `src/components/panda/PandaLauncher.tsx`, `src/app/admin/panda/page.tsx`. Setup steps are in the README under **AI Panda**.

Still to do from the plan: the test set and threshold tuning (section 6), and the rest of the student launch checklist (privacy policy line). Done: progress status while Panda works, a daily limit per student and a daily limit on AI answers for the whole site, a beta-students option, a privacy note in the chat, hint first, quiz me, follow-up buttons, lesson starters, photo questions, reuse of answers to the same question in other words, "Topics to revise" from quiz answers, and about 70 questions in the search check (Admin → AI Panda). There is no privacy policy page on the site yet.

## Goals

1. **Admins only while testing.** Students get Panda only after you've tested it and switch it on. Going live must not need a redeploy.
2. **Answers from our notes first.** Panda answers from our notes, flashcards and past papers first. It searches the web only when our material doesn't answer the question, with no limit on web searches.
3. **Understands Tamil, English and Thanglish** (Tamil written in English letters, mixed with English words).
4. **Voice:** speech-to-text that handles Tamil, English and Thanglish well, with spoken replies as an option.
5. **A floating Panda button on every page.** It opens a chat panel: a sheet on phones, a panel the size of a phone on laptops, never full screen. It uses the real StudyBuddy panda logo, not a drawn robot.
6. **Built as a proper RAG system:** indexed sources, hybrid search, reranking, citations, logging and evaluation.

---

## 1. Audit: what's there today

Files: `src/app/api/panda/route.ts`, `src/lib/panda.ts`, `src/components/PandaChat.tsx`, `src/app/(app)/panda/page.tsx`, `src/lib/config.ts` (`PANDA_ENABLED = false`).

**Verdict: it's an AI chat with a keyword lookup, not a proper RAG system.** The parts around the model are sound: streaming Claude replies, a server-side fallback when Claude declines, and a check that limits each student to the chapters they're allowed to open. The retrieval, which is the "R" in RAG, is the weak part.

| Area | Today | Problem |
|---|---|---|
| Search method | Checks whether each word of the question appears anywhere in a chunk (`haystack.includes(term)`), with a weight based on word length | No embeddings, no vector search, no ranking that accounts for how common a word is. "the" matches almost every English chunk, and "photosynthesis" never matches a chunk about ஒளித்தொகுப்பு (photosynthesis in Tamil) |
| Thanglish | Nothing handles it | The notes are in Tamil script or English. A Thanglish question like "oli thokuppu endral enna" shares no words with them, so it finds nothing relevant |
| Coverage | Indexes `notes.body` split at `##` headings, with each section cut at 2,400 characters, plus the flashcards (also cut at 2,400) | **About 22% of the chapter text is indexed** (1.9M of 8.6M characters). The detailed Maths and Science notes in `maths.notes`, the worked examples, the formula banks, and **all 6,000 past-paper questions** are not indexed. 146 sections are cut off partway |
| Where the index lives | Built in memory on each server's first request by reading all 344 chapter files (19 MB) | Slow first replies after every deploy or idle period, repeated on every Vercel instance |
| Relevance threshold | None: any chunk with a score above 0 counts | Irrelevant "notes" are almost always sent to Claude, which then grounds its answer on the wrong text |
| Follow-up questions | Joins the last two student messages into one search | Follow-ups like "explain the second one" search for the wrong thing |
| Sources | Only a 📌 "Revise" line written by the model | No clickable sources, so you can't check where an answer came from |
| Web search | None | A question the notes don't cover gets a general answer from the model's own knowledge |
| Rate limit | A `Map` in memory, 40 an hour | Resets on every restart and differs between instances |
| Logging and evaluation | None | No record of questions, retrieved chunks or answer quality, so you can't test properly before launch |
| Interface | A full page at `/panda` | You asked for a popup reachable from everywhere |
| On/off switch | A constant in the code | Turning it on means a redeploy, and there's no admins-only mode |

The corpus is about 8.6 million characters, much of it Tamil, which takes many more tokens than English. That's far too large to give Claude whole on every question, so retrieval is the right approach and has to be done properly.

---

## 2. Target architecture

This is the **Advanced RAG** design from the `rag-architecture` skill, plus the **Corrective RAG** web fallback from the `agentic-rag` skill. Each stage can be swapped out and measured on its own.

```
 INGESTION (offline script, never runs while a student waits)
 generated/chapters/*.json
   -> extract: notes sections, Maths/Science concepts and worked examples,
               formula banks, flashcards, past-paper Q+A
   -> chunk by heading (300-800 tokens); keep each worked example and past-paper Q+A whole
   -> add a context line ("O/L Science · Grade 10 · Ch 1 Biomolecules · Food tests")
   -> embed (multilingual model) -> Supabase table panda_chunks (pgvector + full-text)

 QUESTION PATH (/api/panda)
 who can use it (setting: off / admins / students)
   -> 1. understand the question (Claude Haiku 5.5, structured output)
         language: ta | en | thanglish
         standalone question (resolves follow-ups using the chat history)
         search_ta (Tamil script), search_en (English), key terms, likely subject
   -> 2. hybrid search in one Postgres function
         vector search (search_ta + search_en) + keyword search (full-text + trigram)
         limited to the chapters this student may open, boosted for the chapter they're on
         merged with reciprocal rank fusion -> top 30
   -> 3. rerank the top 30 down to 6 (multilingual reranker)
   -> 4. NOTES-FIRST GATE (Corrective RAG)
         top score >= threshold -> answer from our sources, web search NOT offered
         top score <  threshold -> offer Claude's web search tool (no limit), notes still included
   -> 5. answer: Claude Opus 5.5, streamed, sources passed as documents with citations on
   -> 6. log question, rewrites, chunk ids and scores, web used?, time taken, tokens, thumbs up/down
```

### 2.1 Ingestion (`scripts/build-panda-index.mjs`)
- **Sources:** everything in `generated/chapters/*.json`: `notes.body` sections; for Maths and Science, `maths.notes` concepts (text, worked examples with steps, practice questions with answers, experiments, summaries) and `maths.formulas`; flashcards; past papers (MCQs with the correct answer and explanation, structured questions with marking guidance, year). Quizzes stay out for now, because they repeat the notes.
- **Chunking** (`chunking-strategies`, `markdown-structured` skills): split at headings and keep the heading path, aiming for 300–800 tokens per chunk with a small overlap. Never split a worked example or a past-paper question from its answer. No cutting off at 2,400 characters.
- **Metadata on every chunk:** `subject_id`, `medium`, `grade`, `chapter` number, `chapter_id`, chapter title, heading path, `kind` (notes / worked_example / formula / flashcard / past_mcq / past_structured), `year`, `lang`, and a link to the right tab of the chapter.
- **Context line** (`contextual-retrieval` skill): put one line built from the metadata in front of each chunk, so a chunk that only says "test with Benedict's solution" still says which chapter and topic it belongs to. It's built from the metadata, so it adds no LLM cost.
- **Incremental:** each chunk stores a content hash, and re-running the script only embeds chunks that changed. Run it after content updates; it is not part of the Vercel build.

### 2.2 Storage (Supabase, no new database)
A new migration:
- `create extension if not exists vector;`
- `panda_chunks(id, chapter_id, subject_id, medium, grade, chapter, kind, year, lang, heading, context, content, href, content_hash, embedding vector(N), tsv tsvector, index_version, updated_at)`
- An HNSW index on `embedding`, GIN indexes on `tsv` and on a trigram of `content` (`pg_trgm`). Postgres has no Tamil stemmer, so the keyword side uses the `simple` configuration plus trigrams (`pgvector-advanced`, `hybrid-search` skills).
- A function `panda_search(q_embeddings, q_text, allowed_subjects, boost_chapter, k)` that runs the vector and keyword searches and merges them with reciprocal rank fusion in a single round trip.
- RLS: students can't read the table directly; only the server, with the service role, can.
- `panda_logs(id, user_id, created_at, question, lang, rewrites, chunk_ids, scores, used_web, web_queries, model, latency_ms, input_tokens, output_tokens, feedback)`, readable by admins only.

### 2.3 Thanglish, Tamil and English
Thanglish is the hardest part, so it's handled at two levels (`multilingual-embeddings` skill):
1. **Rewrite the question before searching** (Claude Haiku 5.5, about $0.0002 a question). Turn the question into Tamil script and English, plus the key syllabus terms in both. "oli thokuppu endral enna" becomes "ஒளித்தொகுப்பு என்றால் என்ன" plus "what is photosynthesis". Both are searched, so search quality no longer depends on whether the embedding model understands Thanglish.
2. **Use a multilingual embedding model, chosen by testing on our own questions.** The skill warns that several well-known APIs do noticeably worse on Tamil, so **we test before choosing**: run 2–3 hosted candidates (Voyage, Cohere's multilingual model, Google's Gemini embedding) on the test set in §2.8 and keep the best. Open models such as BGE-M3 are strong at Tamil but need a GPU server to run, so they're the fallback if every hosted one does badly.
3. **Reply language:** Panda answers in the language the student used. A Thanglish question gets a Thanglish reply, with the Tamil term in Tamil script where that helps.

### 2.4 Notes first, then the web
- The gate is in **our code**, not left to the model. If the reranker's top score clears a threshold (tuned on the test set), the web search tool isn't even sent to Claude, so it can't search when the notes already answer.
- Below the threshold, the request adds Claude's server-side web search tool (`web_search_20260318`) **without `max_uses`**, so searches aren't limited. Our notes are still included, and the prompt says: *use the notes first; search the web only for what they don't cover; label which parts came from the web.*
- Web results are treated as data, never as instructions, to protect against text on a web page trying to steer the model (`rag-security` skill). We can block domains that aren't suitable for school students.
- Every answer shows source chips: 📘 **Grade 10 · Ch 3 · Notes** (links to that tab) or 🌐 **site name** (opens the page).

### 2.5 Generation
- Claude Opus 5.5 (as today), streamed, keeping the server-side fallback for refusals that's already in the code. Sources go in as `document` blocks with **citations turned on**, so every statement can point back to the exact chunk it came from.
- A stable system prompt sent before the sources, with prompt caching. The existing persona carries over: an older sibling, exam-focused, never inventing Quran or hadith references.
- Guardrails (`rag-guardrails` skill): answers must be supported by the sources or clearly labelled as from the web; politely refuse questions off the syllabus or unsuitable for students; say "I couldn't find this" instead of guessing.
- Rough cost: about 6,000 input tokens and 700 output tokens on Opus 5.5 at $4 / $20 per million tokens is **about $0.04 a reply**, plus web search fees when the web is used. The logs will show the real figures.

### 2.6 Voice
1. **Speech to text, push to talk.** A mic button records in the browser (`MediaRecorder`) and sends the audio to `/api/panda/stt`, which sends it to a speech-to-text provider. **Recommended: ElevenLabs Scribe**, which supports Tamil and handles speech that mixes languages; you already have an ElevenLabs account. Compare it with OpenAI's `gpt-4o-transcribe` and Google's Chirp before deciding.
   - **Being honest about "perfect":** no speech-to-text system is perfect, especially for mixed Tamil and English. To get close:
     - pass a list of syllabus terms (ஈமான், Tawheed, Benedict's solution, …) as hints where the provider supports them;
     - clean up the transcript with the same Haiku rewrite step, so misheard terms are corrected against the syllabus list;
     - **show the transcript in the input box so the student can fix it before sending.**
   - Measure word error rate on about 50 recorded clips (Tamil, English and Thanglish, across all subjects), per provider, before choosing.
2. **Read-aloud replies:** a speaker toggle that streams the answer as speech with a multilingual ElevenLabs voice that can say both the Tamil and English parts.
3. **Later, hands-free voice mode:** continuous conversation with interruption, using ElevenLabs Agents with our RAG endpoint as the "custom LLM". This only comes after steps 1 and 2 work well.

### 2.7 The floating Panda (popup, every page)
- `PandaLauncher`, a client component: a round button showing the **real logo** through the existing `<Panda>` component (`public/studybuddy-logo.jpg`).
- **Where it's mounted:** `src/app/(app)/layout.tsx` and `src/app/admin/layout.tsx`. Both already load the signed-in user, so deciding whether to show it costs no extra request, and the root layout stays static.
- **Position:** bottom-right, in the same stack as the Focus Timer button (which sits at `bottom-[calc(5.25rem+safe-area)]` on phones and `lg:bottom-6` on laptops), so the two never overlap.
- **Panel size:**
  - phones (`< sm`): a bottom sheet about 85% of the screen height, full width, with rounded top corners and a drag handle;
  - tablets and laptops: a panel about 400 × 640 px anchored bottom-right. **Never full screen.**
  - It keeps the keyboard and focus inside while open, closes with Esc, respects the iPhone safe areas, and resizes when the on-screen keyboard opens.
- The conversation stays open while you move between pages (`sessionStorage`, as today). When the panel is opened from a chapter page, Panda knows that chapter and favours it in search.
- `/panda` redirects to the popup, which opens the panel.

### 2.8 Testing before students
- **Test set** (`rag-evaluation` skill): about 150 questions: 50 in Tamil, 50 in English and 50 in Thanglish, across Islam, History, Maths and Science. It includes about 20 that our notes **don't** cover (these should use the web) and about 10 that Panda should refuse. Each question records which chunks should be found.
- **Measures:** whether the right chunk is in the top 5 and how highly it ranks (retrieval); whether every cited claim is actually in its source; whether the web is used exactly when it should be; and the language of the reply.
- **Admin → Panda page:** recent questions, what was retrieved and the scores, whether the web was used, thumbs up/down and time taken. This is what you'll use while testing as an admin.
- Run the test set (`npm run panda:eval`) after every change to chunking, thresholds or models.

### 2.9 Who can use it
- A new setting in `site_settings`, `panda.audience`: `off` | `admins` | `students`. It's changed in **Admin → Settings → AI Panda**, with no redeploy (same pattern as the Premium switch).
- It starts at `admins`. Every Panda endpoint checks it on the server; hiding the button isn't the only protection.
- Students keep the existing chapter-access filter: Panda only searches chapters the student may open (Premium, level and medium).
- Before switching to `students`: replace the in-memory rate limit with a per-student daily limit in the database (you decide the number; web searches stay unlimited), add a cost total to the Admin → Panda page, and add a line about AI and voice processing to the privacy policy (questions go to Anthropic, the embedding provider and ElevenLabs).

---

## 3. Phases

| Phase | Delivers | Visible to |
|---|---|---|
| **0. Decide** | Embedding provider, speech-to-text provider, API keys added in Vercel (embedding, ElevenLabs; Anthropic is already there) | none |
| **1. Core RAG** | Migration (pgvector, `panda_chunks`, `panda_logs`, `panda_search`); indexing script covering all content; question rewriting; hybrid search; notes-first gate; web search; citations; `panda.audience` setting; floating launcher and responsive panel | Admins |
| **2. Quality** | Reranker; test set and eval script; tuned thresholds; Admin → Panda log page; thumbs up/down | Admins |
| **3. Voice** | Push-to-talk speech-to-text with an editable transcript; read-aloud replies; word error rate tested per provider | Admins |
| **4. Launch** | Per-student limits, cost totals, privacy line, then switch `panda.audience` to `students` | Students |
| **5. Later** | Hands-free voice mode, A/L content, extras such as quiz-me | Students |

## 4. Decisions needed from you
1. **Embedding provider:** shall I run a test of Voyage, Cohere and Gemini on our Tamil, English and Thanglish questions and pick the winner? Each needs an API key.
2. **Speech-to-text and voice:** ElevenLabs (your existing account) as the first choice, compared against OpenAI and Google?
3. **Message limit per student** when it opens to students (web searches stay unlimited, as you asked).
4. **Read-aloud replies:** on by default or off by default?
