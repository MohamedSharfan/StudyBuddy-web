# StudyBuddy Web

The website for **StudyBuddy** (Your virtual learning partner). It's the web version of the StudyBuddy app for Sri Lankan O/L and A/L students. Live subjects: **O/L Islam** and **O/L History** (Grade 10 & 11, **Tamil** and **English** mediums), **O/L Mathematics** (Grade 10 & 11, **Tamil** and **English** mediums) **O/L Science** (Grade 10 & 11, **Tamil** and **English** mediums) and **O/L Tamil** (language and literature, Grade 10 & 11, with Grammar and Writing: a common subject for **Tamil** and **English** medium students, taught in Tamil). More O/L subjects and the A/L streams come next.

- At sign-up, students only choose **O/L or A/L** (no grade or medium question; the medium they picked on the start screen is kept). Until A/L lessons launch (`AL_ENABLED` in `src/lib/config.ts`), A/L students use every O/L lesson and see a short "A/L lessons are on the way" note. When A/L is switched on, A/L students also pick their **stream**.
- **62 chapters**, each with four steps: **Notes** → **Flashcards** → **Quiz** → **Past papers** (2016–2025)
- Chapter list with progress for each step, and a chart of how often each chapter came up in past papers, so students know what to revise first
- Coins, streaks, ranks (Bronze → Champion) and badges, using the same rules as the app. *Switched off for now (`REWARDS_ENABLED` and `RANKS_ENABLED` in `src/lib/config.ts`): students just study, and chapter progress is still saved.*
- **AI Panda** tutor that answers from the notes (Claude API, or a notes-search fallback when no key is set). *Switched off for now (`PANDA_ENABLED` in `src/lib/config.ts`).*
- **Focus timer** (pomodoro), a focus reader for notes, and keyboard shortcuts in quizzes and flashcards
- Leaderboard for each level, with province and grade filters (off with ranks for now), public profiles, study-friend connections
- **Admin panel**: students, search, **StudyBuddy Premium** management, unlock/lock subjects, **reviews**, stats, settings, admins
- **Reviews**: students give StudyBuddy a star rating and a short review in a pop-up (once per device). Approved reviews show on the website as "StudyBuddy learner" reviews
- **StudyBuddy Premium** (switched on by an admin): the first 3 chapters of each grade are free (Islam is free throughout); History, Mathematics, Science and Tamil unlock with Premium, paid on WhatsApp and activated by an admin

Built with Next.js 15 (App Router), Tailwind CSS 4 and Supabase (Postgres, Auth and RLS).

## Free mode and Premium mode

One switch decides how the website works: **Admin → Settings → Premium package → Premium on**. No redeploy is needed.

| | Premium **off** (free mode) | Premium **on** |
|---|---|---|
| Chapters | Every chapter is open | The free chapters of each grade (3 by default; Islam all) are open. The rest show a lock and the Premium offer |
| Accounts | Hidden: no sign-in needed; coins, ranks, profiles and AI Panda lead back to the start screen | Log in with name, mobile number and PIN. Logged-in students get progress, coins, streaks, ranks, the leaderboard and their profile |
| Banner | "Enjoy 100% FREE access…" (`FREE_OFFER` in [`src/lib/config.ts`](src/lib/config.ts)) | "Exams Are Almost Here!" Premium banner |

Guests can always browse: students choose **O/L** then **Tamil or English medium** on the start screen (remembered in the `sb_medium` cookie). An **Ask a teacher** button on every study page opens WhatsApp (+94 76 739 3761) with the subject and chapter filled in. Admins can always sign in at `/login/admin` (email or Google) and use `/admin`. `AL_ENABLED` in config still keeps A/L as "coming soon".

---

## 1. Set up the database (Supabase)

The schema lives in [`supabase/migrations/`](supabase/migrations/). Run the files in order:

