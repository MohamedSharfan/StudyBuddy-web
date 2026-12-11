#!/usr/bin/env node
// Builds AI Panda's search index: splits every chapter into chunks, embeds them with Gemini (free tier)
// and stores them in Supabase (table panda_chunks, see supabase/migrations/20261210000017_panda_rag.sql).
//
//   npm run panda:index              embed new or changed chunks, delete chunks that no longer exist
//   npm run panda:index -- --dry-run show what would be indexed (no keys needed), write a sample file
//   npm run panda:index -- --limit 500   embed at most 500 chunks this run (handy on the free tier)
//   npm run panda:index -- --no-build    use generated/ as it is (by default the content is rebuilt first)
//
// Needs (in .env.local or the environment): NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, GEMINI_API_KEY.
// Safe to stop and re-run at any time: chunks already embedded with the same text are skipped.

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { spawnSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";

const ROOT = path.resolve(import.meta.dirname, "..");
const CHAPTERS = path.join(ROOT, "generated", "chapters");
const CATALOG = path.join(ROOT, "src", "generated", "catalog.json");

const args = process.argv.slice(2);
const DRY = args.includes("--dry-run");
const LIMIT = Number(args[args.indexOf("--limit") + 1]) || Infinity;

const EMBED_MODEL = process.env.PANDA_EMBED_MODEL || "gemini-embedding-001";
const DIMS = 768;
const MAX_CHARS = 1800; // per chunk; Tamil uses many tokens per character, so keep chunks modest
const BATCH = 50; // texts per Gemini batchEmbedContents call

// ───────────────────────── chunking ─────────────────────────

const clean = (s) =>
  String(s ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

/** Split long text at paragraph (then line, then sentence) boundaries into pieces of at most MAX_CHARS. */
function split(text, max = MAX_CHARS) {
  text = clean(text);
  if (text.length <= max) return text ? [text] : [];
  const out = [];
  let cur = "";
  const push = () => {
    if (cur.trim()) out.push(cur.trim());
    cur = "";
  };
  for (const para of text.split(/\n\n+/)) {
    const pieces = para.length > max ? para.split(/\n|(?<=[.!?।])\s+/) : [para];
    for (const p of pieces) {
      if (p.length > max) {
        push();
        for (let i = 0; i < p.length; i += max) out.push(p.slice(i, i + max));
        continue;
      }
      if (cur.length + p.length + 2 > max) push();
      cur += (cur ? "\n\n" : "") + p;
    }
  }
  push();
  return out;
}

const tableText = (rows, head) => [head, ...(rows ?? [])].filter(Boolean).map((r) => r.join(" | ")).join("\n");

/** Plain text of one Maths/Science notes block (diagrams are skipped: their alt text is in the notes anyway). */
function blockText(b) {
  if (!b || b.type === "diagram") return "";
  const parts = [];
  if (b.label) parts.push(`**${b.label}**`);
  if (b.text) parts.push(b.text);
  if (b.math) parts.push(b.math);
  if (b.aim) parts.push(`Aim: ${b.aim}`);
  if (b.materials?.length) parts.push(`Materials: ${b.materials.join(", ")}`);
  if (b.question) parts.push(`Question: ${b.question}`);
  if (b.steps?.length) parts.push(b.steps.map((s, i) => `${i + 1}. ${typeof s === "string" ? s : `${s.step}${s.reason ? ` (${s.reason})` : ""}`}`).join("\n"));
  if (b.table?.length) parts.push(tableText(b.table, b.head));
  if (b.items?.length) parts.push(b.items.map((i) => `- ${typeof i === "string" ? i : JSON.stringify(i)}`).join("\n"));
  if (b.observations) parts.push(`Observations: ${b.observations}`);
  if (b.conclusion) parts.push(`Conclusion: ${b.conclusion}`);
  if (b.explanation) parts.push(b.explanation);
  if (b.answer) parts.push(`Answer: ${b.answer}`);
  if (b.solution) parts.push(`Solution: ${b.solution}`);
  if (b.precautions?.length) parts.push(`Precautions: ${b.precautions.join("; ")}`);
  if (b.tip) parts.push(`Tip: ${b.tip}`);
  if (b.caption) parts.push(b.caption);
  return parts.join("\n");
}

const mcqText = (q) =>
  [
    q.question ?? q.prompt,
    (q.options ?? []).map((o) => `(${o.key}) ${o.text}`).join("\n"),
    `Answer: ${q.answerText ?? q.correct ?? q.answer ?? ""}`,
    q.explanation ? `Explanation: ${q.explanation}` : "",
  ]
    .filter(Boolean)
    .join("\n");

function chunksForChapter(ch, subject) {
  const out = [];
  const counters = {};
  const base = `/learn/${ch.subjectId}/${ch.grade}/${ch.number}`;
  // Tamil Grammar and Writing are listed as grades 20 and 21: name them instead ("Grammar · Topic 3").
  const section = subject.grades?.find((g) => g.grade === ch.grade)?.section;
  const where = section ? `${section.name} (Grade 10 & 11) · ${section.unit} ${ch.number}` : `Grade ${ch.grade} · Chapter ${ch.number}`;
  const ctx = (heading) => `O/L ${subject.name} · ${subject.medium} medium · ${where}: ${ch.title}${heading ? ` › ${heading}` : ""}`;
  const add = (kind, heading, text, tab, year = null) => {
    for (const piece of split(text)) {
      const n = (counters[kind] = (counters[kind] ?? 0) + 1);
      out.push({
        id: `${ch.id}:${kind}:${n}`,
        chapter_id: ch.id,
        subject_id: ch.subjectId,
        medium: subject.medium,
        grade: ch.grade,
        chapter: ch.number,
        chapter_title: ch.title,
        kind,
        year,
        heading: clean(heading).replace(/\*\*/g, "").slice(0, 300),
        context: ctx(clean(heading).replace(/\*\*/g, "")),
        content: piece,
        href: tab ? `${base}/${tab}` : base,
      });
    }
  };

  // Markdown notes (Islam, History; a short overview for Maths and Science), split at ## and ### headings.
  if (ch.notes?.body) {
    let h2 = "";
    for (const sec of ch.notes.body.split(/\n(?=#{2,3}\s)/)) {
      const m = sec.match(/^(#{2,3})\s+(.*)/);
      if (m && m[1] === "##") h2 = m[2];
      const heading = m ? (m[1] === "###" && h2 ? `${h2} › ${m[2]}` : m[2]) : ch.notes.title || ch.title;
      if (heading.startsWith("🎯")) continue; // learning objectives: no facts
      add("notes", heading, m ? sec.slice(m[0].length) : sec, "notes");
    }
  }

  // Maths and Science: the full structured notes (standard pathway, or the only one there is).
  const mx = ch.maths;
  if (mx) {
    const notes = mx.notes?.standard ?? Object.values(mx.notes ?? {}).find(Boolean);
    if (notes) {
      const intro = [notes.intro, notes.remember ? `Remember: ${notes.remember}` : "", ...(notes.before ?? []).map(blockText)].filter(Boolean).join("\n\n");
      if (intro) add("notes", "Introduction", intro, "notes");
      for (const c of notes.concepts ?? []) {
        const title = `${c.number ? `${c.number} ` : ""}${c.title}`;
        let text = "";
        for (const b of c.blocks ?? []) {
          if (["worked_example", "practice", "experiment"].includes(b.type)) {
            add(b.type === "experiment" ? "notes" : b.type, `${title} › ${b.label || b.type}`, blockText(b), "notes");
          } else {
            const t = blockText(b);
            if (t) text += (text ? "\n\n" : "") + t;
          }
        }
        if (text) add("notes", title, text, "notes");
      }
      const s = notes.summary;
      if (s) {
        const text = [
          s.points?.length ? `Key points:\n${s.points.map((p) => `- ${p}`).join("\n")}` : "",
          s.formulae?.length ? `Formulae:\n${s.formulae.map((p) => `- ${p}`).join("\n")}` : "",
          s.exam?.length ? `Exam focus:\n${s.exam.map((p) => `- ${p}`).join("\n")}` : "",
        ]
          .filter(Boolean)
          .join("\n\n");
        add("summary", "Chapter summary", text, "notes");
      }
    }
    const formulas = (mx.formulas ?? [])
      .map((f) => [`**${f.name}**: ${f.formula}`, f.symbols?.length ? `Symbols: ${f.symbols.join("; ")}` : "", f.when ? `When: ${f.when}` : "", f.example ? `Example: ${f.example}` : ""].filter(Boolean).join("\n"))
      .join("\n\n");
    if (formulas) add("formula", "Formulas", formulas, "formulas");
    for (const r of mx.revision ?? []) {
      const items = (r.items ?? []).map((i) => [i.heading, i.math, i.text, ...(i.lines ?? []).map((l) => `${l.label}: ${l.text}`)].filter(Boolean).join(" — ")).join("\n");
      add("summary", r.title || "Revision", items, "notes");
    }
    for (const p of mx.papers ?? []) {
      const heading = [p.year, p.paper && `Paper ${p.paper}`, p.part && `Part ${p.part}`, p.number && `Q${p.number}${p.subsection ?? ""}`].filter(Boolean).join(" · ");
      const text = [p.context, `Question: ${p.question}`, p.answer && `Answer: ${p.answer}`, p.explanation && `Explanation: ${p.explanation}`, p.marks && `Marks: ${p.marks}`].filter(Boolean).join("\n");
      add("past_structured", `Past paper ${heading}`, text, "past-papers", p.year ?? null);
    }
    for (const q of mx.paperMcq ?? []) {
      const year = Number(q.difficulty) || null;
      add("past_mcq", `Past paper ${q.difficulty ?? ""} · ${q.typeLabel ?? "MCQ"}`, mcqText(q), "past-papers", year);
    }
  }

  // Flashcards (both shapes), 15 cards per chunk.
  const seen = new Set();
  const cards = [...(ch.flashcards ?? []), ...(mx?.cards ?? [])].filter((c) => c.front && !seen.has(c.front) && seen.add(c.front));
  for (let i = 0; i < cards.length; i += 15)
    add("flashcards", "Flashcards", cards.slice(i, i + 15).map((c) => `- ${c.front} → ${c.back}`).join("\n"), "flashcards");

  // Islam / History past papers.
  for (const q of ch.pastPapers?.mcq ?? []) add("past_mcq", `Past paper ${q.yearLabel ?? q.year ?? ""} · ${q.reference ?? "MCQ"}`, mcqText(q), "past-papers", q.year ?? null);
  for (const q of ch.pastPapers?.structured ?? []) {
    const text = [`Question: ${q.question}`, q.answer && `Answer: ${q.answer}`, q.explanation && `Explanation: ${q.explanation}`, q.guidance && `Marking guidance: ${q.guidance}`, q.marks && `Marks: ${q.marks}`].filter(Boolean).join("\n");
    add("past_structured", q.heading || `Past paper ${q.year ?? ""}`, text, "past-papers", q.year ?? null);
  }

  for (const c of out) c.content_hash = crypto.createHash("sha1").update(`${EMBED_MODEL}\n${c.context}\n${c.content}`).digest("hex");
  return out;
}

// ───────────────────────── Gemini embeddings ─────────────────────────

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function normalize(v) {
  const n = Math.hypot(...v) || 1;
  return v.map((x) => x / n);
}

async function embedBatch(texts, key) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${EMBED_MODEL}:batchEmbedContents`;
  const body = {
    requests: texts.map((t) => ({
      model: `models/${EMBED_MODEL}`,
      content: { parts: [{ text: t }] },
      taskType: "RETRIEVAL_DOCUMENT",
      outputDimensionality: DIMS,
    })),
  };
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key }, body: JSON.stringify(body) });
    if (res.ok) {
      const json = await res.json();
      return json.embeddings.map((e) => normalize(e.values));
    }
    const text = await res.text();
    if ((res.status === 429 || res.status >= 500) && attempt <= 8) {
      const hinted = Number(text.match(/"retryDelay":\s*"(\d+)s"/)?.[1]);
      const wait = (hinted || Math.min(60, 5 * 2 ** attempt)) * 1000;
      console.log(`  Gemini ${res.status}, waiting ${Math.round(wait / 1000)}s (attempt ${attempt})…`);
      await sleep(wait);
      continue;
    }
    if (res.status === 429) throw new Error(`Gemini free quota used up for now (${res.status}). Run the script again later; it continues where it stopped.\n${text.slice(0, 400)}`);
    throw new Error(`Gemini embedding failed (${res.status}): ${text.slice(0, 400)}`);
  }
}

// ───────────────────────── main ─────────────────────────

// Always build the content first: an old generated/ folder (from before a subject was added) would otherwise leave
// whole subjects out of the index.
if (!args.includes("--no-build")) {
  console.log("Building content from content/ …");
  const r = spawnSync(process.execPath, [path.join(ROOT, "scripts", "build-content.mjs")], { stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

const catalog = JSON.parse(fs.readFileSync(CATALOG, "utf8"));
const subjects = new Map(catalog.subjects.map((s) => [s.id, s]));
const chunks = [];
for (const file of fs.readdirSync(CHAPTERS).sort()) {
  if (!file.endsWith(".json")) continue;
  const ch = JSON.parse(fs.readFileSync(path.join(CHAPTERS, file), "utf8"));
  const subject = subjects.get(ch.subjectId);
  if (!subject) continue;
  chunks.push(...chunksForChapter(ch, subject));
}

const byKind = {};
for (const c of chunks) byKind[c.kind] = (byKind[c.kind] ?? 0) + 1;
const chars = chunks.reduce((n, c) => n + c.content.length + c.context.length, 0);
console.log(`Panda index: ${chunks.length} chunks from ${new Set(chunks.map((c) => c.chapter_id)).size} chapters, ${(chars / 1e6).toFixed(1)}M characters`);
console.log("  by kind:", byKind);
const bySubject = {};
for (const c of chunks) bySubject[c.subject_id] = (bySubject[c.subject_id] ?? 0) + 1;
console.log("  by subject:", bySubject);

if (DRY) {
  const sampleFile = path.join(ROOT, "generated", "panda-chunks-sample.json");
  const sample = Object.values(Object.groupBy(chunks, (c) => `${c.subject_id}:${c.kind}`)).map((list) => list[Math.floor(list.length / 2)]);
  fs.writeFileSync(sampleFile, JSON.stringify(sample, null, 2));
  console.log(`Dry run: nothing embedded. A sample of each kind is in ${path.relative(ROOT, sampleFile)}`);
  process.exit(0);
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const GEMINI_KEY = process.env.GEMINI_API_KEY;
const missing = [!SUPABASE_URL && "NEXT_PUBLIC_SUPABASE_URL", !SERVICE_KEY && "SUPABASE_SERVICE_ROLE_KEY", !GEMINI_KEY && "GEMINI_API_KEY"].filter(Boolean);
if (missing.length) {
  console.error(`Missing ${missing.join(", ")}. Add them to .env.local (see .env.example).`);
  process.exit(1);
}

const db = createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });

// What's already indexed.
const existing = new Map();
for (let from = 0; ; from += 1000) {
  const { data, error } = await db.from("panda_chunks").select("id, content_hash").range(from, from + 999);
  if (error) {
    console.error(`Can't read panda_chunks: ${error.message}\nRun supabase/migrations/20261210000017_panda_rag.sql in the Supabase SQL editor first.`);
    process.exit(1);
  }
  for (const r of data) existing.set(r.id, r.content_hash);
  if (data.length < 1000) break;
}

const wanted = new Set(chunks.map((c) => c.id));
const stale = [...existing.keys()].filter((id) => !wanted.has(id));
for (let i = 0; i < stale.length; i += 200) {
  const { error } = await db.from("panda_chunks").delete().in("id", stale.slice(i, i + 200));
  if (error) throw new Error(`delete: ${error.message}`);
}
if (stale.length) console.log(`Removed ${stale.length} chunks that no longer exist.`);

// What's already in the index, per subject, so a missing subject is easy to see.
const upToDate = {};
for (const c of chunks) if (existing.get(c.id) === c.content_hash) upToDate[c.subject_id] = (upToDate[c.subject_id] ?? 0) + 1;
console.log("Already indexed, per subject:");
for (const [subject, total] of Object.entries(bySubject)) console.log(`  ${subject.padEnd(16)} ${String(upToDate[subject] ?? 0).padStart(5)} of ${total}`);

const todo = chunks.filter((c) => existing.get(c.id) !== c.content_hash).slice(0, LIMIT);
console.log(`${chunks.length - todo.length} chunks already up to date; embedding ${todo.length}${LIMIT < Infinity ? ` (limit ${LIMIT})` : ""}.`);

let done = 0;
const started = Date.now();
for (let i = 0; i < todo.length; i += BATCH) {
  const batch = todo.slice(i, i + BATCH);
  const vectors = await embedBatch(
    batch.map((c) => `${c.context}\n\n${c.content}`),
    GEMINI_KEY,
  );
  const rows = batch.map((c, j) => ({ ...c, embedding: JSON.stringify(vectors[j]), updated_at: new Date().toISOString() }));
  const { error } = await db.from("panda_chunks").upsert(rows);
  if (error) throw new Error(`upsert: ${error.message}`);
  done += batch.length;
  const mins = (Date.now() - started) / 60000;
  process.stdout.write(`\r  ${done}/${todo.length} embedded (${mins.toFixed(1)} min)   `);
}
console.log(`\nDone. ${chunks.length} chunks in the index.`);