1. [`20261025000001_studybuddy_web_init.sql`](supabase/migrations/20261025000001_studybuddy_web_init.sql): tables, security rules and functions
2. [`20261025000002_levels_and_streams.sql`](supabase/migrations/20261025000002_levels_and_streams.sql): O/L / A/L level and A/L stream on profiles
3. [`20261030000003_islam_english_medium.sql`](supabase/migrations/20261030000003_islam_english_medium.sql): adds O/L Islam in the English medium
4. [`20261121000004_history.sql`](supabase/migrations/20261121000004_history.sql): adds O/L History (Tamil and English medium)
5. [`20261201000005_visitor_analytics.sql`](supabase/migrations/20261201000005_visitor_analytics.sql): website visitor analytics (Admin → Analytics)
6. [`20261204000006_maths_english.sql`](supabase/migrations/20261204000006_maths_english.sql): adds O/L Mathematics (English medium)
7. [`20261204000007_maths_tamil.sql`](supabase/migrations/20261204000007_maths_tamil.sql): adds O/L Mathematics (Tamil medium)
8. [`20261205000008_science_english.sql`](supabase/migrations/20261205000008_science_english.sql): adds O/L Science (English medium)
9. [`20261206000009_premium.sql`](supabase/migrations/20261206000009_premium.sql): StudyBuddy Premium (package setting, purchases, audit log, expiring unlocks, free chapters per subject). Premium starts **off**
10. [`20261206000010_live_students.sql`](supabase/migrations/20261206000010_live_students.sql): names and details of signed-in students online now (Admin → Analytics). Optional: without it the admin pages read them another way
11. [`20261206000011_level_only_signup.sql`](supabase/migrations/20261206000011_level_only_signup.sql): lets A/L students sign up without a stream (sign-up only asks O/L or A/L)
12. [`20261206000012_private_bank_details.sql`](supabase/migrations/20261206000012_private_bank_details.sql): keeps the bank details (Admin → Settings → Bank details) readable by admins only. **Run it before you type the bank details**
13. [`20261206000013_reviews.sql`](supabase/migrations/20261206000013_reviews.sql): student reviews and star ratings (Admin → Reviews). Until it runs, students aren't asked for reviews
14. [`20261207000014_analytics_cleanup.sql`](supabase/migrations/20261207000014_analytics_cleanup.sql): clears old visitor statistics by itself (page views after 120 days, visits after 400 days) so the free 500 MB database never fills up. Safe to run while students are online: it only adds a function
15. [`20261207000015_fewer_requests.sql`](supabase/migrations/20261207000015_fewer_requests.sql): reads the signed-in student in one database request instead of five, and lets later pages of a visit be counted without a Vercel function call. Safe to run while students are online: it only adds two functions. Until it runs, the website works as before
16. [`20261209000016_science_tamil.sql`](supabase/migrations/20261209000016_science_tamil.sql): adds O/L Science (Tamil medium) with the same free chapters as Science (English medium), adds it to the Premium package, and gives it to students whose Premium is active now (same end date). Safe to run while students are online: it only adds and updates a few rows
17. [`20261210000017_panda_rag.sql`](supabase/migrations/20261210000017_panda_rag.sql): the AI Panda's search index (see [AI Panda](#ai-panda))
18. [`20261210000018_tamil.sql`](supabase/migrations/20261210000018_tamil.sql): adds O/L Tamil (Grade 10 and 11 with 18 chapters each, Grammar with 33 topics and Writing with 16 skills; the first 3 of each are free), adds it to the Premium package, gives it to students whose Premium is active now (same end date), and lets a Grade 10 or 11 unlock open Grammar and Writing. Safe to run while students are online: it only adds and updates a few rows and replaces one function. Run it before Tamil goes live, or Tamil progress isn't saved
19. [`20261210000019_panda_limits.sql`](supabase/migrations/20261210000019_panda_limits.sql): an index that keeps AI Panda's per-student question limits fast. Safe to run while students are online: it only adds one index. Until it runs, the limits still work, only slower
20. [`20261211000020_phone_pin_login.sql`](supabase/migrations/20261211000020_phone_pin_login.sql): students log in with their name, mobile number and a 4-digit PIN (see [Student login](#student-login-name-mobile-number-and-pin)). **Run it, and set `SUPABASE_SERVICE_ROLE_KEY` in Vercel, before this version goes live**, or students can't log in. Safe to run while students are online: it only adds a table, an index and two admin functions

All files are safe to run more than once.

**Option A: SQL editor.** Open the Supabase dashboard → project `aczdsffdgvitgoqsqnih` → **SQL Editor**, paste each file and run it.

**Option B: Claude Code + Supabase MCP.** This repo already has a project-scoped Supabase MCP server in `.mcp.json`. Open a terminal `claude` session in this folder, run `/mcp`, authenticate **supabase**, and ask Claude to apply the migration.

### Make yourself an admin

Sign in to the website once, so your account exists. Then run this in the SQL editor:

```sql
insert into public.admin_users (user_id)
select id from auth.users where email = 'YOUR_EMAIL@gmail.com';
```

After that you can add more admins from **Admin → Settings**.

## 2. Turn on sign-in

### Student login: name, mobile number and PIN

Most O/L students have no email, so `/login` asks only for:

- **Create account:** their name, a mobile number (`07X XXX XXXX`, a parent's number is fine) and a 4-digit PIN, typed twice.
- **Log in:** the mobile number, the same name and the PIN. Brothers and sisters can share one number: the name tells their accounts apart. Names are matched without caring about capitals, extra spaces or dots.

How it works:

- The website's server creates the Supabase account with the service-role key, with a made-up email (`…@students.studybuddy.com.lk`) because Supabase needs one. No email is ever sent, and the made-up email is never shown. The number is saved as the student's mobile number (`student_private.phone`) and the name as their profile name, so changing either on the profile changes what they log in with.
- Only a scrypt hash of the PIN is kept, in `phone_logins`, which only the server can read.
- After 5 wrong PINs in a row the account waits 15 minutes (after 10: 1 hour, after 15: 24 hours). **Forgot your PIN?** opens WhatsApp to the tutor. Press **Reset PIN** on the student's page (**Admin → Students → the student**): they choose a new PIN at their next login, and any wait is cleared.
- **Older Google or email accounts** keep their progress: a student whose profile has a mobile number logs in with that number and their profile name, and the PIN they type the first time becomes their PIN. (Until then, anyone who knows both could set it, so reset the PIN if a student says someone else got in.)
- Admin accounts can't log in with a PIN.

Needs migration 20 and `SUPABASE_SERVICE_ROLE_KEY` (see [Environment variables](#3-environment-variables)). Without them the login page says that logging in isn't working and to message the tutor.

### Admin sign-in (email or Google)

Admins sign in at **`/login/admin`** (opening `/admin` while signed out goes there). It is not linked from the student pages. In Supabase → **Authentication**:

1. **Providers → Google**: enable it and paste your Google OAuth client ID and secret. You can reuse the Web client from the app.
2. **Providers → Email**: enabled by default (email + password).
3. **URL Configuration**:
   - Site URL: your live domain, e.g. `https://studybuddy.lk`
   - Redirect URLs: `http://localhost:3000/auth/callback` and `https://YOUR_DOMAIN/auth/callback`

**Forgot password?** on `/login/admin` emails a reset link that opens `/reset-password`. Supabase's built-in email service only sends a few emails an hour: for real use, add your own SMTP server under Authentication → **SMTP Settings**.

## 3. Environment variables

Copy `.env.example` to `.env.local` and fill it in:

| Variable | Where to find it |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Same page (the anon / publishable key) |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` locally, your domain in production |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API (the `service_role` key). Server-side only. **Needed for student login** (name, number and PIN) and AI Panda |
| `GEMINI_API_KEY` | AI Panda. Free key from Google AI Studio (aistudio.google.com → Get API key) |
| `GROQ_API_KEY` | AI Panda. Free key from console.groq.com → API Keys |
| `TAVILY_API_KEY` | AI Panda web search. Free key from app.tavily.com (1,000 searches a month) |

## 4. Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. `npm run dev` and `npm run build` rebuild the content automatically.

Dev mode compiles each page the first time you open it, so it feels slow. To see the real speed, run the production build:

```bash
npm run build
npm start
```

## 5. Deploy (Vercel recommended)

Import the GitHub repo into Vercel, add the environment variables above, and deploy. The build command is `npm run build`.

---

## Updating content

All study content is markdown in [`content/`](content/), in the same format as the files you prepared:

```
content/islam-ol/                ← Tamil medium
content/islam-ol-en/             ← English medium (same layout)
  grade-10/chapter-01/Notes.md
                      Flashcards.md
                      Quiz.md
                      PastPaper_Questions.md
  grade-11/chapter-01/...
  PastPapers_Index.md
  Questions_To_Verify.md        ← shown to admins under Admin → Content
```

Past-paper files can use either layout: the Tamil one (`Q1.` … `Correct Answer: B`) or the English one (`### A1.` … `**Correct answer:** B – …`). The build detects which one each file uses.

1. Edit or replace the files, keeping the same `Front:/Back:`, `Q1.` / `A.`–`D.` / `Correct Answer:` layout.
2. Run `npm run content` to check the counts (it prints chapters, questions and cards).
3. Commit and push. The next deploy publishes it.

### Mathematics (English medium)

Maths comes as a JSON package, not markdown:

```
content/maths-ol-en/StudyBuddy_Mathematics_English/
  Grade_10_English/Mathematics_Grade10_English_{Notes,Flashcards,Quizzes,Past_Papers,Formula_Bank}.json
  Grade_11_English/…
  Supporting_Technical_Assets/   ← navigation (pathway names), chapter index, diagrams, validation report, schema docs
content/maths-ol-en/build_src/   ← the generator that writes those JSON files (python -I build_src/build.py, then validate.py)
public/maths/diagrams/<asset_id>.svg   ← copy of Supporting_Technical_Assets/Diagram_Assets
```

- **Two pathways.** Every file holds a **Foundation** and a **Standard** pathway. Students pick one on the Maths page (or the switch on any chapter); it's remembered on the phone (`sb_pathway` cookie, Foundation by default). Notes, flashcards, quiz questions, past-paper working and formula notes follow the pathway.
- **Chapter steps** are the same as other subjects (Notes → Flashcards → Quiz → Past papers), plus a **Formulas** tab, and a **Formula bank** page per grade (`/subjects/maths-ol-en/formulas?grade=10`).
- **Quiz types:** multiple choice and true/false; typed numbers and fill-in-the-blank (marked against the accepted answers, see `src/lib/maths-check.ts`); problem solving (the student checks the answer and marks themselves). Hints and full working are shown.
- **Past papers:** 383 real Paper I and II questions (2016–2025) with the official answer, step-by-step working for the pathway, "how marks are awarded" and, where the paper had a figure, a description of it in words.
- **Maths notation** is plain Unicode (√ π θ ∠ △ x² AB̂C 2̄.3010 [2 8; 0 4]). [`MathText`](src/components/MathText.tsx) draws powers and subscripts, fractions, angle hats, bars and matrices (as grids); symbols use the **Noto Sans Math** font.

To update: replace the JSON files (and the SVGs in `public/maths/diagrams/` if diagrams changed), then `npm run content`.

### Mathematics (Tamil medium)

The Tamil medium is a separate subject (`maths-ol`) from its own JSON package, which uses a **different schema** from the English one (see its `Content_Schema_Documentation_Tamil.md`):

```
content/maths-ol/StudyBuddy_Mathematics_Tamil/
  Grade_10_Tamil/Mathematics_Grade10_Tamil_{Notes,Flashcards,Quizzes,Past_Papers,Formula_Bank}.json
  Grade_11_Tamil/…
  Supporting_Technical_Assets/   ← navigation, chapter index, glossary, diagrams, validation report, schema docs
public/maths/ta/<file>.svg      ← copy of Supporting_Technical_Assets/Diagram_Assets
```

`readMathsGradeTa()` in `scripts/build-content.mjs` turns it into the same shape as the English package, so both mediums use the same pages, design and fonts (Noto Sans Tamil for the text, Noto Sans Math for symbols). Differences:

- **Past papers are practice questions**, not the official wording: each shows the official reference (session, paper, part, question, marks), the **skill tested** and an original StudyBuddy question on that skill with its answer and working. The required notice is shown at the top of every Past papers page, and the 2021 (2022) Paper I entries say they are based on a translation of the English-medium paper.
- **Quiz:** numerical answers are marked with the package's tolerance (a decimal comma is accepted), short answers like `x = 4` or `(3x + 2)(3x − 2)` are marked automatically, and worded answers (proofs, reasons) are self-marked.
- Matrices are written `(a b ; c d)` and drawn as grids with round brackets.

To update: replace the JSON files (and the SVGs in `public/maths/ta/`), then `npm run content`.

### Science (Tamil and English medium)

Science English (`science-ol-en`) comes as ten JSON packages, one per grade and type, each with its own `docs/SCHEMA.md` and image manifest:

```
content/science-ol-en/Science_G{10,11}_EN_{Notes,Flashcards,Quizzes,PastPapers,RevisionBank}/
  data/*.json                         ← one file per chapter (past papers: by year)
  assets/images/image_manifest.json   ← asset id → file
  docs/SCHEMA.md
public/science/<relative_path>        ← the images (SVG/PNG), at the manifest's path without assets/images/
```

Science Tamil (`science-ol`) has the same ten files, schema and IDs in one package, with one image manifest:

```
content/science-ol/
  data_ta/Science_G{10,11}_TA_{Notes,Flashcards,Quizzes,PastPapers,RevisionBank}.json
  assets/images/image_manifest.json   ← asset id → file (Tamil labels, ids end in _ta)
  docs/SCHEMA.md, INTEGRATION.md, QUALITY_REPORT.md
public/science/ta/<relative_path>     ← the images, at the manifest's path without assets/images/
```

The Tamil past papers use the official Tamil-medium marking schemes. Where that scheme is misprinted or missing (38 parts, mainly 2021 Q7–8 and 2023 Q9), the answer is translated from the English-medium scheme and says so under the answer. The package was written with AI help and has not yet been proofread by a Tamil-medium Science teacher (see `content/science-ol/docs/QUALITY_REPORT.md`).

`readScienceGrade()` in `scripts/build-content.mjs` turns either medium into the same shape as Mathematics, so Science uses the same pages, pathway switch (Foundation / Standard) and design. Differences:

- **Notes** add "Before you begin", experiments (aim, materials, safety, method, observations, conclusion), chemical equations, vocabulary and a chapter summary.
- **Past papers** have two tabs: **MCQ practice** (Paper I, 2016–2025, marked automatically; 80% completes the step) and **Structured** (Paper II, with the official answer, mark breakdown and figures).
- **Revision bank** instead of a formula bank: formulae, equations, definitions, units, conversions, food tests, diagrams and common mistakes, per chapter (`Revision` tab) and per grade (`/subjects/science-ol-en/formulas?grade=10`).
- **Quiz:** typed answers accept the number without its unit (`20 N` → `20`) and a name without its bracket (`Carbon monoxide (CO)` → `CO`); long answers are self-marked.

The past papers are © Department of Examinations, Sri Lanka. Check you have permission to reuse them before a public release (see `content/science-ol-en/REPORT.md` and `content/science-ol/docs/QUALITY_REPORT.md`).

To update: replace the JSON files and the images in `public/science/` (Tamil: `public/science/ta/`), then `npm run content`.

### Tamil (language and literature)

`content/tamil-ol/json/` holds the StudyBuddy Tamil package: 20 JSON files (`01_Tamil_Grammar_Notes.json` … `20_Tamil_Writing_Practice_and_Past_Papers.json`), all with the same record schema (`note`, `flashcard`, `quiz_question`, `past_paper_question`, `writing_guidance`, `writing_practice`, `summary_exercise`). `readTamilGrade()` in `scripts/build-content.mjs` turns them into ordinary chapters (Notes, Flashcards, Quiz, Past papers tabs):

| Listed as | Chapters | From |
|---|---|---|
| Grade 10 | 1–9 textbook lessons (`G10-CH01`…), 10–18 literature lessons (`LIT01`–`LIT09`) | files 13–15, 05–08 |
| Grade 11 | 1–9 textbook lessons (`G11-CH01`…), 10–18 literature lessons (`LIT10`–`LIT18`) | files 16–18, 09–12 |
| Grammar (grade 20) | 33 topics `GR01`–`GR33`, for both grades | files 01–04 |
| Writing (grade 21) | 16 skills `WS01`–`WS16`, for both grades | files 19–20 |

Grammar and Writing are stored as grades 20 and 21 so they reuse every chapter page, lock and progress rule; the pages show their names ("Grammar · Topic 3"), never "Grade 20". An unlock of Grade 10 or 11 opens them too. Each lesson's past papers are the questions its `related_past_paper_ids` lists (Paper I MCQs in the MCQ practice, everything else under Structured). Short-answer and descriptive quiz items, and the writing practice tasks, are added to the end of the notes with their model answers. The essay bank in file 19 holds the same model answers as the past-paper essays, so it isn't shown twice. Tamil is a common subject: Tamil- and English-medium students both take it, but it is taught only in Tamil. So it is listed for every medium and its page has no medium switch (`oneMedium`). Its icon is `public/subjects/tamil.png`.

Answers say where they come from: only 2022 has the official marking scheme; the others are labelled "StudyBuddy Suggested Answer". 2020 and 2021 aren't in the package, and 2024 Paper III Q1 (i)–(vi) couldn't be read. The past papers are © Department of Examinations, Sri Lanka.

To update: replace the JSON files, then `npm run content`. The old markdown files in `content/tamil-ol/` aren't used.

### History pictures (picture questions)

O/L History Part II, Q1 (b) shows two pictures with four short questions each. The site has a **Picture questions** section for both mediums: every past-paper picture 2016–2025 with answers, and every textbook picture (except maps, which have the interactive map) with the facts to remember, a gallery and a "name the picture" test. The same pictures also appear inside the History notes.

```
content/history-ol/pictures/Grade_10_Picture_Notes.md          ← Tamil: "### 1. Chapter_01_Figure_01  (Figure)" + notes
content/history-ol-english/pictures/Grade_10_Picture_Notes.md  ← English
content/history-ol-english/Grade_10_Chapter_Wise_Past_Papers_English.md  ← used for the English picture questions
content/history-sources/       ← the Word catalogues and original past-paper images (not in git)
content/history-pictures.json  ← image sizes, written by the extract script
public/history/pictures/<ta|en>/<grade>/<id>.webp, public/history/past-papers/<year>/<file>.webp
```

The images come out of the Word catalogues (in the same order as the `###` entries of the matching `Picture_Notes.md`). When they change, put the new `.docx` files in `content/history-sources/` and run `python scripts/extract-history-pictures.py` (needs `pip install pillow`), then `npm run content`.

Locked chapters are never sent to the browser. The server checks access before it loads any chapter content.

**Adding a subject:** add `content/<subject-id>/grade-XX/chapter-YY/...`, add an entry to `SUBJECTS` in [`scripts/build-content.mjs`](scripts/build-content.mjs) with its `level` (`"O/L"` or `"A/L"`) and, for A/L, the `streams` that take it. Then insert a row into the `subjects` table with its chapter counts. Remove it from the "coming soon" lists in [`src/lib/levels.ts`](src/lib/levels.ts).

## Visitor analytics

**Admin → Analytics** shows who uses the website. It needs migration `20261201000005_visitor_analytics.sql`.

- **Real time**: visitors online now, pages being viewed, each live visitor's city, device, current page and time on site, and page views per minute. It refreshes every 10 seconds.
- **Students online now** (in Real time, and on the Overview page): every signed-in student with the website open, by name, with O/L or A/L, their mobile number (tap it to open WhatsApp), email, Premium status, the page they're on and how long they've been on the site. Visitors who aren't signed in show as guests. A student's own admin page says "Online now" or "Last seen …". Migration `20261206000010_live_students.sql` (run it after the Premium migration) makes this faster; without it the names still show.
- **For a date range** (today, 7, 30 or 90 days, 12 months): visitors, visits, page views, average visit length, returning visitors and bounce rate, each compared with the period before. Also visitors per day, busiest hours and days, most viewed pages, where visitors come from, countries, cities, medium, devices, browsers, visit length and how often visitors come back.
- **Latest visits**: open a visit to see every page the visitor opened and how long they stayed on each one.

How it counts: [`VisitTracker`](src/components/VisitTracker.tsx) in the root layout sends a page view on each page, a ping every 30 seconds while the tab is visible, and a "leave" when the tab is hidden. The events go to [`/api/track`](src/app/api/track/route.ts). A **visitor** is one browser, using an anonymous id kept on the device. A **visit** ends after 30 minutes without activity. Bots, `/admin` pages and signed-in admins are not counted. No IP addresses or cookies are used. Country and city come from Vercel's location headers, so they only appear on Vercel.

Tip: to see WhatsApp or Facebook shares in "Where visitors come from", share links with a tag, e.g. `https://YOUR_DOMAIN/?utm_source=whatsapp&utm_campaign=exam-week`.

## StudyBuddy Premium

**Switching it on** (once): run migration 9, then in **Admin → Settings**:

1. **Premium package**: set **Access until** (the last day of the exams), check the price (Rs. 500), the subjects (each medium is ticked separately: History, Mathematics and Science in Tamil and English, plus Tamil), the grades and the free chapters per subject (Islam: "Whole subject free"). Optional: offer start and end dates.
2. **Bank details** (run migration 12 first): bank, account name, account number and branch. Only admins can see them. They fill in the payment message you copy on the Premium pages.
3. **Contact**: the official WhatsApp number students message (empty: the tutor's number).
4. Tick **Premium on** and save. Locks, sign-in and the Premium banner appear straight away.

In Supabase → Authentication, enable **Google** and add the redirect URLs (section 2). Turning off **Confirm email** (Providers → Email) lets students who sign up with email continue straight away.

**How a student gets Premium**

1. They tap a locked chapter → the Premium offer (price, what's included, access date) → **Unlock Premium — Rs. 500**.
2. They log in, or create an account with their name, mobile number (a parent's number is fine) and a 4-digit PIN.
3. **Message the tutor on WhatsApp** opens a ready-made message with their name, mobile number and email. There are no codes to copy, and opening WhatsApp unlocks nothing.
4. You send the payment details on WhatsApp: press **Copy** on the payment message (on **Admin → Premium** and on each student's Premium page). It has the price, subjects, access date and your bank details from Settings. Students never see the bank details on the website.
5. When they have paid, open **Admin → Premium** (students who asked are at the top, and on the Overview), search their name, mobile number or email and press **Unlock**. Every subject in the package opens for them straight away, until the access date, and they see a welcome message. Send the "unlocked" message from the same page with one tap.

On **Admin → Premium** you can also change one student's access date or everyone's at once, lock a student again, and add notes. Everything is written to the student's history.

When the access date passes, the premium chapters lock again on their own (no job to run); progress stays, and the student sees "Your Premium Access Has Ended".

**History map marking and picture questions** (while Premium is on): the past-paper map questions (Part II, Q1 a) and picture questions (Q1 b) of the **newest 3 papers** (now 2023, 2024 and 2025) are free; older papers (2016–2022) open with Premium. When a new year's paper is added, the free years move with it (`FREE_PAST_YEARS` in `src/lib/progress.ts`). Textbook maps and textbook pictures follow their chapter's lock (the free chapters stay free). Inside a free chapter, picture questions from the older papers show as locked.

**Unlocking one subject by hand** still works: **Admin → Students** → the student → **Unlock** next to a subject. While Premium is on, a hand unlock lasts until the package's access date.

## Reviews

Needs migration `20261206000013_reviews.sql`.

- **When students are asked:** a pop-up asks "Enjoying StudyBuddy? 💜 Share what you love! Your words help other O/L students find StudyBuddy…": 1 to 5 stars, plus an optional review and name. It appears once per device (browser), 12 seconds after a page opens. **Existing users** (the device used StudyBuddy before, or a signed-in student) are asked on their next visit. **Brand-new visitors** are not asked on their first visit, only when they come back (after 30 minutes away). It never appears on the first visit, on sign-in pages, in the middle of a quiz, flashcards or map practice, or over another pop-up. Whether the student sends a review or taps **Maybe later**, that device is never asked again. Students can still use the **Write a review** button in the reviews section, or the **Reviews** item in the side menu (computers).
- **Asking more students now:** Admin → Reviews has a ready WhatsApp message with the link `https://studybuddy.com.lk/reviews?review=1`, which opens the review form straight away. **Try the pop-up** opens it for you.
- **Admin → Reviews** (the menu shows how many are waiting): **Approve** shows a review on the website, **Don't show** keeps it off, **Delete** removes it. You can hide an approved review again later. Reviews from signed-in students show who wrote them; the website never does.
- **On the website:** "What StudyBuddy learners say" is on the start page and the Subjects page (before the first approved review it says "No reviews yet. Be the first…" with a **Write a review** button). Approved reviews with words appear there with the average rating, and all of them on `/reviews`. Each shows the stars, the review and the name the student typed (or "StudyBuddy learner"). Approved star-only ratings count in the average. Approving or hiding shows on the website straight away.
- One review per device, and at most 60 new reviews an hour across the website, so nobody can flood it.

## Busy days on the free plans

The website is built to stay up on the free Supabase and Vercel plans with around 100 students studying at the same time:

- **Links don't prefetch.** Every page reads the student's session, so a prefetch is a full server request. Links come from `@/components/ui/Link`, which turns prefetching off (a lint rule stops `next/link` from coming back). One page view is one server request.
- **The visitor heartbeat goes straight to Supabase.** The "still here" ping every 30 seconds calls `track_visit()` directly, so it costs no Vercel function call. Only page views and "left the page" go through `/api/track`.
- **Old visitor statistics are cleared by themselves** (`prune_visitor_analytics()`, migration 14), so the 500 MB database never fills up. A full free-plan database goes read-only, and then sign-ups and progress would stop working.
- **A database hiccup never sticks.** Site settings are cached for 10 minutes, but a failed read is never cached (before, one failed read could switch Premium and sign-in off for 10 minutes). Server requests to Supabase give up after 8 seconds instead of hanging the page, and a page that fails shows a **Try again** screen.
- **Pictures are cached on the phone** for a day, so returning students don't download them again.
- **Notes are turned into a page once per server, not once per visit.** Formatting a chapter's notes was three quarters of a notes page's server time; the result is kept (`components/Markdown.tsx`).
- **The sign-in check is skipped while it's still fresh.** The middleware reads when the student's sign-in runs out and only refreshes it in the last 5 minutes (every page still checks the sign-in itself).
- **One database request for the student** (`viewer_state()`, migration 15) instead of five on every page.
- **One Vercel function call per visit for analytics**: the first page goes through `/api/track` (device, browser, location, signed-in student); later pages go straight to the database (`track_page()`).

Measured on the same pages (signed in): a notes page went from 58 ms to 16 ms of server time, a quiz from 22 ms to 10 ms, a subject page from 16 ms to 12 ms.

Check these in the dashboards before a busy day:

1. **Vercel → Settings → Environment Variables.** `SUPABASE_SERVICE_ROLE_KEY` must be set, or students can't log in or create accounts.
2. **Supabase → Reports / Database size.** It should stay well under 500 MB.
3. **Vercel → Usage.** Function invocations and edge requests should stay well under the Hobby limits.
4. **Supabase pauses a free project after 7 days without visits.** It isn't a worry while students use it every day.

## AI Panda

AI Panda is the study assistant behind the round Panda button at the bottom right of every page. It is a RAG system: it answers from StudyBuddy's own notes, worked examples, formulas, flashcards and past papers, and cites them. Only when the notes don't cover a question does it search the web, and web sources are labelled. It understands Tamil, English and Thanglish (Tamil typed in English letters), and students can ask by voice.

How a question is answered (`src/app/api/panda/route.ts`):

0. **Reuse.** If the same first question was answered well from the notes in the last 7 days (no error, no 👎), with the same lesson open, that answer is sent again with no AI calls. The same question in other words is caught after step 1, by its clear English form and reply language, saving the search and the answer. Requests for practice questions are never reused, and "Try again" always writes a new answer.
1. **Understand.** A fast model rewrites the question into a stand-alone question and search phrases in English and Tamil (so "photosynthesis na enna" finds the Tamil notes on ஒளித்தொகுப்பு), and says which subject it is about.
2. **Search the notes.** `panda_search()` in Supabase combines meaning search (pgvector, Gemini embeddings) with word search, and favours the chapter the student has open. The results are re-ranked for the question: the subject it is about, notes in the student's medium, lesson notes for "explain" and past papers for "give me questions". Students only get chunks from chapters they can open; if the best match is in a chapter they haven't unlocked, Panda teaches the idea itself and links that chapter (🔒).
3. **Check the notes (corrective RAG).** If the best note clearly matches (similarity 0.80 or more, in the right subject), Panda uses the notes close to it. Otherwise a fast model reads the top notes, keeps only the ones that answer the question and says whether they are enough. If not, Panda also searches the web with Tavily.
4. **Answer.** Gemini writes the answer. If Gemini is busy or out of free quota, Groq answers instead. Every question is logged in `panda_logs` with how long each step took.

While Panda works, the reply shows what it is doing ("Reading your question…", "Looking in your notes…", "Checking the notes…", "Searching the web…", "Writing the answer…"), so students aren't left looking at a blank reply.

Limits (admins have none; days start at midnight Sri Lanka time):
- **Per student:** 40 questions an hour (`PANDA_HOURLY_LIMIT`) and a daily limit set in **Admin → AI Panda** (30 to start). Students see how many questions they have left once 5 or fewer remain.
- **Whole site:** a daily limit on AI answers, also in **Admin → AI Panda** (500 to start), so the free AI quota doesn't run out in the middle of the day. When it's reached, students get a friendly "Panda is resting, back after midnight" message. Reused answers don't count. The Admin → AI Panda page shows today's count.
- Set either daily limit to 0 for no limit.

Query embeddings and question understanding are cached in memory, so repeated questions cost fewer free calls.

**For students:**
- **Lesson starters.** Opened on a lesson page, Panda offers questions about that lesson (main ideas, quiz me, past-paper questions, key terms), and the server tells Panda which lesson "this chapter" means.
- **Hint first.** When a student asks Panda to solve one exercise for them, Panda names the method, does the first step and asks them to try the next one. "Show me the full working" gives the whole answer.
- **Quiz me.** One question at a time (past-paper questions where there are some), each answer marked ✅ / 🟡 / ❌ with a short reason, and a score after 5.
- **Topics to revise.** Each quiz answer Panda marks is saved in `panda_logs` with its lesson. When Panda opens on an empty chat, it lists up to 3 lessons from the last 30 days where the student got more quiz answers wrong than right, with a link to the notes and a "Quiz me again" button (`src/lib/panda/progress.ts`). Quizzes give no coins, so they can't be used to farm rewards.
- **One-tap follow-ups** under the latest answer: simpler, an example, quiz me, and the other language.
- **Photo of a question.** The camera button sends a photo (shrunk on the phone first) to Gemini, which copies the question into the message box for the student to check before sending. It counts as one question towards the daily limits.
- **Privacy note** on Panda's welcome screen: questions, voice and photos go to Google Gemini, Groq and Tavily, so students shouldn't share personal details.

**Opening Panda to students, step by step:** pick "Admins and beta students" in Admin → AI Panda, add a few student codes, read their questions and 👍 / 👎 on the same page for a week or two, then pick "Every signed-in student".

**Checking the search.** **Admin → AI Panda → Search check** runs about 70 known questions (English, Tamil, Thanglish, across every subject, in `src/lib/panda/eval.ts`, one language at a time) through the search and shows how often the right chapter comes first, in the top 3 and top 5, per language. Run it after re-building the index, and add any question Panda got wrong to the list.

Voice: the mic records the question and Groq Whisper turns it into text the student can fix before sending. Answers can be read aloud with the browser's own voice (free, works offline on most phones).

**Setup**

1. Run `supabase/migrations/20261210000017_panda_rag.sql` in the Supabase SQL editor.
2. Add `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `GROQ_API_KEY` and `TAVILY_API_KEY` to `.env.local` and to Vercel (Settings → Environment Variables), then redeploy.
3. Build the notes index from your computer: `npm run panda:index`. It rebuilds the content first, then splits every chapter into about 14,500 chunks and embeds them with Gemini's free tier. The free tier is slow, so the first run can take a few hours; if it stops, run it again and it continues where it left off. After you change content, run it again: only changed chunks are embedded. `npm run panda:index -- --dry-run` shows the chunks without calling Gemini. Each run prints how many chunks of each subject are already indexed.
4. **Admin → AI Panda** shows whether everything is set up, lets you choose who can use Panda (admins only while testing, admins and a list of beta students, every student, or nobody) and the daily limits, and lists recent questions with how Panda read them, which sources it used and whether it needed the web.

All the services have free plans with daily or monthly limits. If they run out, Panda says so instead of failing silently.

## Security model (Supabase RLS)

- Students can edit only safe profile fields. Coins, rank, streak and badges change only through the `award_activity()` function, which also checks chapter access.
- `subject_unlocks` can only be written by admins, through `admin_set_unlock()` and the `admin_premium_*` functions. Chapter access (`can_access_chapter()`) checks the free chapters, the unlock's grades and its expiry on the server, so locked notes, quizzes and past papers are never sent to the browser.
- Students can read their own Premium purchase (reference and status) but not the admin notes or bank reference, and can only create one through `premium_start()`, which needs their mobile number. Only admins verify, activate, extend or revoke.
- Emails and phone numbers live in `student_private`, readable only by the student themselves and by admins.
- Admin functions check `is_admin()` on the server.

## Project layout

```
src/app/            routes: landing, (app) student area, admin/, api/panda
src/components/     ChapterList, QuizRunner, FlashcardDeck, ExamVault, NoteReader, …
src/lib/            catalog, levels (O/L, A/L streams), content loader, session, progress, gamification, panda/ (RAG)
scripts/            build-content.mjs (markdown → JSON), build-panda-index.mjs (Panda notes index)
supabase/           SQL migrations
content/            study material (markdown)
```
