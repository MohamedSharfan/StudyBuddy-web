// Parses the markdown in /content into structured JSON the site renders.
//   content/<subject>/grade-XX/chapter-YY/{Notes,Flashcards,Quiz,PastPaper_Questions}.md
//   or, for layout "grade-files" (History), one file per grade and type — see readGradeFiles().
//   or, for layout "maths-json" (Mathematics), the JSON package with Foundation/Standard pathways — see readMathsGrade().
// Past papers come in two layouts: the Tamil "Q1. … Correct Answer: B" layout and the
// English "### A1. … **Correct answer:** B – …" layout. The parser detects which one a file uses.
// Output:
//   src/generated/catalog.json        – lightweight index (titles, counts) safe for the client
//   generated/chapters/<id>.json      – full chapter payloads, read server-side only
//   generated/map-guides/<id>.json    – History map-learning guides per grade (markdown)
//   generated/pictures/<id>.json      – History picture study: textbook pictures per chapter + past-paper picture questions
//
// To update content: replace the markdown files and run `npm run content` (dev/build do it automatically).

import fs from "node:fs";
import path from "node:path";
import { addMathsWidgets, withoutWidgets } from "./maths-widgets.mjs";
import { mergePathways } from "./maths-merge.mjs";
import { reviseNotes } from "./maths-revise.mjs";
import { stepWorkings } from "./maths-steps.mjs";
import { mergeScienceNotes } from "./science-merge.mjs";
import { addScienceWidgets } from "./science-widgets.mjs";
import { tamilReading } from "./tamil-reading.mjs";
import { ENGLISH_SECTION, ENGLISH_WRITING, englishGrades, englishPackage, readEnglishGrade, writeEnglishPapers } from "./english-content.mjs";

const ROOT = process.cwd();
const CONTENT = path.join(ROOT, "content");
const OUT_CHAPTERS = path.join(ROOT, "generated", "chapters");
const OUT_CATALOG = path.join(ROOT, "src", "generated", "catalog.json");
const OUT_GUIDES = path.join(ROOT, "generated", "map-guides");
const OUT_PICTURES = path.join(ROOT, "generated", "pictures");
const OUT_ENGLISH_PAPERS = path.join(ROOT, "generated", "english", "papers.json");

// Subjects the site knows about. Add a new folder in /content and an entry here.
// level is "O/L" or "A/L". For A/L subjects, `streams` limits who sees it
// (physical, biology, commerce, arts, technology); leave it empty for every stream.
const SUBJECTS = [
  {
    id: "islam-ol",
    name: "Islam",
    nameLocal: "இஸ்லாம்",
    level: "O/L",
    streams: [],
    icon: "islam",
    medium: "Tamil",
    tagline: "Grade 10 & 11 · Tamil medium",
    color: "#8B5CF6",
    freeChapters: 1, // chapters 1..N of each grade are open without unlocking
    lang: "ta",
    pastPaperNote:
      "Past-paper questions are from the Sri Lankan O/L Islam I & II papers from 2016–2025 (Tamil medium).",
    relatedHeading: "தொடர்புடைய பிற வினாக்கள்",
  },
  {
    id: "islam-ol-en",
    name: "Islam",
    nameLocal: "",
    level: "O/L",
    streams: [],
    icon: "islam",
    medium: "English",
    tagline: "Grade 10 & 11 · English medium",
    color: "#8B5CF6",
    freeChapters: 1,
    lang: "en",
    pastPaperNote:
      "English-medium study questions use English renderings of Sri Lankan O/L Islam I & II papers from 2016–2025.",
    relatedHeading: "Related questions in other chapters",
  },
  // History comes as one file per grade and type ("grade 10/Notes grade 10.md", …), split into units here.
  {
    id: "history-ol",
    dir: "history-ol",
    layout: "grade-files",
    name: "History",
    nameLocal: "வரலாறு",
    level: "O/L",
    streams: [],
    icon: "history",
    medium: "Tamil",
    tagline: "Grade 10 & 11 · Tamil medium",
    color: "#8B5CF6",
    freeChapters: 1,
    lang: "ta",
    maps: true,
    pastPaperNote:
      "Past-paper questions are from the Sri Lankan O/L History papers from 2016–2025 (Tamil medium).",
    relatedHeading: "தொடர்புடைய பிற வினாக்கள்",
  },
  {
    id: "history-ol-en",
    dir: "history-ol-english",
    layout: "grade-files",
    name: "History",
    nameLocal: "",
    level: "O/L",
    streams: [],
    icon: "history",
    medium: "English",
    tagline: "Grade 10 & 11 · English medium",
    color: "#8B5CF6",
    freeChapters: 1,
    lang: "en",
    maps: true,
    pastPaperNote:
      "Past-paper questions are English renderings of the Sri Lankan O/L History papers from 2016–2025.",
    relatedHeading: "Related questions in other chapters",
  },
  // Mathematics comes as JSON (one file per grade and section), with a Foundation and a Standard pathway — see readMathsGrade().
  {
    id: "maths-ol",
    dir: "maths-ol/StudyBuddy_Mathematics_Tamil",
    layout: "maths-json-ta",
    name: "Mathematics",
    nameLocal: "கணிதம்",
    level: "O/L",
    streams: [],
    icon: "maths",
    medium: "Tamil",
    tagline: "Grade 10 & 11 · Tamil medium",
    color: "#8B5CF6",
    freeChapters: 1,
    lang: "ta",
    pastPaperNote:
      "Practice questions are original StudyBuddy variants of official G.C.E. O/L questions (2016–2025): different numbers, the same skill. The official papers © Department of Examinations, Sri Lanka.",
    relatedHeading: "தொடர்புடைய பிற வினாக்கள்",
  },
  {
    id: "maths-ol-en",
    dir: "maths-ol-en/StudyBuddy_Mathematics_English",
    layout: "maths-json",
    name: "Mathematics",
    nameLocal: "",
    level: "O/L",
    streams: [],
    icon: "maths",
    medium: "English",
    tagline: "Grade 10 & 11 · English medium",
    color: "#8B5CF6",
    freeChapters: 1,
    lang: "en",
    pastPaperNote:
      "Questions are from the Sri Lankan O/L Mathematics Paper I and Paper II from 2016–2025, with answers from the official marking schemes and evaluation reports.",
    relatedHeading: "Related questions in other chapters",
  },
  // Science comes as ten JSON files (grade × category) with Foundation / Standard pathways — see readScienceGrade().
  // Tamil medium: one package with every file in data_ta/ and one image manifest; images in public/science/ta/.
  {
    id: "science-ol",
    dir: "science-ol",
    layout: "science-json",
    sciencePackage: { code: "TA", data: "data_ta", images: "ta" },
    name: "Science",
    nameLocal: "விஞ்ஞானம்",
    level: "O/L",
    streams: [],
    icon: "science",
    medium: "Tamil",
    tagline: "Grade 10 & 11 · Tamil medium",
    color: "#8B5CF6",
    freeChapters: 1,
    lang: "ta",
    pastPaperNote:
      "Questions are from the Sri Lankan O/L Science Paper I (MCQ) and Paper II from 2016–2025 (Tamil medium), with answers from the official Tamil-medium marking schemes. The papers © Department of Examinations, Sri Lanka.",
    relatedHeading: "தொடர்புடைய பிற வினாக்கள்",
  },
  // English medium: one package per grade and category (Science_G10_EN_Notes/data/…), each with its own image manifest.
  {
    id: "science-ol-en",
    dir: "science-ol-en",
    layout: "science-json",
    name: "Science",
    nameLocal: "",
    level: "O/L",
    streams: [],
    icon: "science",
    medium: "English",
    tagline: "Grade 10 & 11 · English medium",
    color: "#8B5CF6",
    freeChapters: 1,
    lang: "en",
    pastPaperNote:
      "Questions are from the Sri Lankan O/L Science Paper I (MCQ) and Paper II from 2016–2025, with answers from the official marking schemes. The papers © Department of Examinations, Sri Lanka.",
    relatedHeading: "Related questions in other chapters",
  },
  // Tamil language & literature: the StudyBuddy JSON package (files 01–20), see readTamilGrade(). Grades 10 and 11
  // have 18 chapters each; Grammar and Writing are listed as two more sections that cover both grades.
  // A common subject: Tamil- and English-medium students both take it, but it is taught only in Tamil, so it is
  // listed for every medium and its page has no medium switch (oneMedium).
  {
    id: "tamil-ol",
    dir: "tamil-ol/json",
    layout: "tamil-json",
    name: "Tamil",
    nameLocal: "தமிழ் மொழியும் இலக்கியமும்",
    level: "O/L",
    streams: [],
    icon: "tamil",
    medium: "Tamil",
    tagline: "Grade 10 & 11 · in Tamil, for all mediums",
    color: "#8B5CF6",
    freeChapters: 0,
    lang: "ta",
    oneMedium: true,
    pastPaperNote:
      "Questions are from the Sri Lankan O/L Tamil Language and Literature papers I, II and III from 2016–2025 (2020 and 2021 are not included). Only the 2022 answers come from the official marking scheme; the other answers are StudyBuddy suggested answers and are labelled that way.",
    relatedHeading: "தொடர்புடைய பிற வினாக்கள்",
  },
  // English language: JSON in content/english-ol (units, Writing Skills modules, papers), see scripts/english-content.mjs.
  // Grade 10 and 11 follow the textbook units; Writing Skills (21) covers both grades. Written in English and taken by
  // students of every medium, so it has no medium switch (oneMedium).
  {
    id: "english-ol",
    dir: "english-ol",
    layout: "english-json",
    name: "English",
    nameLocal: "",
    level: "O/L",
    streams: [],
    icon: "english",
    medium: "English",
    tagline: "Grade 10 & 11 · for all mediums",
    color: "#8B5CF6",
    freeChapters: 1,
    lang: "en",
    oneMedium: true,
    unitName: "Unit",
    pastPaperNote:
      "Questions are from the official G.C.E. O/L English Language papers (Department of Examinations, Sri Lanka), with answers from the official marking schemes. Model answers and explanations are written by StudyBuddy and are labelled that way.",
    relatedHeading: "Related questions in other chapters",
  },
];

// Also drops the authoring note ("> Source: `…` (Tamil). English rendering.") under some titles.
const read = (p) =>
  fs
    .readFileSync(p, "utf8")
    .replace(/\r\n/g, "\n")
    .replace(/^\ufeff/, "")
    .replace(/^> Source: `[^\n]*\n(\n)?/m, "");
const exists = (p) => fs.existsSync(p);

function splitBlocks(md) {
  return md.split(/\n-{3,}\n/).map((b) => b.trim()).filter(Boolean);
}

function chapterTitleFrom(h1) {
  // "# தரம் 10 – அத்தியாயம் 1: அகீதா (நம்பிக்கைக் கோட்பாடு)" -> "அகீதா (நம்பிக்கைக் கோட்பாடு)"
  const line = h1.replace(/^#\s*/, "").trim();
  const idx = line.indexOf(":");
  let title = idx >= 0 ? line.slice(idx + 1).trim() : line;
  title = title.replace(/\s+–\s+(மீட்டல் அட்டைகள்|வினாடி வினா|Flashcards|Quiz)\s*$/, "").trim();
  return title;
}

/** Markdown emphasis (**bold**, *italic*, _italic_) removed, for titles and lists shown as plain text. */
const plain = (t) =>
  t
    .replace(/\*\*/g, "")
    .replace(/(^|[^\w*])\*([^*\n]+)\*(?!\w)/g, "$1$2")
    .replace(/(^|\W)_([^_\n]+)_(?!\w)/g, "$1$2")
    .trim();

/**
 * Keycap numbers at the start of headings ("## 1️⃣ Why …", "## 1️⃣1️⃣ …", "## 🔟 …") become plain numbers ("## 1. Why …"): they
 * only show on phones whose emoji font has them (elsewhere a box), and plain numbers get the notes' number badge.
 */
const plainHeadingNumbers = (md) =>
  md.replace(/^(#{2,3}\s+)((?:\d\ufe0f?\u20e3|\u{1F51F})+)\s*/gmu, (_, hashes, keys) => `${hashes}${keys.replace(/\u{1F51F}/gu, "10").replace(/[^\d]/g, "")}. `);

function parseNotes(md) {
  md = plainHeadingNumbers(md);
  const lines = md.split("\n");
  const h1 = lines.find((l) => l.startsWith("# ")) ?? "";
  const title = chapterTitleFrom(h1);
  const body = lines.filter((l) => l !== h1).join("\n").trim();

  const objectives = [];
  const objStart = lines.findIndex((l) => /^##\s*🎯/.test(l));
  if (objStart >= 0) {
    for (let i = objStart + 1; i < lines.length; i++) {
      const l = lines[i];
      if (/^#{1,3}\s/.test(l) || /^-{3,}$/.test(l.trim())) break;
      const m = l.match(/^\s*[-*]\s+(.*)/);
      if (m) objectives.push(plain(m[1]));
    }
  }

  const headings = [];
  for (const l of lines) {
    const m = l.match(/^(##|###)\s+(.*)/);
    if (m) headings.push({ depth: m[1].length, text: plain(m[2]) });
  }

  const words = body.split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(3, Math.round(words / 110));
  return { title, body, objectives, headings, minutes };
}

function parseFlashcards(md) {
  const cards = [];
  for (const block of splitBlocks(md)) {
    const front = block.match(/^Front:\s*([\s\S]*?)(?=\n\s*Back:)/m);
    const back = block.match(/^Back:\s*([\s\S]*)$/m);
    // English cards end with a "Grade: 10 | Chapter: 1 | Topic: …" line, which isn't part of the answer.
    if (front && back) cards.push({ front: front[1].trim(), back: back[1].replace(/\n\s*Grade:\s*\d+\s*\|[^\n]*\s*$/, "").trim() });
  }
  return cards;
}

const KEY_RE = /^(Year and Question Reference|Year|Question Reference|Marks|Correct Answer|Answer Text|Answer Explanation|Answer|Explanation|Difficulty|Answer Status|Also Relevant To|Verification Note|Original Question|Suggested Answer|Marking Guidance[^:]*)\s*:\s*(.*)$/;

// Generic "Key: value" block parser that also collects A–D options and the free-text prompt.
function parseFieldBlock(block) {
  const lines = block.split("\n");
  const fields = {};
  const options = [];
  const prompt = [];
  let current = null;
  for (const raw of lines) {
    const line = raw.trimEnd();
    const key = line.match(KEY_RE);
    if (key) {
      current = key[1].startsWith("Marking Guidance") ? "Marking Guidance" : key[1];
      fields[current] = key[2].trim();
      continue;
    }
    const opt = line.match(/^([A-D])\.\s+(.*)$/);
    if (opt && !fields["Correct Answer"]) {
      options.push({ key: opt[1], text: opt[2].trim() });
      current = null;
      continue;
    }
    if (current) {
      fields[current] = (fields[current] ? fields[current] + "\n" : "") + line;
    } else if (!options.length) {
      prompt.push(line);
    }
  }
  for (const k of Object.keys(fields)) fields[k] = fields[k].trim();
  return { fields, options, prompt: prompt.join("\n").trim() };
}

function parseQuiz(md) {
  const questions = [];
  for (const block of splitBlocks(md)) {
    if (!/^Q\d+\./.test(block)) continue;
    const { fields, options, prompt } = parseFieldBlock(block.replace(/^Q\d+\.\s*/, ""));
    const answer = (fields["Correct Answer"] || "").trim().charAt(0).toUpperCase();
    if (options.length < 2 || !answer) continue;
    questions.push({
      prompt,
      options,
      answer,
      explanation: fields["Explanation"] || "",
      difficulty: fields["Difficulty"] || "Medium",
    });
  }
  return questions;
}

function yearOf(text) {
  const m = (text || "").match(/(20\d\d)/);
  return m ? Number(m[1]) : null;
}

// ── English layout ──
// ### A1. 2016 – Islam I, Q24
// Year: 2016 / Paper and question: Islam I, Q24 / Marks: … / Source: …
// <prompt>
// - **A.** option …
// **Correct answer:** B – text *(option (2) on the original paper)*
// **Explanation:** …  **Answer status:** …  **Also relevant to:** [Grade 11, Chapter 1: …](…)
// Structured items use **Question:**, **Suggested answer:**, **Answer explanation:**, **Marking guidance (…):**.
const EN_FIELDS = {
  "correct answer": "correct",
  explanation: "explanation",
  "answer status": "status",
  "also relevant to": "alsoRelevant",
  "verification note": "verification",
  question: "question",
  answer: "answer",
  "suggested answer": "answer",
  "answer explanation": "answerExplanation",
  "marking guidance": "guidance",
};
const EN_META = /^(Question ID|Year|Paper and question|Marks|Source):\s*(.*?)\s*$/;

/** Turns "[Grade 11, Chapter 1: Aqeedah](../../Grade_11/…/Chapter_01.md)" into a link on this site (or plain text). */
function siteLinks(text, subjectId, plain = false) {
  return text.replace(/\[([^\]]+)\]\(([^)]*Grade_(\d+)[^)]*Chapter_(\d+)\.md)\)/g, (_, label, _href, g, c) =>
    plain ? label : `[${label}](/learn/${subjectId}/${Number(g)}/${Number(c)}/past-papers)`,
  );
}

function parseEnglishItem(body, subjectId) {
  const meta = {};
  const fields = {};
  const options = [];
  const prompt = [];
  let current = null;
  for (const raw of body.split("\n")) {
    const line = raw.replace(/\s+$/, "");
    const m = !current && !options.length && !prompt.some(Boolean) ? line.match(EN_META) : null;
    if (m) {
      meta[m[1]] = m[2];
      continue;
    }
    const f = line.match(/^\*\*([^*(]+?)(?:\s*\([^)]*\))?:\*\*\s*(.*)$/);
    const key = f && EN_FIELDS[f[1].trim().toLowerCase()];
    if (key) {
      current = key;
      fields[key] = f[2];
      continue;
    }
    const opt = line.match(/^-\s+\*\*([A-D])\.\*\*\s*(.*)$/);
    if (opt && !current) {
      options.push({ key: opt[1], text: opt[2].trim() });
      continue;
    }
    if (current) fields[current] = (fields[current] ? fields[current] + "\n" : "") + line;
    else if (!options.length) prompt.push(line);
  }
  for (const k of Object.keys(fields)) fields[k] = fields[k].trim();
  const correct = fields.correct || "";
  return {
    meta,
    fields,
    options,
    prompt: prompt.join("\n").trim(),
    answer: correct.trim().charAt(0).toUpperCase(),
    answerText: correct
      .replace(/^[A-D]\s*[–-]\s*/, "")
      .replace(/\s*\*\(option .*\)\*\s*$/, "")
      .trim(),
    alsoRelevant: siteLinks(fields.alsoRelevant || "", subjectId, true),
  };
}

function parseEnglishPastPapers(md, subjectId) {
  const section = (re) => {
    const m = md.match(re);
    return m ? m.index : -1;
  };
  const aStart = section(/^## Part A.*$/m);
  const bStart = section(/^## Part B.*$/m);
  const relStart = section(/^## Related.*$/m);
  const cut = (start, ...ends) => {
    if (start < 0) return "";
    const end = ends.filter((e) => e > start).sort((a, b) => a - b)[0] ?? md.length;
    return md.slice(start, end).replace(/^## .*\n/, "").trim();
  };
  const items = (text) =>
    text
      .split(/^### /m)
      .map((s) => s.trim())
      .filter((s) => /^[AB]\d+\./.test(s))
      .map((s) => {
        const nl = s.indexOf("\n");
        return { heading: s.slice(0, nl).replace(/^[AB]\d+\.\s*/, "").trim(), body: s.slice(nl + 1).replace(/\n-{3,}\s*$/, "") };
      });

  const mcq = [];
  for (const { heading, body } of items(cut(aStart, bStart, relStart))) {
    const q = parseEnglishItem(body, subjectId);
    if (!q.options.length) continue;
    mcq.push({
      prompt: q.prompt,
      options: q.options,
      answer: q.answer,
      year: yearOf(q.meta.Year || heading),
      yearLabel: q.meta.Year || "",
      reference: q.meta["Paper and question"] || heading,
      answerText: q.answerText,
      explanation: q.fields.explanation || "",
      status: q.fields.status || "",
      alsoRelevant: q.alsoRelevant,
      verification: q.fields.verification || "",
    });
  }

  const structured = [];
  for (const { heading, body } of items(cut(bStart, relStart))) {
    const q = parseEnglishItem(body, subjectId);
    if (!q.fields.question) continue;
    structured.push({
      heading,
      year: yearOf(q.meta.Year || heading),
      question: q.fields.question,
      reference: heading,
      marks: q.meta.Marks || "",
      answer: q.fields.answer || "",
      explanation: q.fields.answerExplanation || "",
      guidance: q.fields.guidance || "",
      status: q.fields.status || "",
      verification: q.fields.verification || "",
      alsoRelevant: q.alsoRelevant,
    });
  }

  const years = {};
  for (const q of [...mcq, ...structured]) if (q.year) years[q.year] = (years[q.year] || 0) + 1;
  return { mcq, structured, related: siteLinks(cut(relStart), subjectId), pattern: "", years };
}

function parsePastPapers(md, subjectId) {
  if (/^\*\*(Correct answer|Question):\*\*/m.test(md)) return parseEnglishPastPapers(md, subjectId);
  const sectionAt = (re) => {
    const m = md.match(re);
    return m ? m.index : -1;
  };
  const aStart = sectionAt(/^## Part A.*$/m);
  const bStart = sectionAt(/^## Part B.*$/m);
  const relStart = sectionAt(/^## தொடர்புடைய.*$/m);
  const patStart = sectionAt(/^## Exam Pattern.*$/m);
  const cut = (start, ...ends) => {
    if (start < 0) return "";
    const end = ends.filter((e) => e > start).sort((a, b) => a - b)[0] ?? md.length;
    return md.slice(start, end).replace(/^## .*\n/, "").trim();
  };

  const mcq = [];
  for (const block of splitBlocks(cut(aStart, bStart, relStart, patStart))) {
    if (!/^Q\d+\./.test(block)) continue;
    const { fields, options, prompt } = parseFieldBlock(block.replace(/^Q\d+\.\s*/, ""));
    const answer = (fields["Correct Answer"] || "").trim().charAt(0).toUpperCase();
    if (!options.length) continue;
    mcq.push({
      prompt,
      options,
      answer,
      year: yearOf(fields["Year"]),
      yearLabel: fields["Year"] || "",
      reference: fields["Question Reference"] || "",
      answerText: fields["Answer Text"] || "",
      explanation: fields["Explanation"] || "",
      status: fields["Answer Status"] || "",
      alsoRelevant: fields["Also Relevant To"] || "",
      verification: fields["Verification Note"] || "",
    });
  }

  const structured = [];
  const bText = cut(bStart, relStart, patStart);
  const parts = bText.split(/^### /m).map((s) => s.trim()).filter(Boolean);
  for (const part of parts) {
    const nl = part.indexOf("\n");
    const heading = (nl >= 0 ? part.slice(0, nl) : part).replace(/^B\d+\.\s*/, "").trim();
    const rest = (nl >= 0 ? part.slice(nl + 1) : "").replace(/\n-{3,}\s*$/, "");
    const { fields } = parseFieldBlock(rest);
    if (!fields["Original Question"]) continue; // "no structured question for this chapter" placeholders
    structured.push({
      heading,
      year: yearOf(heading),
      question: fields["Original Question"] || "",
      reference: fields["Year and Question Reference"] || heading,
      marks: fields["Marks"] || "",
      answer: fields["Answer"] || fields["Suggested Answer"] || "",
      explanation: fields["Answer Explanation"] || "",
      guidance: fields["Marking Guidance"] || "",
      status: fields["Answer Status"] || "",
      verification: fields["Verification Note"] || "",
      alsoRelevant: fields["Also Relevant To"] || "",
    });
  }

  const years = {};
  for (const q of [...mcq, ...structured]) if (q.year) years[q.year] = (years[q.year] || 0) + 1;

  return {
    mcq,
    structured,
    related: cut(relStart, patStart),
    pattern: cut(patStart),
    years,
  };
}

// ── Grade-file layout (History) ──
// content/<dir>/grade 10/{Notes,Flashcards,Quizzes} grade 10.md and content/<dir>/Grade_10_Chapter_Wise_Past_Papers.md.
// Each file holds every unit of the grade; units start with "# அலகு 01 – …", "# Unit 1 – …" or "# Chapter 03 – …"
// (notes, past papers) or "## Chapter 01 – …" (flashcards, quizzes).

/**
 * A Science card's "explanation" is often only an authoring leftover: "|" or "| img_g11_c14_addition_polymers"
 * (the picture is shown from image_ref). Those are dropped; any real text is kept.
 */
const cardExtra = (text) =>
  String(text ?? "")
    .replace(/^\s*\|\s*/, "")
    .replace(/^img_[\w-]+\s*$/, "")
    .trim();

/** Splits a file into { number → { title, body } } on headings matched by `re` (group 1 = number, group 2 = title). */
function splitUnits(md, re) {
  const units = new Map();
  const heads = [...md.matchAll(re)];
  heads.forEach((m, i) => {
    const end = i + 1 < heads.length ? heads[i + 1].index : md.length;
    let body = md.slice(m.index + m[0].length, end);
    // a unit ends where the next top-level heading starts (appendices, map guides)
    const nextTop = body.search(/^# /m);
    if (nextTop >= 0) body = body.slice(0, nextTop);
    units.set(Number(m[1]), { title: plain(m[2]).trim(), body: body.replace(/\n-{3,}\s*$/, "").trim() });
  });
  return units;
}

const NOTES_UNIT = /^# (?:அலகு|Unit|Chapter)\s+0*(\d+)\s*[–-]\s*(.+)$/gm;
const SECTION_UNIT = /^## Chapter\s+0*(\d+)\s*[–-]\s*(.+)$/gm;
const PAPER_UNIT = /^# (?:அலகு|Unit)\s+0*(\d+)\s*[–-]\s*(.+)$/gm;

/** Drops "verify / unclear" authoring notes, which aren't meant for students. */
const dropDoubts = (t) =>
  t
    // an answer the author couldn't confirm: point the student to the tutor instead of leaving a gap
    .replace(/\*சரிபார்க்க(?:\s*\([^)]*\))?\*/g, "*ஆசிரியரிடம் கேளுங்கள்*")
    .replace(/\s*\*\([^()*]*சரிபார்க்க[^()*]*\)\*/g, "")
    .replace(/\s*\([^()]*சரிபார்க்க[^()]*\)/g, "")
    .replace(/^> \*\*(?:குறிப்பு \(தெளிவின்மை\)|எழுத்து\/ஆண்டு தொடர்பான குறிப்பு):\*\*[^\n]*\n?/gm, "")
    .replace(/^> \*\*குறிப்பு:\*\*[^\n]*தெளிவ[^\n]*\n?/gm, "");

// ── History pictures ──
// Images are extracted to /public by scripts/extract-history-pictures.py, which also writes their sizes here.
const PICTURE_SIZES_FILE = path.join(CONTENT, "history-pictures.json");
const PICTURE_SIZES = exists(PICTURE_SIZES_FILE) ? JSON.parse(read(PICTURE_SIZES_FILE)) : {};
// Gallery cards are scoped to the picture, while the source catalogues keep the full chapter context.
// The same figure number can refer to different images in the two editions.
const GALLERY = JSON.parse(read(path.join(CONTENT, "history-gallery.json")));

/** { src, w, h } for an image under /public, or null when it hasn't been extracted. */
function publicImage(rel) {
  const size = PICTURE_SIZES[rel];
  return size ? { src: `/${rel}`, w: size[0], h: size[1] } : null;
}
const textbookImage = (lang, grade, id) => publicImage(`history/pictures/${lang}/${grade}/${id}.webp`);

/** A few source notes stop mid-quote ('… எழுத்தில், "பிர'): drop the cut-off fragment. */
function endCleanly(note) {
  if ((note.match(/"/g) || []).length % 2 === 0) return note;
  const cut = note.lastIndexOf('"');
  return note.length - cut < 20 ? note.slice(0, cut).replace(/[\s,;:–-]+$/, "") : note;
}

const PICTURE_FIELDS = {
  "What it shows": "shows",
  "படம் காட்டுவது": "shows",
  Section: "section",
  பகுதி: "section",
  "Info notes": "notes",
  குறிப்புகள்: "notes",
};

/**
 * content/<dir>/pictures/Grade_<g>_Picture_Notes.md: units ("# Unit 1 – …" / "# அலகு 01 – …") of
 *   ### 1. Chapter_01_Figure_01  (Figure)
 *   ![Fig 1.1 – caption](Assets/Chapter_01_Figure_01.png)
 *   **What it shows:** …   **Section:** …   **Info notes:** - bullet …
 * Returns Map(unit number → pictures). Textbook maps are left out: they have the interactive map.
 */
function parsePictureNotes(md, lang, grade) {
  const out = new Map();
  for (const [number, unit] of splitUnits(md, NOTES_UNIT)) {
    const pictures = [];
    for (const entry of unit.body.split(/^(?=### \d+\.)/m)) {
      const head = entry.match(/^### \d+\.\s+(\S+)\s+\(([^)]+)\)/);
      if (!head || head[2] === "Map") continue;
      const card = GALLERY[`${lang}/${grade}/${head[1]}`];
      const image = (card?.image && publicImage(`history/pictures/${card.image}.webp`)) || textbookImage(lang, grade, head[1]);
      if (!image) continue;
      const alt = (entry.match(/^!\[([^\]]*)\]/m)?.[1] ?? "").trim();
      const fig = alt.match(/^((?:Fig|உரு)\.?\s*[\d.]*)\s*[–-]\s*/);
      const fields = {};
      let current = null;
      for (const line of entry.split("\n")) {
        const f = line.match(/^\*\*([^*]+):\*\*\s*(.*)$/);
        if (f && PICTURE_FIELDS[f[1].trim()]) {
          current = PICTURE_FIELDS[f[1].trim()];
          fields[current] = current === "notes" ? [] : f[2].trim();
          continue;
        }
        if (/^\*(File|கோப்பு):/.test(line)) current = null;
        const bullet = current === "notes" && line.match(/^\s*[-*]\s+(.+)$/);
        if (bullet) fields.notes.push(endCleanly(plain(bullet[1])));
      }
      pictures.push({
        id: head[1],
        type: head[2],
        fig: fig ? fig[1].trim() : "",
        title: card?.title || plain(fields.shows || (fig ? alt.slice(fig[0].length) : alt)),
        section: card ? "" : plain(fields.section || ""),
        notes: card ? [card.fact] : fields.notes || [],
        ...image,
      });
    }
    if (pictures.length) out.set(number, pictures);
  }
  return out;
}

const PAPER_PICTURE = /^\*\*【(20\d\d) • [^•】]+ • (?:Question|வினா) 1 \((?:b|ஆ)\)\((ii|iii)\) – [^】]*?([AB])】\*\*/;

/**
 * Past-paper picture questions (Part II, Q1 (b)(ii) and (iii)): a picture and four short questions.
 * Read from the chapter-wise past papers of either medium; `chapter` is null for the old-syllabus appendix.
 */
function parsePaperPictures(md, grade) {
  const out = [];
  const tops = [...md.matchAll(/^# (.+)$/gm)];
  tops.forEach((top, i) => {
    const unit = top[1].match(/^(?:அலகு|Unit)\s+0*(\d+)\s*[–-]/);
    if (!unit && !/(பிற்சேர்க்கை|Old-syllabus)/.test(top[1])) return; // skips the title and the map appendix
    const text = md.slice(top.index, i + 1 < tops.length ? tops[i + 1].index : md.length);
    // the first item of a part comes right after its "## Part II …" heading
    for (const item of text.split(/\n-{3,}\n/).map((s) => s.slice(Math.max(0, s.indexOf("**【"))).trim())) {
      const head = item.match(PAPER_PICTURE);
      if (!head) continue;
      const [qText, rest = ""] = item.replace(PAPER_PICTURE, "").split("<details>");
      const file = qText.match(/!\[[^\]]*\]\(Assets\/Original\/(\d{4})\/([^)]+)\.png\)/);
      const image = file && publicImage(`history/past-papers/${file[1]}/${file[2]}.webp`);
      if (!image) continue;
      const questions = [...qText.matchAll(/^\d\.\s+(.+)$/gm)].map((m) => m[1].trim());
      const line = dropDoubts(rest).match(/^\*\*\((?:b|ஆ)\)\((?:ii|iii)\)[^*]*\*\*\s*[–-]\s*(.+)$/m);
      const answers = line
        ? line[1]
            .replace(/\s*\*\([^()*]*verify[^()*]*\)\*/gi, "") // authoring notes, not for students
            .replace(/\s*\(0?1\s*[×x]\s*4\s*=\s*0?4\)\s*\.?\s*$/, "")
            .split(/;\s*(?=\d\.\s)/)
            .map((a) => a.replace(/^\d\.\s*/, "").replace(/\.\s*$/, "").trim())
        : [];
      out.push({
        year: Number(head[1]),
        part: head[2],
        label: head[3],
        grade,
        chapter: unit ? Number(unit[1]) : null,
        intro: (qText.match(/^●\s*(.+)$/m)?.[1] ?? "").trim(),
        questions,
        answers: answers.length === questions.length ? answers : [],
        answerText: answers.length === questions.length ? "" : revealOf(`<details>${rest}`),
        marks: Number(qText.match(/\((\d+)\s*(?:marks|புள்ளிகள்)\)/)?.[1] ?? 4),
        ...image,
      });
    }
  });
  return out;
}

/** Notes body: textbook map images become a link to the interactive map; other pictures are shown from /public. */
function historyNotesBody(body, subjectId, grade, number) {
  const lang = subjectId.endsWith("-en") ? "en" : "ta";
  return dropDoubts(body)
    .replace(/^!\[([^\]]*)\]\(Assets\/[^)]*_Map_\d+\.png\)\s*$/gm, (_, alt) =>
      lang === "en"
        ? `> 🗺️ **${alt.trim()}** — practise it on the [interactive map](/learn/${subjectId}/${grade}/${number}/map).`
        : `> 🗺️ **${alt.trim()}** — [ஊடாடும் தேசப்படத்தில்](/learn/${subjectId}/${grade}/${number}/map) பயிற்சி செய்யுங்கள்.`,
    )
    .replace(/^!\[([^\]]*)\]\(Assets\/([^)/]+)\.png\)\s*$/gm, (all, alt, id) => {
      const image = textbookImage(lang, grade, id);
      return image ? `![${alt.replace(/[[\]]/g, "")}](${image.src}#${image.w}x${image.h})` : "";
    })
    .replace(/^!\[[^\]]*\]\((?!\/history\/)[^)]*\)\s*$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function historyNotes(title, body) {
  const objectives = [];
  // "> **Textbook pages:** 1 – 9 | **Lessons:** 1.1 A · 1.2 B" / "**உப தலைப்புகள்:** 1.1 A · 1.2 B"
  const lessons = body.match(/\*\*(?:Lessons|உப தலைப்புகள்):\*\*\s*([^\n]+)/);
  if (lessons) for (const l of lessons[1].split(/\s+·\s+/)) objectives.push(plain(l.replace(/^\d+\.\d+\s*/, "")));
  const headings = [];
  for (const l of body.split("\n")) {
    const m = l.match(/^(##|###)\s+(.*)/);
    if (m) headings.push({ depth: m[1].length, text: plain(m[2]) });
  }
  if (!objectives.length)
    for (const h of headings) if (h.depth === 2 && /^\d+\.[1-9]/.test(h.text)) objectives.push(h.text.replace(/^\d+\.\d+\s*/, ""));
  const words = body.split(/\s+/).filter(Boolean).length;
  return { title, body, objectives, headings, minutes: Math.max(3, Math.round(words / 110)) };
}

function historyFlashcards(body) {
  const cards = [];
  for (const m of body.matchAll(/\*\*Front:\*\*\s*([\s\S]*?)\n\*\*Back:\*\*\s*([\s\S]*?)(?=\n\s*\*\*Card\b|\n-{3,}|\n#|$)/g))
    cards.push({ front: m[1].trim(), back: m[2].trim() });
  return cards;
}

function historyQuiz(body) {
  const questions = [];
  for (const block of body.split(/^\*\*Question\s+\d+:\*\*\s*$/m).slice(1)) {
    const lines = block.trim().split("\n");
    const prompt = [];
    const options = [];
    const fields = {};
    let current = null;
    for (const raw of lines) {
      const line = raw.trimEnd();
      const f = line.match(/^\*\*(Correct Answer|Explanation|Difficulty):\*\*\s*(.*)$/);
      if (f) {
        current = f[1];
        fields[current] = f[2];
        continue;
      }
      const opt = !current && line.match(/^([A-D])\.\s+(.*)$/);
      if (opt) {
        options.push({ key: opt[1], text: opt[2].trim() });
        continue;
      }
      if (current) fields[current] += "\n" + line;
      else if (!options.length) prompt.push(line);
    }
    const answer = (fields["Correct Answer"] || "").trim().charAt(0).toUpperCase();
    if (options.length < 2 || !answer) continue;
    questions.push({
      prompt: prompt.join("\n").trim(),
      options,
      answer,
      explanation: dropDoubts((fields.Explanation || "").trim()),
      difficulty: (fields.Difficulty || "Medium").trim(),
    });
  }
  return questions;
}

/** The answer part of a past-paper item: what's inside <details>, without the summary, source notes and images. */
function revealOf(item) {
  const m = item.match(/<details>([\s\S]*?)<\/details>/);
  if (!m) return "";
  return dropDoubts(m[1])
    .replace(/<summary>[\s\S]*?<\/summary>/, "")
    .replace(/^\*(?:மூலம்|Source):[^\n]*\*\s*$/gm, "")
    .replace(/^!\[[^\]]*\]\([^)]*\)\s*$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// Chapter-wise past papers (Tamil, or the English-medium file with the same layout):
// **【2016 • பகுதி I • வினா 1】**  **1.** prompt  - (1) option …  <details> **சரியான விடை:** (2) … **விளக்கம்:** … </details>
// **【2016 • Part I • Question 1】**  **1.** prompt  - (1) option …  <details> **Correct answer:** (2) … **Explanation:** … </details>
const PAPER_LABELS = {
  ta: { part1: "பகுதி I", part2: "பகுதி II", correct: "சரியான விடை", explanation: "விளக்கம்", difficulty: "கடினத்தன்மை", marks: "புள்ளிகள்" },
  en: { part1: "Part I", part2: "Part II", correct: "Correct answer", explanation: "Explanation", difficulty: "Difficulty", marks: "marks" },
};

function historyPastPapers(body, lang) {
  const L = PAPER_LABELS[lang] ?? PAPER_LABELS.ta;
  const part = (re) => {
    const m = body.match(re);
    return m ? m.index : -1;
  };
  const p1 = part(new RegExp(`^## ${L.part1}\\b.*$`, "m"));
  const p2 = part(new RegExp(`^## ${L.part2}\\b.*$`, "m"));
  const cut = (a, b) => (a < 0 ? "" : body.slice(a, b > a ? b : body.length).replace(/^## .*\n/, ""));
  const items = (text) =>
    text
      .split(/\n-{3,}\n/)
      .map((s) => s.trim())
      .filter((s) => s.startsWith("**【"));
  const head = (item) => {
    const m = item.match(/^\*\*【([^】]+)】\*\*/);
    return m ? m[1].trim() : "";
  };

  const mcq = [];
  for (const item of items(cut(p1, p2))) {
    const ref = head(item);
    const qText = item.replace(/^\*\*【[^】]+】\*\*\s*/, "").split("<details>")[0];
    const options = [...qText.matchAll(/^-\s+\((\d)\)\s+(.*)$/gm)].map((o) => ({ key: o[1], text: o[2].trim() }));
    const prompt = qText
      .split(/^-\s+\(\d\)\s+/m)[0]
      .replace(/^\*\*\d+\.\*\*\s*/, "")
      .replace(/^!\[[^\]]*\]\([^)]*\)\s*$/gm, "")
      .trim();
    const reveal = revealOf(item);
    const correct = reveal.match(new RegExp(`\\*\\*${L.correct}:\\*\\*\\s*\\((\\d)\\)\\s*([^\\n]*)`));
    if (options.length < 2 || !correct) continue;
    const field = (label) => {
      const m = reveal.match(new RegExp(`\\*\\*${label}:\\*\\*\\s*([\\s\\S]*?)(?=\\n\\s*\\*\\*[^*\\n]+:\\*\\*|$)`));
      return m ? m[1].trim() : "";
    };
    mcq.push({
      prompt,
      options,
      answer: correct[1],
      year: yearOf(ref),
      yearLabel: String(yearOf(ref) ?? ""),
      reference: ref.replace(/^20\d\d\s*•\s*/, "").replace(/\s*•\s*/g, " · "),
      answerText: correct[2].trim(),
      explanation: field(L.explanation),
      status: "",
      alsoRelevant: "",
      verification: "",
      difficulty: field(L.difficulty) || "Medium",
    });
  }

  const structured = [];
  for (const item of items(cut(p2, -1))) {
    const ref = head(item);
    const question = item
      .replace(/^\*\*【[^】]+】\*\*\s*/, "")
      .split("<details>")[0]
      .replace(/^!\[[^\]]*\]\([^)]*\)\s*$/gm, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
    const answer = revealOf(item);
    if (!question || !answer) continue;
    const pic = item.split("<details>")[0].match(/!\[[^\]]*\]\(Assets\/Original\/(\d{4})\/(Q1_b_[^)]+)\.png\)/);
    const marks = [...question.matchAll(new RegExp(`\\((\\d+)\\s*${L.marks}\\)`, "g"))].reduce((n, m) => n + Number(m[1]), 0);
    structured.push({
      heading: ref,
      year: yearOf(ref),
      question,
      reference: ref.replace(/^20\d\d\s*•\s*/, "").replace(/\s*•\s*/g, " · "),
      marks: marks ? `${marks} ${L.marks}` : "",
      answer,
      explanation: "",
      guidance: "",
      status: "",
      verification: "",
      alsoRelevant: "",
      image: (pic && publicImage(`history/past-papers/${pic[1]}/${pic[2]}.webp`)) || undefined,
    });
  }

  const years = {};
  for (const q of [...mcq, ...structured]) if (q.year) years[q.year] = (years[q.year] || 0) + 1;
  return { mcq, structured, related: "", pattern: "", years };
}

/** Reads one History grade: { chapters: [{ number, title, notes, flashcards, quiz, pastPapers, pictures }], mapGuide, paperPictures }. */
function readGradeFiles(subject, gradeDir, grade) {
  const dir = path.join(CONTENT, subject.dir, gradeDir);
  const file = (re) => fs.readdirSync(dir).find((f) => re.test(f));
  const load = (re) => {
    const f = file(re);
    return f ? read(path.join(dir, f)) : "";
  };
  const notesMd = load(/^notes/i);
  const notes = splitUnits(notesMd, NOTES_UNIT);
  const cards = splitUnits(load(/^flashcards/i), SECTION_UNIT);
  const quiz = splitUnits(load(/^quiz/i), SECTION_UNIT);
  const paperFile = [`Grade_${grade}_Chapter_Wise_Past_Papers.md`, `Grade_${grade}_Chapter_Wise_Past_Papers_English.md`]
    .map((f) => path.join(CONTENT, subject.dir, f))
    .find(exists);
  const papers = paperFile ? splitUnits(read(paperFile), PAPER_UNIT) : new Map();
  const pictureFile = path.join(CONTENT, subject.dir, "pictures", `Grade_${grade}_Picture_Notes.md`);
  const pictures = exists(pictureFile) ? parsePictureNotes(read(pictureFile), subject.lang, grade) : new Map();
  const paperPictures = paperFile ? parsePaperPictures(read(paperFile), grade) : [];

  const guide = notesMd.match(/^# (?:இணைப்பு – தேசப்படம்|🗺️ Map-Learning Guide)[^\n]*\n([\s\S]*?)(?=^# |\n-{3,}\s*\n+\*முற்றும்|(?![\s\S]))/m);
  const mapGuide = guide
    ? dropDoubts(guide[1])
        .replace(/[^\n]*`Assets\/`[^\n]*\n?/g, "")
        .replace(/\s*–\s*(?:see\s+)?`Chapter_[^`]+`(?:\s*(?:,|to|and)\s*`[^`]+`)*/g, "")
        .replace(/\n-{3,}\s*$/, "")
        .trim()
    : "";

  const chapters = [...notes.keys()].sort((a, b) => a - b).map((number) => {
    const n = notes.get(number);
    return {
      number,
      title: n.title,
      notes: historyNotes(n.title, historyNotesBody(n.body, subject.id, grade, number)),
      flashcards: cards.has(number) ? historyFlashcards(cards.get(number).body) : [],
      quiz: quiz.has(number) ? historyQuiz(quiz.get(number).body) : [],
      pastPapers: papers.has(number)
        ? historyPastPapers(papers.get(number).body, subject.lang)
        : { mcq: [], structured: [], related: "", pattern: "", years: {} },
      pictures: pictures.get(number) ?? [],
      paperPictures: paperPictures.filter((p) => p.chapter === number).length,
    };
  });
  return { chapters, mapGuide, paperPictures };
}

// ── Mathematics (JSON) ──
// content/maths-ol-en/StudyBuddy_Mathematics_English/Grade_<g>_English/Mathematics_Grade<g>_English_<Section>.json
// Every file holds both pathways (foundation, standard); the site filters by the student's pathway.
// Only display_* fields are shown. Diagrams are copied to public/maths/diagrams/<asset_id>.svg.
// The JSON is generated by content/maths-ol-en/build_src (see its Developer_Integration_Instructions.md).

const PATHWAYS = ["foundation", "standard"];
const MATHS_DIAGRAMS = path.join(ROOT, "public", "maths", "diagrams");

/** { src, alt, w, h } for a diagram, or null when its SVG isn't in /public. */
function mathsDiagram(d) {
  if (!d?.asset_id) return null;
  const file = path.join(MATHS_DIAGRAMS, `${d.asset_id}.svg`);
  if (!exists(file)) {
    console.warn(`  ! maths diagram missing: ${d.asset_id}.svg`);
    return null;
  }
  const box = read(file).match(/viewBox="[\d.]+ [\d.]+ ([\d.]+) ([\d.]+)"/);
  return { src: `/maths/diagrams/${d.asset_id}.svg`, alt: d.display_alt_text || d.alt_text || "", w: box ? Number(box[1]) : 360, h: box ? Number(box[2]) : 300 };
}

function mathsBlock(b) {
  const label = b.display_label || "";
  switch (b.type) {
    case "diagram": {
      const image = mathsDiagram(b.diagram);
      return image ? { type: "diagram", ...image } : null;
    }
    case "worked_example":
      return {
        type: b.type,
        label,
        question: b.display_question || "",
        steps: (b.display_steps || []).map((s) => (typeof s === "string" ? { step: s } : { step: s.display_step, ...(s.display_reason ? { reason: s.display_reason } : {}) })),
        answer: b.display_answer || "",
      };
    case "practice":
      return {
        type: b.type,
        label,
        question: b.display_question || "",
        answer: b.display_answer || "",
        ...(b.display_solution ? { solution: b.display_solution } : {}),
        ...(b.display_hint ? { hint: b.display_hint } : {}),
      };
    default:
      return b.display_text ? { type: b.type, label, text: b.display_text } : null;
  }
}

function mathsNotes(p) {
  if (!p) return null;
  return {
    intro: p.display_introduction || "",
    remember: p.display_foundation_knowledge || "",
    ...(p.display_markdown ? { markdown: p.display_markdown } : {}),
    concepts: [...(p.concepts || [])]
      .sort((a, b) => a.sequence - b.sequence)
      .map((c) => ({ title: c.display_title, blocks: c.blocks.map(mathsBlock).filter(Boolean) })),
  };
}

/** Plain text of a pathway's notes: reading time and the AI tutor's search. */
function mathsNotesText(n) {
  if (!n) return "";
  if (n.markdown) return taMarkdownMath(withoutWidgets(n.markdown));
  const parts = [n.intro, n.remember];
  for (const c of n.concepts) {
    parts.push(`## ${c.title}`);
    for (const b of c.blocks)
      parts.push(b.text, b.question, ...(b.steps || []).map((s) => `${s.step} ${s.reason || ""}`), b.answer, b.solution);
  }
  return parts.filter(Boolean).join("\n\n");
}

/** Formula symbols are a list, or in a few entries one line ("a = base edge, l = slant height"). */
const symbolList = (v) =>
  Array.isArray(v) ? v.filter(Boolean) : typeof v === "string" && v.trim() ? v.split(/,\s*(?=[^,\s]+\s*[=:])/).map((x) => x.trim()) : [];

const minutesOf = (text) => Math.max(3, Math.round(text.split(/\s+/).filter(Boolean).length / 110));
const romanPaper = (n) => (n === 1 ? "I" : n === 2 ? "II" : String(n));

function readMathsGrade(subject, grade) {
  const dir = path.join(CONTENT, subject.dir, `Grade_${grade}_English`);
  const load = (section) => JSON.parse(read(path.join(dir, `Mathematics_Grade${grade}_English_${section}.json`)));
  const notes = load("Notes");
  const cards = load("Flashcards");
  const quizzes = load("Quizzes");
  const papers = load("Past_Papers");
  const formulas = load("Formula_Bank");
  const byId = (file) => new Map(file.chapters.map((c) => [c.chapter_id, c]));
  const cardsBy = byId(cards);
  const quizBy = byId(quizzes);
  const papersBy = byId(papers);
  const formulasBy = byId(formulas);

  return [...notes.chapters]
    .sort((a, b) => a.sequence - b.sequence)
    .map((ch) => {
      const id = ch.chapter_id;
      const pathwayNotes = { all: combinedNote("en", grade, ch.sequence) || mathsNotes(ch.pathways?.standard) };

      // Flashcards and quiz: each item lists its pathways; the order per pathway is given by id.
      const cardList = cardsBy.get(id)?.cards ?? [];
      const cardIndex = new Map(cardList.map((c, i) => [c.card_id, i]));
      const cardOrder = Object.fromEntries(
        PATHWAYS.map((p) => [
          p,
          (cardsBy.get(id)?.pathway_card_ids?.[p] ?? cardList.filter((c) => c.pathways.includes(p)).map((c) => c.card_id))
            .map((cid) => cardIndex.get(cid))
            .filter((i) => i !== undefined),
        ]),
      );
      const quizList = quizBy.get(id)?.questions ?? [];
      const quizIndex = new Map(quizList.map((q, i) => [q.question_id, i]));
      const quizOrder = Object.fromEntries(
        PATHWAYS.map((p) => [
          p,
          (quizBy.get(id)?.pathway_question_order?.[p] ?? quizList.filter((q) => q.pathways.includes(p)).map((q) => q.question_id))
            .map((qid) => quizIndex.get(qid))
            .filter((i) => i !== undefined),
        ]),
      );

      const paperList = [...(papersBy.get(id)?.questions ?? [])].sort(
        (a, b) => a.exam.paper - b.exam.paper || a.exam.part.localeCompare(b.exam.part) || a.exam.year - b.exam.year || a.sort_key - b.sort_key,
      );
      const years = {};
      for (const q of paperList) years[q.exam.year] = (years[q.exam.year] || 0) + 1;

      const formulaList = formulasBy.get(id)?.entries ?? [];
      const maths = {
        subtopics: ch.subtopics || [],
        notes: pathwayNotes,
        cards: cardList.map((c) => ({ front: c.display_front, back: c.display_back })),
        cardOrder,
        quiz: quizList.map((q) => ({
          type: q.question_type,
          typeLabel: q.display_question_type || "",
          difficulty: q.display_difficulty || "",
          question: q.display_question,
          ...(q.options ? { options: q.options.map((o) => ({ key: o.key, text: o.display_text })), answer: q.correct_option_key } : {}),
          correct: q.display_correct_answer || "",
          ...(q.accepted_answers?.length ? { accepted: q.accepted_answers } : {}),
          ...(q.display_hint ? { hint: q.display_hint } : {}),
          steps: q.display_solution_steps || [],
          explanation: q.display_explanation || "",
          ...(q.diagram && mathsDiagram(q.diagram) ? { diagram: mathsDiagram(q.diagram) } : {}),
        })),
        quizOrder,
        papers: paperList.map((q) => ({
          year: q.exam.year,
          paper: romanPaper(q.exam.paper),
          part: q.exam.part,
          number: q.exam.question_number,
          ...(q.exam.subsection ? { subsection: String(q.exam.subsection) } : {}),
          marks: q.marks ?? null,
          question: q.display_question,
          ...(q.display_figure_description ? { figure: q.display_figure_description } : {}),
          answer: q.display_answer || "",
          steps: Object.fromEntries(PATHWAYS.map((p) => [p, q.solutions?.[p]?.display_steps ?? []])),
          marking: q.official_marking?.display_partial_mark_steps ?? [],
          ...(q.translation_status ? { source: q.translation_status } : {}),
          ...(typeof q.official_facility_percent === "number" ? { facility: q.official_facility_percent } : {}),
          also: (q.secondary_chapter_ids || [])
            .map((cid) => cid.match(/^math-g(\d+)-c(\d+)$/))
            .filter(Boolean)
            .map((m) => ({ grade: Number(m[1]), number: Number(m[2]) })),
        })),
        papersNote: papersBy.get(id)?.availability_note || "",
        formulas: formulaList.map((e) => ({
          type: e.entry_type,
          name: e.display_name,
          formula: e.display_formula || "",
          pathways: e.pathways || PATHWAYS,
          ...(symbolList(e.display_symbols).length ? { symbols: symbolList(e.display_symbols) } : {}),
          ...(e.display_when_to_use ? { when: e.display_when_to_use } : {}),
          ...(e.display_conditions ? { conditions: e.display_conditions } : {}),
          ...(e.display_units ? { units: e.display_units } : {}),
          ...(e.display_example ? { example: e.display_example } : {}),
          ...(e.display_common_mistake ? { mistake: e.display_common_mistake } : {}),
          ...(e.pathway_notes ? { notes: e.pathway_notes } : {}),
        })),
      };

      const count = (p) => ({
        minutes: minutesOf(mathsNotesText(pathwayNotes[p])),
        flashcards: cardOrder[p].length,
        quiz: quizOrder[p].length,
        formulas: formulaList.filter((e) => (e.pathways || PATHWAYS).includes(p)).length,
      });
      const body = mathsNotesText(pathwayNotes.all);
      return {
        number: ch.sequence,
        title: ch.display_name,
        notes: {
          title: ch.display_name,
          body,
          objectives: ch.subtopics || [],
          headings: (pathwayNotes.all?.concepts ?? []).map((c) => ({ depth: 2, text: c.title })),
          minutes: minutesOf(body),
        },
        flashcards: [],
        quiz: [],
        pastPapers: { mcq: [], structured: [], related: "", pattern: "", years },
        maths,
        formulas: formulaList.length,
        mathsCards: cardList.length,
        mathsQuiz: quizList.length,
        pathwayCounts: Object.fromEntries(PATHWAYS.map((p) => [p, count(p)])),
      };
    })
    .map((ch) => foldPathways(ch, mathsNotesText));
}


const DIFFICULTY_RANK = { easy: 0, intermediate: 1, advanced: 2 };

/**
 * Mathematics has one study path: everything is shown to everyone. The per-pathway data from the packages is folded
 * into a single pathway "all": every flashcard, every quiz question (easy to advanced), every formula, and for each
 * past-paper question the fuller (Foundation) working when there is one.
 */
function foldPathways(ch, textOf) {
  const m = ch.maths;
  if (m.notes.all?.revise) {
    m.revise = m.notes.all.revise;
    delete m.notes.all.revise;
  }
  const union = (order) => [...new Set(PATHWAYS.flatMap((p) => order[p] ?? []))].sort((a, b) => a - b);
  m.cardOrder = { all: union(m.cardOrder) };
  m.quizOrder = {
    all: union(m.quizOrder).sort(
      (a, b) => (DIFFICULTY_RANK[String(m.quiz[a]?.difficulty).toLowerCase()] ?? 1) - (DIFFICULTY_RANK[String(m.quiz[b]?.difficulty).toLowerCase()] ?? 1) || a - b,
    ),
  };
  for (const q of m.papers) q.steps = { all: q.steps.foundation?.length ? q.steps.foundation : (q.steps.standard ?? []) };
  for (const e of m.formulas) {
    const notes = [...new Set(PATHWAYS.map((p) => e.notes?.[p]).filter(Boolean))];
    e.pathways = ["all"];
    if (notes.length) e.notes = { all: notes.join(" ") };
    else delete e.notes;
  }
  ch.pathwayCounts = {
    // reading time = the main lesson; the collapsed "Go deeper" boxes are optional
    all: { minutes: minutesOf(textOf({ ...m.notes.all, markdown: m.notes.all.markdown?.replace(/``````more[\s\S]*?``````/g, "") })), flashcards: m.cardOrder.all.length, quiz: m.quizOrder.all.length, formulas: m.formulas.length },
  };
  return ch;
}

/** The single pathway of a Mathematics subject. */
const MATHS_ONE_PATHWAY = [{ id: "all", name: "Everything", description: "All the notes, flashcards, quizzes and past papers in one place." }];

// ── Mathematics, Tamil medium (JSON, a different schema from the English package) ──
// content/maths-ol/StudyBuddy_Mathematics_Tamil/Grade_<g>_Tamil/Mathematics_Grade<g>_Tamil_<Section>.json
// See its Supporting_Technical_Assets/Content_Schema_Documentation_Tamil.md. Everything is turned into the same
// shape as the English package, so both mediums use the same pages and design. Labels are English, content Tamil.
// Diagrams are copied to public/maths/ta/<file>.svg.

const MATHS_TA_DIAGRAMS = path.join(ROOT, "public", "maths", "ta");
const MATHS_TA_UPDATED_NOTES = path.join(CONTENT, "maths-ol", "updated_notes");
const MATHS_TA_UPDATED_PUBLIC = path.join(ROOT, "public", "maths", "ta", "notes");

/** English block label → the block type the notes page styles. */
const TA_BLOCK_TYPE = {
  Explanation: "explanation",
  Remember: "foundation_reminder",
  "Real-Life Example": "real_life_example",
  Rule: "rule",
  Formula: "formula",
  Theorem: "theorem",
  "Useful Tip": "tip",
  "Common Mistake": "common_mistake",
  "Exam Tip": "exam_tip",
  "Basic Concept": "concept",
  "Key Concept": "concept",
  Definition: "definition",
  "Important Note": "note",
  "Key Points": "key_points",
  Summary: "summary",
  Example: "example",
};
const TA_PRACTICE = new Set(["Try It Yourself", "Quick Practice", "Check Your Understanding", "Application"]);

const textOf = (v) => (typeof v === "string" ? v : v?.text || "");
/** A worked step: the working (math) first, with the instruction under it, like the English steps. */
const taStep = (s) => (s.math ? { step: s.math, ...(s.text?.trim() ? { reason: s.text } : {}) } : { step: s.text || "" });
const taStepText = (s) => [s.text, s.math].filter((x) => x?.trim()).join(" : ");

function taDiagram(ref, caption) {
  const name = path.basename(ref || "");
  const file = path.join(MATHS_TA_DIAGRAMS, name);
  if (!name || !exists(file)) {
    console.warn(`  ! maths (Tamil) diagram missing: ${ref}`);
    return null;
  }
  const box = read(file).match(/viewBox="[\d.]+ [\d.]+ ([\d.]+) ([\d.]+)"/);
  return { src: `/maths/ta/${name}`, alt: caption || "", w: box ? Number(box[1]) : 360, h: box ? Number(box[2]) : 300 };
}

function taBlock(b) {
  const label = b.label || "";
  if (b.diagram_ref) {
    const image = taDiagram(b.diagram_ref, b.caption);
    return image ? { type: "diagram", ...image } : null;
  }
  if (b.steps)
    return {
      type: "worked_example",
      label,
      question: b.question || "",
      steps: b.steps.map(taStep).filter((s) => s.step.trim()),
      answer: textOf(b.answer),
      ...(b.table ? { table: b.table } : {}),
    };
  if (b.question)
    return {
      type: "practice",
      label,
      question: b.question,
      answer: textOf(b.answer),
      ...(b.answer?.solution ? { solution: b.answer.solution } : {}),
      ...(b.hint ? { hint: textOf(b.hint) } : {}),
    };
  if (TA_PRACTICE.has(label)) return null;
  const out = { type: TA_BLOCK_TYPE[label] || "box", label };
  if (b.math) out.math = b.math;
  if (b.text) out.text = b.text;
  if (b.items?.length) out.items = b.items;
  if (b.table?.length) out.table = b.table;
  return out.math || out.text || out.items || out.table ? out : null;
}

function taNotes(sections) {
  if (!sections?.length) return null;
  return { intro: "", remember: "", concepts: sections.map((s) => ({ title: s.title, blocks: (s.blocks || []).map(taBlock).filter(Boolean) })) };
}

/** Plain text of a pathway's notes (Tamil): reading time and the AI tutor's search. */
function taNotesText(n) {
  if (!n) return "";
  if (n.markdown) return taMarkdownMath(withoutWidgets(n.markdown));
  const parts = [];
  for (const c of n.concepts) {
    parts.push(`## ${c.title}`);
    for (const b of c.blocks)
      parts.push(
        b.math,
        b.text,
        ...(b.items || []),
        ...(b.table || []).map((r) => r.join(" | ")),
        b.question,
        ...(b.steps || []).map((s) => `${s.step} ${s.reason || ""}`),
        b.answer,
        b.solution,
      );
  }
  return parts.filter(Boolean).join("\n\n");
}

/** Short typed answers are marked automatically; long or worded ones (proofs, Tamil sentences) are self-marked. */
const taSelfMarked = (a) => /[஀-௿]|[;⇒≡∥]/.test(a) || a.length > 28;
const TA_QUIZ_TYPE = { mcq: ["mcq", "Multiple choice"], truefalse: ["true_false", "True or false"], numeric: ["numeric", "Numerical answer"] };

function taQuestion(q) {
  const keys = "ABCDEFGH";
  const base = {
    difficulty: q.difficulty || "",
    question: q.question,
    correct: q.correct_answer || "",
    ...(q.hint ? { hint: textOf(q.hint) } : {}),
    steps: (q.solution?.steps || []).map(taStepText).filter(Boolean),
    explanation: [textOf(q.explanation), q.common_mistake ? `${q.common_mistake.label || "Common mistake"}: ${textOf(q.common_mistake)}` : ""]
      .filter(Boolean)
      .join("\n"),
  };
  if (q.options?.length)
    return {
      type: TA_QUIZ_TYPE[q.type]?.[0] || "mcq",
      typeLabel: TA_QUIZ_TYPE[q.type]?.[1] || "Multiple choice",
      ...base,
      options: q.options.map((text, i) => ({ key: keys[i], text })),
      answer: keys[q.correct_option_index],
    };
  const accepted = [...new Set([q.correct_answer, ...(q.accepted_answers || []), ...(typeof q.numeric_value === "number" ? [String(q.numeric_value)] : [])].filter(Boolean))];
  const tolerance = q.tolerance > 0 ? { tolerance: q.tolerance } : {};
  if (q.type === "numeric") return { type: "numeric", typeLabel: "Numerical answer", ...base, accepted, ...tolerance };
  if (typeof q.numeric_value === "number" || q.accepted_answers?.length || !taSelfMarked(q.correct_answer || ""))
    return { type: "short_typed", typeLabel: "Short answer", ...base, accepted, ...tolerance };
  return { type: "short_answer", typeLabel: "Problem solving", ...base };
}

const TA_TRANSLATED_NOTE = "Based on a translation of the English-medium paper (the official Tamil-medium paper was not available).";

function taPaper(q) {
  const year = Number(String(q.year).match(/\d{4}/)?.[0]);
  const stepsOf = (p) => (q.solution?.[p]?.steps || []).map(taStepText).filter(Boolean);
  return {
    year,
    ...(String(q.year) !== String(year) ? { yearLabel: String(q.year) } : {}),
    paper: String(q.paper_label || "").replace(/^Paper\s*/i, "") || "I",
    part: String(q.part || "").replace(/^Part\s*/i, "") || "A",
    number: q.question_number,
    marks: q.marks ?? null,
    variant: true,
    ...(q.skill_tested ? { skill: q.skill_tested } : {}),
    question: q.question,
    answer: q.answer || "",
    steps: Object.fromEntries(PATHWAYS.map((p) => [p, stepsOf(p)])),
    marking: q.exam_tip ? [textOf(q.exam_tip)] : [],
    ...(q.translation_status === "practice_variant_of_translated_paper" ? { note: TA_TRANSLATED_NOTE } : {}),
    also: (q.secondary_chapters || [])
      .map((cid) => cid.match(/G(\d+)-C(\d+)$/i))
      .filter(Boolean)
      .map((m) => ({ grade: Number(m[1]), number: Number(m[2]) })),
  };
}

function taFormula(e) {
  const fo = textOf(e.explanation_foundation);
  const st = textOf(e.explanation_standard);
  const note = [textOf(e.note), textOf(e.remember)].filter(Boolean).join("\n");
  return {
    type: "formula",
    name: e.name,
    formula: e.formula || "",
    pathways: e.pathways?.length ? e.pathways : PATHWAYS,
    ...(e.symbols?.length ? { symbols: e.symbols.map((s) => `${s.symbol} = ${s.meaning}`) } : {}),
    ...(e.application ? { when: textOf(e.application) } : {}),
    ...(e.units ? { units: e.units } : {}),
    ...(e.example ? { example: textOf(e.example) } : {}),
    ...(e.common_mistake ? { mistake: textOf(e.common_mistake) } : {}),
    ...(note ? { note } : {}),
    ...(fo || st ? { notes: { foundation: fo || st, standard: st || fo } } : {}),
  };
}

/** Item positions for each pathway, in the order of the chapter's pathway_index. */
function taOrder(ch, list) {
  const index = new Map(list.map((x, i) => [x.content_id, i]));
  return Object.fromEntries(
    PATHWAYS.map((p) => [
      p,
      (ch?.pathway_index?.[p] ?? list.filter((x) => x.pathways?.includes(p)).map((x) => x.content_id)).map((id) => index.get(id)).filter((i) => i !== undefined),
    ]),
  );
}

/** LaTeX → readable plain text. Only for what is not drawn as maths: reading time, the AI tutor's search, headings. */
function taMarkdownMath(text) {
  let out = text.replace(/\\(?:dfrac|tfrac|frac)\{([^{}]*)\}\{([^{}]*)\}/g, "($1)/($2)");
  for (let i = 0; i < 8; i++) {
    const next = out.replace(/\\(?:dfrac|tfrac|frac)\{([^{}]*)\}\{([^{}]*)\}/g, "($1)/($2)");
    if (next === out) break;
    out = next;
  }
  out = out
    .replace(/\^\s*(?:\{\\circ\}|\\circ)/g, "°")
    .replace(/\\sqrt\{([^{}]*)\}/g, "√($1)")
    .replace(/\\hat\{([^{}]*)\}/g, "$1̂")
    .replace(/\\bar\{([^{}]*)\}/g, "$1̄")
    .replace(/\\(?:text|mathrm|mathbf|mathbb|boxed|overline|underline)\{([^{}]*)\}/g, "$1")
    .replace(/\\begin\{(?:aligned|array|cases|matrix|pmatrix|bmatrix)\}(?:\{[^}]*\})?/g, "")
    .replace(/\\end\{(?:aligned|array|cases|matrix|pmatrix|bmatrix)\}/g, "")
    .replace(/\\\\/g, "<br>");
  const symbols = new Map([
    [String.raw`\times`, "×"], [String.raw`\cdot`, "·"], [String.raw`\div`, "÷"], [String.raw`\pi`, "π"], [String.raw`\theta`, "θ"],
    [String.raw`\angle`, "∠"], [String.raw`\triangle`, "△"], [String.raw`\parallel`, "∥"], [String.raw`\perp`, "⊥"],
    [String.raw`\le`, "≤"], [String.raw`\ge`, "≥"], [String.raw`\neq`, "≠"], [String.raw`\ne`, "≠"], [String.raw`\approx`, "≈"],
    [String.raw`\equiv`, "≡"], [String.raw`\cap`, "∩"], [String.raw`\cup`, "∪"], [String.raw`\in`, "∈"], [String.raw`\notin`, "∉"],
    [String.raw`\Rightarrow`, "⇒"], [String.raw`\Longrightarrow`, "⇒"], [String.raw`\to`, "→"], [String.raw`\therefore`, "∴"],
    [String.raw`\pm`, "±"], [String.raw`\mp`, "∓"], [String.raw`\sum`, "Σ"], [String.raw`\log`, "log"], [String.raw`\lg`, "lg"],
    [String.raw`\sin`, "sin"], [String.raw`\cos`, "cos"], [String.raw`\tan`, "tan"], [String.raw`\circ`, "°"], [String.raw`\%`, "%"],
    [String.raw`\ldots`, "…"], [String.raw`\dots`, "…"], [String.raw`\cdots`, "⋯"], [String.raw`\quad`, " "], [String.raw`\qquad`, "  "],
    [String.raw`\,`, " "], [String.raw`\;`, " "], [String.raw`\!`, ""], [String.raw`\left`, ""], [String.raw`\right`, ""],
    [String.raw`\{`, "{"], [String.raw`\}`, "}"], [String.raw`\_`, "_"], [String.raw`\checkmark`, "✓"], [String.raw`\blacksquare`, "■"],
    [String.raw`\Longleftrightarrow`, "⇔"], [String.raw`\iff`, "⇔"], [String.raw`\implies`, "⇒"], [String.raw`\propto`, "∝"],
    [String.raw`\varnothing`, "∅"], [String.raw`\infty`, "∞"], [String.raw`\alpha`, "α"], [String.raw`\beta`, "β"], [String.raw`\gamma`, "γ"],
    [String.raw`\Delta`, "Δ"], [String.raw`\ell`, "ℓ"], [String.raw`\gtrless`, "≷"], [String.raw`\setminus`, "\\"],
  ]);
  for (const [source, target] of [...symbols].sort((a, b) => b[0].length - a[0].length)) out = out.split(source).join(target);
  const superscripts = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹", "+": "⁺", "-": "⁻", "−": "⁻", "=": "⁼", "(": "⁽", ")": "⁾", n: "ⁿ", x: "ˣ", y: "ʸ" };
  return out
    .replace(/\\[a-zA-Z]+/g, "")
    .replace(/\\[()[\]]/g, "")
    .replace(/\$\$?/g, "")
    .replace(/\^\{([^{}]+)\}|\^([0-9])/g, (_match, grouped, single) => [...(grouped ?? single)].map((char) => superscripts[char] ?? char).join(""))
    .replace(/\\hat\s*([A-Za-z])/g, "$1̂")
    .replace(/\\bar\s*([A-Za-z])/g, "$1̄");
}

/**
 * The new notes (one JSON per pathway, all chapters) are kept as written: markdown with LaTeX maths between $ signs,
 * which the page draws with KaTeX. Only the picture paths are pointed at the folder the pictures are published to.
 */
const MATHS_UPDATED = {
  en: { dir: path.join(CONTENT, "maths-ol-en", "updated_notes"), file: "Mathematics_English_", assets: "/maths/notes/assets/", out: path.join(ROOT, "public", "maths", "notes"), labels: { deeper: "Go deeper: exam-level notes", extra: "More" } },
  ta: { dir: MATHS_TA_UPDATED_NOTES, file: "Mathematics_Tamil_", assets: "/maths/ta/notes/assets/", out: MATHS_TA_UPDATED_PUBLIC, labels: { deeper: "ஆழமாகக் கற்க: பரீட்சை மட்டக் குறிப்புகள்", extra: "மேலும்" } },
};
/**
 * The notes write many display equations as one line, $$ ... $$, directly between lines of text. A markdown parser
 * reads that as maths inside the sentence (it cannot be centred, and a long one runs off the screen). Putting the
 * $$ on their own lines makes it a display equation: centred, and scrolling sideways when wider than a phone.
 */
function displayMath(markdown) {
  const lines = markdown.split("\n");
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const open = lines[i].match(/^(>[ \t]*)?\$\$(?!\$)(.*)$/);
    if (!open) {
      out.push(lines[i]);
      continue;
    }
    const quote = open[1] ? "> " : "";
    const body = [];
    let end = -1;
    let tail = "";
    for (let j = i; j < lines.length && j < i + 80; j++) {
      const text = j === i ? open[2] : quote ? lines[j].replace(/^>[ \t]?/, "") : lines[j];
      const close = text.indexOf("$$");
      if (close >= 0) {
        if (text.slice(0, close).trim()) body.push(text.slice(0, close));
        tail = text.slice(close + 2).trim();
        end = j;
        break;
      }
      if (text.trim()) body.push(text);
    }
    if (end < 0 || tail || !body.length) {
      out.push(lines[i]);
      continue;
    }
    const blank = quote ? ">" : "";
    out.push(blank, `${quote}$$`, ...body.map((l) => quote + l), `${quote}$$`, blank);
    i = end;
  }
  return out.join("\n");
}

const updatedNotesCache = {};
function updatedChapter(medium, grade, number, pathway) {
  const m = MATHS_UPDATED[medium];
  if (updatedNotesCache[medium] === undefined) {
    updatedNotesCache[medium] = {};
    for (const p of PATHWAYS) {
      const file = path.join(m.dir, m.file + p[0].toUpperCase() + p.slice(1) + "_Notes.json");
      if (!exists(file)) {
        updatedNotesCache[medium] = null;
        break;
      }
      const data = JSON.parse(read(file));
      updatedNotesCache[medium][p] = new Map(data.grades.flatMap((g) => g.chapters.map((ch) => [g.grade + ":" + ch.chapter_number, ch])));
    }
  }
  if (!updatedNotesCache[medium]) return null;
  const chapter = updatedNotesCache[medium][pathway].get(grade + ":" + number);
  if (!chapter) throw new Error("Missing updated " + medium + " Mathematics " + pathway + " notes for Grade " + grade + ", Chapter " + number);
  return chapter;
}

/**
 * ONE note per chapter (students should not have to choose a pathway): the Foundation lesson, with the Standard
 * version of each section in a collapsible "Go deeper" box (see scripts/maths-merge.mjs).
 */
function combinedNote(medium, grade, number) {
  const m = MATHS_UPDATED[medium];
  const f = updatedChapter(medium, grade, number, "foundation");
  const s = updatedChapter(medium, grade, number, "standard");
  if (!f || !s) return null;
  const lesson = addMathsWidgets(displayMath(f.content_markdown), grade, number, medium);
  const markdown = mergePathways(stepWorkings(lesson, medium), displayMath(s.content_markdown), m.labels).replace(/!\[([^\]]*)\]\(assets\/([^)]+)\)/g, "![$1](" + m.assets + "$2)");
  const concepts = [...lesson.matchAll(/^##\s+(.+?)\s*#*\s*$/gm)].map((match) => ({ title: taMarkdownMath(match[1]), blocks: [] }));
  const revise = reviseNotes([lesson, displayMath(s.content_markdown)]);
  return { intro: "", remember: "", markdown, concepts, revise };
}

function publishMathsNoteAssets() {
  for (const m of Object.values(MATHS_UPDATED)) {
    const assets = path.join(m.dir, "assets");
    if (!exists(assets)) continue;
    fs.mkdirSync(m.out, { recursive: true });
    fs.cpSync(assets, path.join(m.out, "assets"), { recursive: true });
  }
}

function readMathsGradeTa(subject, grade) {
  const dir = path.join(CONTENT, subject.dir, `Grade_${grade}_Tamil`);
  const load = (section) => JSON.parse(read(path.join(dir, `Mathematics_Grade${grade}_Tamil_${section}.json`)));
  const notes = load("Notes");
  const byId = (file) => new Map(file.chapters.map((c) => [c.chapter_id, c]));
  const cardsBy = byId(load("Flashcards"));
  const quizBy = byId(load("Quizzes"));
  const papersBy = byId(load("Past_Papers"));
  const formulasBy = byId(load("Formula_Bank"));

  return [...notes.chapters]
    .sort((a, b) => a.chapter_sequence - b.chapter_sequence)
    .map((ch) => {
      const id = ch.chapter_id;
      const pathwayNotes = { all: combinedNote("ta", grade, ch.chapter_sequence) || taNotes(ch.pathways?.standard) };
      const cardList = cardsBy.get(id)?.cards ?? [];
      const cardOrder = taOrder(cardsBy.get(id), cardList);
      const quizList = quizBy.get(id)?.questions ?? [];
      const quizOrder = taOrder(quizBy.get(id), quizList);
      const paperList = [...(papersBy.get(id)?.questions ?? [])]
        .map(taPaper)
        .sort((a, b) => a.paper.localeCompare(b.paper) || a.part.localeCompare(b.part) || a.year - b.year || a.number - b.number);
      const years = {};
      for (const q of paperList) years[q.year] = (years[q.year] || 0) + 1;
      const formulaList = (formulasBy.get(id)?.entries ?? []).map(taFormula);

      const maths = {
        subtopics: ch.subtopics || [],
        notes: pathwayNotes,
        cards: cardList.map((c) => ({ front: c.question, back: c.answer })),
        cardOrder,
        quiz: quizList.map(taQuestion),
        quizOrder,
        papers: paperList,
        papersNote: "",
        formulas: formulaList,
      };
      const count = (p) => ({
        minutes: minutesOf(taNotesText(pathwayNotes[p])),
        flashcards: cardOrder[p].length,
        quiz: quizOrder[p].length,
        formulas: formulaList.filter((e) => e.pathways.includes(p)).length,
      });
      const body = taNotesText(pathwayNotes.all);
      return {
        number: ch.chapter_sequence,
        title: ch.chapter_title,
        notes: {
          title: ch.chapter_title,
          body,
          objectives: ch.subtopics || [],
          headings: (pathwayNotes.all?.concepts ?? []).map((c) => ({ depth: 2, text: c.title })),
          minutes: minutesOf(body),
        },
        flashcards: [],
        quiz: [],
        pastPapers: { mcq: [], structured: [], related: "", pattern: "", years },
        maths,
        formulas: formulaList.length,
        mathsCards: cardList.length,
        mathsQuiz: quizList.length,
        pathwayCounts: Object.fromEntries(PATHWAYS.map((p) => [p, count(p)])),
      };
    })
    .map((ch) => foldPathways(ch, taNotesText));
}

// ── Science (JSON, schema 1.1.0) ──
// English: content/science-ol-en/Science_G<g>_EN_<Category>/data/Science_G<g>_EN_<Category>.json
// Tamil:   content/science-ol/data_ta/Science_G<g>_TA_<Category>.json
// Category = Notes, Flashcards, Quizzes, PastPapers, RevisionBank. Both mediums use the same schema and IDs (docs/SCHEMA.md).
// Turned into the same shape as Mathematics (pathways, notes blocks, quiz), plus Paper I MCQs (scored practice) and a
// revision bank. Images: public/science/<relative path> (English) and public/science/ta/<relative path> (Tamil).

const SCIENCE_PUBLIC = path.join(ROOT, "public", "science");
const SCIENCE_EN = { code: "EN", data: null, images: "" };
const sciencePackage = (subject) => subject.sciencePackage ?? SCIENCE_EN;

/** One content file: Science_G10_TA_Notes.json in the data folder, or Science_G10_EN_Notes/data/Science_G10_EN_Notes.json. */
function scienceFile(subject, grade, cat) {
  const pkg = sciencePackage(subject);
  const name = `Science_G${grade}_${pkg.code}_${cat}`;
  return pkg.data ? path.join(CONTENT, subject.dir, pkg.data, `${name}.json`) : path.join(CONTENT, subject.dir, name, "data", `${name}.json`);
}

/** The grades with a notes file, e.g. [10, 11]. */
function scienceGrades(subject) {
  const pkg = sciencePackage(subject);
  const where = pkg.data ? path.join(CONTENT, subject.dir, pkg.data) : path.join(CONTENT, subject.dir);
  const re = new RegExp(`^Science_G(\\d+)_${pkg.code}_Notes${pkg.data ? "\\.json" : ""}$`);
  return fs
    .readdirSync(where)
    .map((f) => f.match(re)?.[1])
    .filter(Boolean)
    .map(Number)
    .sort((a, b) => a - b);
}

/** asset_id → { src, alt, w, h }, from every image manifest of the subject (one per package, or one for all). */
function scienceImages(subject) {
  const map = new Map();
  const base = path.join(CONTENT, subject.dir);
  const folder = sciencePackage(subject).images;
  const manifests = [path.join(base, "assets", "images", "image_manifest.json"), ...fs.readdirSync(base).map((pkg) => path.join(base, pkg, "assets", "images", "image_manifest.json"))];
  for (const manifest of manifests) {
    if (!exists(manifest)) continue;
    for (const a of JSON.parse(read(manifest)).assets) {
      const rel = path.posix.join(folder, a.relative_path.replace(/^assets\/images\//, ""));
      const file = path.join(SCIENCE_PUBLIC, rel);
      if (!exists(file)) {
        console.warn(`  ! science image missing: ${rel}`);
        continue;
      }
      let w = 360, h = 300;
      if (/\.svg$/i.test(file)) {
        const svg = read(file);
        const box = svg.match(/viewBox="[\d.-]+[ ,]+[\d.-]+[ ,]+([\d.]+)[ ,]+([\d.]+)"/);
        if (box) [w, h] = [Number(box[1]), Number(box[2])];
      } else {
        const buf = fs.readFileSync(file);
        if (buf.toString("ascii", 12, 16) === "IHDR") [w, h] = [buf.readUInt32BE(16), buf.readUInt32BE(20)];
      }
      map.set(a.asset_id, { src: `/science/${rel}`, alt: a.alt_text || a.description || "", w: Math.round(w), h: Math.round(h) });
    }
  }
  return map;
}

const SCI_TEXT_CALLOUT = {
  did_you_know: ["did_you_know", "Did you know?"],
  science_around_you: ["science_around_you", "Science around you"],
  observe_it: ["observe_it", "Observe it"],
  remember_this: ["foundation_reminder", "Remember this"],
  common_mistake: ["common_mistake", "Common mistake"],
  exam_tip: ["exam_tip", "Exam tip"],
};
const SCI_REVEAL_CALLOUT = { think_about_it: "Think about it", quick_check: "Quick check", try_it_yourself: "Try it yourself" };

function sciBlocks(b, img) {
  const pic = (ref, caption) => {
    const i = img.get(ref);
    if (!i) {
      if (ref) console.warn(`  ! science image not in a manifest: ${ref}`);
      return null;
    }
    return { type: "diagram", ...i, alt: caption || i.alt };
  };
  switch (b.type) {
    case "text":
      return [{ type: "explanation", label: "", text: b.text }];
    case "bullets":
      return [b.title ? { type: "box", label: b.title, items: b.items } : { type: "explanation", label: "", items: b.items }];
    case "definition":
      return [{ type: "definition", label: "Definition", text: [`**${b.term}**: ${b.definition}`, b.simple_explanation].filter(Boolean).join("\n") }];
    case "table":
      return [{ type: "explanation", label: "", head: b.headers, table: b.rows, ...(b.caption ? { caption: b.caption } : {}) }];
    case "image":
      return [pic(b.image_ref, b.caption)];
    case "formula":
      return [
        {
          type: "formula",
          label: b.name || "Formula",
          math: b.expression,
          items: (b.symbols || []).map((s) => `${s.symbol} = ${s.meaning}${s.unit ? ` (${s.unit})` : ""}`),
          ...(b.rearrangements?.length ? { text: `Rearranged: ${b.rearrangements.join(";  ")}` } : {}),
        },
      ];
    case "vocabulary":
      return [{ type: "box", label: "Words to know", items: b.items.map((v) => `**${v.term}**: ${v.simple_meaning}${v.example ? ` (e.g. ${v.example})` : ""}`) }];
    case "chemical_equation":
      return [{ type: "equation", label: b.title || "Equation", math: b.equation || b.word_equation, text: [b.equation ? b.word_equation : "", b.explanation].filter(Boolean).join("\n") }];
    case "worked_example":
      return [
        b.image_ref ? pic(b.image_ref) : null,
        {
          type: "worked_example",
          label: b.title ? `Example: ${b.title}` : "Worked example",
          question: [b.problem, b.given?.length ? `Given: ${b.given.join(";  ")}` : "", b.required ? `Find: ${b.required}` : ""].filter(Boolean).join("\n"),
          steps: (b.steps || []).map((s) => ({ step: s.working || s.explanation, ...(s.working && s.explanation ? { reason: s.explanation } : {}) })),
          answer: b.final_answer || "",
        },
        b.common_mistake ? { type: "common_mistake", label: "Common mistake", text: b.common_mistake } : null,
      ];
    case "experiment":
      return [
        {
          type: "experiment",
          label: b.title || "Experiment",
          aim: b.aim || "",
          materials: b.materials || [],
          safety: b.safety || [],
          steps: b.steps || [],
          observations: b.observations || "",
          conclusion: b.conclusion || "",
          ...(b.explanation ? { explanation: b.explanation } : {}),
          ...(b.precautions?.length ? { precautions: b.precautions } : {}),
          ...(b.exam_tip ? { tip: b.exam_tip } : {}),
          ...(b.image_ref && img.get(b.image_ref) ? { image: img.get(b.image_ref) } : {}),
        },
      ];
    case "callout": {
      if (SCI_REVEAL_CALLOUT[b.callout_type] || b.question)
        return [
          {
            type: "practice",
            label: SCI_REVEAL_CALLOUT[b.callout_type] || "Try it yourself",
            question: b.question,
            answer: b.answer || "",
            ...(b.explanation ? { solution: b.explanation } : {}),
          },
        ];
      const [type, label] = SCI_TEXT_CALLOUT[b.callout_type] || ["box", ""];
      return [{ type, label, text: b.text }];
    }
    default:
      console.warn(`  ! science notes block type not shown: ${b.type}`);
      return [];
  }
}

function sciNotes(p, topicNumbers, img) {
  if (!p) return null;
  const blocks = (list) => (list || []).flatMap((b) => sciBlocks(b, img)).filter(Boolean);
  const intro = p.introduction || {};
  const sum = p.chapter_summary || {};
  return {
    intro: [intro.why_it_matters, intro.after_this_chapter].filter(Boolean).join("\n"),
    remember: "",
    before: blocks(p.before_you_begin),
    concepts: [...(p.topics || [])]
      .sort((a, b) => a.display_order - b.display_order)
      .map((t) => ({ title: t.title, ...(topicNumbers.get(t.topic_id) ? { number: topicNumbers.get(t.topic_id) } : {}), blocks: blocks(t.blocks) })),
    summary: {
      points: sum.summary || [],
      formulae: sum.key_formulae || [],
      exam: sum.essential_exam_points || [],
      checklist: sum.learning_checklist || [],
    },
  };
}

function sciNotesText(n, withDeeper = false) {
  if (!n) return "";
  const parts = [n.intro];
  const add = (b) =>
    parts.push(
      b.math, b.text, ...(b.items || []), ...(b.table || []).map((r) => r.join(" | ")), b.question,
      ...(b.steps || []).map((s) => (typeof s === "string" ? s : `${s.step} ${s.reason || ""}`)), b.answer, b.solution, b.aim, b.observations, b.conclusion,
    );
  (n.before || []).forEach(add);
  if (withDeeper) (n.beforeDeeper || []).forEach(add);
  for (const c of n.concepts) {
    parts.push(`## ${c.title}`);
    c.blocks.forEach(add);
    if (withDeeper) (c.deeper || []).forEach(add);
  }
  parts.push(...(n.summary?.points || []));
  return parts.filter(Boolean).join("\n\n");
}

const SCI_DIFFICULTY = { foundation: "Easy", intermediate: "Intermediate", exam: "Exam level" };
/** Short answers ("Nitrogen", "2.5 m s⁻²") are typed and marked; longer ones are self-marked. */
const sciTyped = (a) => a.length <= 24 && a.split(/\s+/).length <= 4 && !/[;,]|\band\b|மற்றும்/.test(a);

/**
 * Typed answers that also count: the number without its unit ("5 m s⁻¹" → "5"; not "3.011 × 10²³"),
 * and a name without its bracketed formula ("Carbon monoxide (CO)" → "Carbon monoxide", "CO").
 */
function sciAccepted(a) {
  const out = [a];
  const unit = a.match(/^([−-]?\d[\d ]*(?:\.\d+)?)\s*([A-Za-z°%][A-Za-z°%\s⁻⁰¹²³⁴⁵⁶⁷⁸⁹/]*)$/);
  if (unit) out.push(unit[1].replace(/\s/g, ""));
  const named = a.match(/^(.+?)\s+\(([^()]+)\)$/);
  if (named) out.push(named[1], named[2]);
  return out;
}

function sciQuestion(q, img) {
  const base = {
    difficulty: SCI_DIFFICULTY[q.difficulty] || q.difficulty || "",
    question: q.question,
    correct: q.correct_answer || "",
    steps: q.working || [],
    explanation: q.explanation || "",
    ...(q.image_ref && img.get(q.image_ref) ? { diagram: img.get(q.image_ref) } : {}),
  };
  if (q.options?.length) {
    const right = q.options.find((o) => o.key === q.correct_answer);
    return {
      type: q.question_type === "true_false" ? "true_false" : "mcq",
      typeLabel: q.question_type === "true_false" ? "True or false" : "Multiple choice",
      ...base,
      correct: right ? right.text : base.correct,
      options: q.options.map((o) => ({ key: o.key, text: o.text })),
      answer: q.correct_answer,
    };
  }
  const label = q.question_type === "calculation" ? "Calculation" : "Short answer";
  if (sciTyped(q.correct_answer || "")) return { type: q.question_type === "calculation" ? "numeric" : "short_typed", typeLabel: label, ...base, accepted: sciAccepted(q.correct_answer) };
  return { type: "short_answer", typeLabel: label, ...base };
}

const sciYearLabel = (q) => q.source_reference?.match(/^(\d{4}(?:\(\d{4}\))?)/)?.[1] || String(q.exam_year);
const SCI_ANSWER_SOURCE = {
  official_scheme_translated_from_sinhala: "Answer from the English translation of the Sinhala-medium marking scheme.",
  official_scheme_translated_from_english: "Answer translated from the official English-medium marking scheme (the Tamil-medium scheme is misprinted or missing for this part).",
  independently_derived: "StudyBuddy answer (not official): this part can't be read in the marking scheme.",
};

/** Paper I item → a quiz question for the scored MCQ practice. "All" / two-answer scheme items accept those keys. */
function sciPaperMcq(q, img) {
  const official = q.answer.official_answer || "";
  const keys = [...official.matchAll(/\((\d)\)/g)].map((m) => m[1]);
  const all = /\ball\b|எல்லா விடை/i.test(official);
  const accept = all ? q.options.map((o) => o.key) : keys;
  const first = keys[0] || q.options[0].key;
  const year = sciYearLabel(q);
  return {
    type: "mcq",
    typeLabel: `Paper I · Q${q.question_number}`,
    difficulty: year,
    question: q.question_text,
    options: q.options.map((o) => ({ key: o.key, text: o.text })),
    answer: first,
    ...(accept.length > 1 ? { answers: accept } : {}),
    correct: all && !keys.length ? "All answers accepted" : keys.map((k) => `(${k}) ${q.options.find((o) => o.key === k)?.text ?? ""}`).join(" or ") + (all && keys.length ? " (the scheme accepts every answer)" : ""),
    steps: q.explanation?.working || [],
    explanation: [q.explanation?.text, SCI_ANSWER_SOURCE[q.answer.answer_source]].filter(Boolean).join("\n"),
    ...((q.image_refs || []).some((r) => img.get(r)) ? { images: q.image_refs.map((r) => img.get(r)).filter(Boolean) } : {}),
  };
}

function sciPaper(q, img) {
  const n = Number(q.question_number);
  const working = q.explanation?.working || [];
  return {
    year: q.exam_year,
    ...(sciYearLabel(q) !== String(q.exam_year) ? { yearLabel: sciYearLabel(q) } : {}),
    paper: "II",
    part: n <= 4 ? "A" : "B",
    number: n,
    ...(q.sub_question ? { subsection: q.sub_question } : {}),
    marks: q.marks ?? null,
    ...(q.context ? { context: q.context } : {}),
    question: q.question_text,
    ...((q.image_refs || []).some((r) => img.get(r)) ? { images: q.image_refs.map((r) => img.get(r)).filter(Boolean) } : {}),
    answer: q.answer.official_answer || "",
    ...(q.answer.answer_image_ref && img.get(q.answer.answer_image_ref) ? { answerImage: img.get(q.answer.answer_image_ref) } : {}),
    ...(SCI_ANSWER_SOURCE[q.answer.answer_source] ? { answerNote: SCI_ANSWER_SOURCE[q.answer.answer_source] } : {}),
    steps: { all: working },
    marking: (q.answer.mark_breakdown || []).map((m) => `${m.criterion} (${m.marks} ${m.marks === 1 ? "mark" : "marks"})`),
    ...(q.answer.marking_note ? { markingNote: q.answer.marking_note } : {}),
    ...(q.explanation?.text ? { explanation: q.explanation.text } : {}),
    also: (q.related_chapter_ids || [])
      .map((cid) => cid.match(/_g(\d+)_c(\d+)$/))
      .filter(Boolean)
      .map((m) => ({ grade: Number(m[1]), number: Number(m[2]) })),
  };
}

const SCI_REVISION_ITEM = {
  formulae: (it) => ({
    heading: it.name,
    math: it.formula,
    lines: [
      ["Where", (it.symbols || []).map((s) => `${s.symbol} = ${s.meaning}${s.unit ? ` (${s.unit})` : ""}`).join(" · ")],
      ["Unit", it.unit],
      ["Rearranged", (it.rearrangements || []).join(";  ")],
      ["Example", it.worked_example],
      ["Common mistake", it.common_mistake],
    ],
  }),
  symbols: (it) => ({ heading: it.name || it.symbol, math: it.formula || it.symbol, lines: [["Meaning", it.meaning], ["Valency", it.valency], ["Note", it.note]] }),
  units: (it) => ({ heading: it.quantity, lines: [["Unit", it.unit || [it.unit_symbol, it.unit_name ? `(${it.unit_name})` : ""].filter(Boolean).join(" ")], ["Meaning", it.meaning], ["Note", it.note]] }),
  conversions: (it) => ({ heading: `${it.from} → ${it.to}`, lines: [["Rule", it.rule], ["Example", it.example]] }),
  definitions: (it) => ({ heading: it.term, lines: [["", it.definition]] }),
  diagrams: (it) => ({ heading: it.caption, image: it.image_ref, lines: [["Key point", it.key_point]] }),
  equations: (it) => ({ heading: it.title, math: it.equation || it.symbol, lines: [["Word equation", it.word], ["Note", it.note]] }),
  experiments: (it) => ({ heading: it.name, lines: [["Reagent", it.reagent], ["Positive result", it.positive], ["Method", it.method], ["Result", it.result]] }),
  common_mistakes: (it) => ({ heading: it.area, lines: [["Mistake", it.mistake], ["Correct", it.correct]] }),
};

function sciRevision(sections, img) {
  return (sections || [])
    .map((s) => ({
      type: s.section_type,
      title: s.title,
      items: s.items
        .map((it) => {
          const make = SCI_REVISION_ITEM[s.section_type];
          if (!make) return null;
          const { image, lines, ...rest } = make(it);
          return {
            ...rest,
            ...(image && img.get(image) ? { image: img.get(image) } : {}),
            lines: lines.filter(([, v]) => v && String(v).trim()).map(([label, text]) => ({ label, text: String(text) })),
          };
        })
        .filter(Boolean),
    }))
    .filter((s) => s.items.length);
}

function readScienceGrade(subject, grade, img) {
  const load = (cat) => JSON.parse(read(scienceFile(subject, grade, cat)));
  const notes = load("Notes");
  const byId = (file) => new Map(file.chapters.map((c) => [c.chapter_id, c]));
  const cardsBy = byId(load("Flashcards"));
  const quizBy = byId(load("Quizzes"));
  const papersBy = byId(load("PastPapers"));
  const revisionBy = byId(load("RevisionBank"));
  // one study path: every card and question, in the package's order
  const orderOf = (list) => ({ all: list.map((x, i) => [x, i]).sort((a, b) => a[0].display_order - b[0].display_order).map(([, i]) => i) });

  return [...notes.chapters]
    .filter((ch) => ch.content_status !== "pending")
    .sort((a, b) => a.display_order - b.display_order)
    .map((ch) => {
      const id = ch.chapter_id;
      const topicNumbers = new Map((ch.topics || []).map((t) => [t.topic_id, t.topic_number]));
      const merged = mergeScienceNotes(sciNotes(ch.pathways?.foundation, topicNumbers, img), sciNotes(ch.pathways?.standard, topicNumbers, img));
      const pathwayNotes = { all: addScienceWidgets(merged, grade, ch.chapter_number, subject.lang) };
      const cardList = cardsBy.get(id)?.flashcards ?? [];
      const quizList = quizBy.get(id)?.questions ?? [];
      const ppList = [...(papersBy.get(id)?.questions ?? [])].sort((a, b) => a.display_order - b.display_order);
      const mcqList = ppList.filter((q) => q.paper === "I" && q.options?.length).sort((a, b) => a.exam_year - b.exam_year || Number(a.question_number) - Number(b.question_number));
      const paperList = ppList
        .filter((q) => !(q.paper === "I" && q.options?.length))
        .map((q) => sciPaper(q, img))
        .sort((a, b) => a.year - b.year || a.number - b.number || String(a.subsection || "").localeCompare(String(b.subsection || ""), "en", { numeric: true }));
      const years = {};
      for (const q of ppList) years[q.exam_year] = (years[q.exam_year] || 0) + 1;
      const revision = sciRevision(revisionBy.get(id)?.sections, img);
      const revisionCount = revision.reduce((n, s) => n + s.items.length, 0);
      const cardOrder = orderOf(cardList);
      const quizOrder = orderOf(quizList);

      const maths = {
        subtopics: (ch.topics || []).map((t) => t.title),
        notes: pathwayNotes,
        cards: cardList.map((c) => ({
          front: c.front,
          back: [c.back, cardExtra(c.explanation)].filter(Boolean).join("\n"),
          ...(c.image_ref && img.get(c.image_ref) ? { image: img.get(c.image_ref) } : {}),
        })),
        cardOrder,
        quiz: quizList.map((q) => sciQuestion(q, img)),
        quizOrder,
        papers: paperList,
        paperMcq: mcqList.map((q) => sciPaperMcq(q, img)),
        papersNote: "",
        formulas: [],
        revision,
      };
      const count = (p) => ({
        minutes: minutesOf(sciNotesText(pathwayNotes[p])),
        flashcards: cardOrder[p].length,
        quiz: quizOrder[p].length,
        formulas: revisionCount,
      });
      const body = sciNotesText(pathwayNotes.all, true);
      const learn = ch.pathways?.foundation?.introduction?.what_you_will_learn || ch.pathways?.standard?.introduction?.what_you_will_learn;
      return {
        number: ch.chapter_number,
        title: ch.chapter_name,
        notes: {
          title: ch.chapter_name,
          body,
          objectives: learn?.length ? learn : (ch.topics || []).map((t) => t.title),
          headings: (pathwayNotes.all?.concepts ?? []).map((c) => ({ depth: 2, text: c.title })),
          minutes: minutesOf(sciNotesText(pathwayNotes.all)),
        },
        flashcards: [],
        quiz: [],
        pastPapers: { mcq: [], structured: [], related: "", pattern: "", years },
        maths,
        formulas: revisionCount,
        mathsCards: cardList.length,
        mathsQuiz: quizList.length,
        paperItems: ppList.length,
        mcqItems: mcqList.length,
        pathwayCounts: { all: count("all") },
      };
    });
}

// ── Tamil language & literature (JSON package, files 01–20) ──
// Three sections, each covering Grade 10 and 11 and listed like a "grade" with the number TAMIL_SECTIONS gives:
// Grammar (33 topics GR01–GR33, files 01–04), Literature (the 18 anthology lessons LIT01–LIT18, files 05–12) and
// Writing (16 skills WS01–WS16, files 19–20). The textbook lessons (G10-CH*, G11-CH*, files 13–18) are not listed:
// their grammar and writing parts are taught in those topics, and every past-paper question belongs to one of them.
// The chapter number is the record's own number (GR13 → 13), so links stay the same; `group` orders the list.
const TAMIL_SECTIONS = {
  20: { id: "grammar", name: "Grammar", nameLocal: "இலக்கணம்", unit: "Topic", unitLocal: "பகுதி" },
  22: { id: "literature", name: "Literature", nameLocal: "இலக்கியம்", unit: "Lesson", unitLocal: "பாடம்" },
  21: { id: "writing", name: "Writing", nameLocal: "எழுத்துத் திறன்", unit: "Skill", unitLocal: "திறன்" },
};
const TAMIL_SECTION_ORDER = ["20", "22", "21"];
const TAMIL_GROUPS = {
  20: [
    ["எழுத்தும் ஒலியும்", "Paper I · Q21–22", [1, 2]],
    ["சொல் இலக்கணம்", "Paper I · Q22–30 · Paper II · Q1", [3, 4, 5, 6, 7, 8, 9]],
    ["புணர்ச்சியும் தொகையும்", "Paper I · Q24–30 · Paper II · Q1", [10, 11, 12]],
    ["வாக்கியம்", "Paper II · Q1 · Paper I · Q35, 36, 40", [13, 14, 15, 16, 32]],
    ["சொல்வளம்", "Paper I · Q1–14, 28, 31–35", [17, 18, 19, 25, 26, 33, 27, 28, 29, 31]],
    ["மரபும் பழமொழியும்", "Paper I · Q6–20", [20, 21, 22, 23, 24]],
    ["அணிகள்", "Paper I · Q38, 39", [30]],
  ],
  22: [
    ["தரம் 10 பாடங்கள்", "Anthology lessons 1–9 · Paper III", [1, 2, 3, 4, 5, 6, 7, 8, 9]],
    ["தரம் 11 பாடங்கள்", "Anthology lessons 10–18 · Paper III", [10, 11, 12, 13, 14, 15, 16, 17, 18]],
  ],
  21: [
    ["ஆக்க எழுத்து", "Paper II · Q2", [1, 16, 12, 15, 11, 14, 13]],
    ["சுருக்கமும் கருத்துணர்தலும்", "Paper II · Q3, Q4", [2, 3]],
    ["நடைமுறை எழுத்து", "Paper II · Q5 (some in Q1)", [4, 5, 6, 9, 7, 8, 10]],
  ],
};
const TAMIL_PREFIX = { 20: "GR", 22: "LIT", 21: "WS" };
// ── Tamil: plain punctuation instead of "—" and "→" ──
// The source text joins most ideas with a dash or an arrow. On screen these read as notes rather than sentences, so:
// "term — meaning" becomes "term: meaning", a longer "clause — clause" becomes "clause, clause"; "a + b → c" becomes
// "a + b = c"; an arrow after a question or an "if" clause becomes a comma; every other arrow ("Budget → பாதீடு",
// "காதல் → அவலம் → அச்சம்") becomes "➜", which the site draws as its own arrow icon (see MARKERS).
// Poems keep their own punctuation.
const TA_VERBATIM = new Set(["original_text", "line", "word_split"]);
const TA_BOUNDARY = /[\n•;:.?!(“‘"]/;
function taDashes(line, joiner) {
  const parts = line.split(/\s+[–—]\s+|\s*—\s*/);
  if (parts.length === 1) return line;
  let out = parts[0];
  for (let i = 1; i < parts.length; i++) {
    const right = parts[i];
    if (!out.trim()) { out = right; continue; }
    if (!right.trim()) continue;
    let k = out.length;
    while (k > 0 && !TA_BOUNDARY.test(out[k - 1])) k--;
    const words = out.slice(k).trim().split(/\s+/).filter(Boolean).length;
    out = out.replace(/[\s,]+$/, "") + (words <= 3 && !/[:]$/.test(out.trim()) ? ": " : joiner) + right.replace(/^[\s,:]+/, "");
  }
  return out;
}
function taArrows(line) {
  if (!line.includes("→")) return line;
  // Arrows inside one clause (between ; or a full stop) are judged together.
  return line.split(/(;\s*|\.\s+)/).map((clause) => {
    const bits = clause.split(/\s*→\s*/);
    if (bits.length === 1) return clause;
    return bits.reduce((acc, next, i) => {
      if (i === 0) return next;
      if (bits.length === 2 && /\+/.test(acc)) return `${acc} = ${next}`;
      if (/\?$/.test(acc)) return `${acc} ${next}`;
      if (/ால்$/.test(acc)) return `${acc}, ${next}`;
      return `${acc} ➜ ${next}`;
    });
  }).join("");
}
// A mistake and its correction read as two sentences: "… என்று எழுதுதல். இங்கு …".
const taPlainText = (s, key) => s.split("\n").map((l) => taArrows(taDashes(l, key === "common_mistakes" ? ". " : ", "))).join("\n");
// Emoji in the text ("🌳 🌳" on a poster, "(♂/♀)") read as stickers; the site adds its own icons where they help.
const taNoEmoji = (s) => s.replace(/[ \t]?(?!↔)\p{Extended_Pictographic}️?/gu, "").replace(/ ?\(\/?\)/g, "").replace(/^\n+/, "");
function taPlain(value, key = "") {
  if (typeof value === "string") return TA_VERBATIM.has(key) || key === "icon" ? value : taPlainText(taNoEmoji(value), key);
  if (Array.isArray(value)) return value.map((v) => taPlain(v, key));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, taPlain(v, k)]));
  return value;
}

/** Hand-made visuals for the notes (content/tamil-ol/visual/*.json, keyed by topic id). */
function tamilVisuals(dir) {
  const vdir = path.join(dir, "..", "visual");
  const out = {};
  if (!exists(vdir)) return out;
  for (const f of fs.readdirSync(vdir).filter((f) => f.endsWith(".json")).sort()) Object.assign(out, JSON.parse(read(path.join(vdir, f))));
  return taPlain(out);
}
const TAMIL_ANSWER_NOTE = {
  official_marking_scheme: "Official Marking Scheme",
  studybuddy_reconstructed: "StudyBuddy Suggested Answer",
};

function tamilPackage(dir) {
  const files = fs.readdirSync(dir).filter((f) => /^\d\d_Tamil_.+\.json$/.test(f)).sort();
  const records = [];
  for (const f of files) records.push(...taPlain(JSON.parse(read(path.join(dir, f))).records));
  const of = (type) => records.filter((r) => r.record_type === type);
  return {
    notes: new Map([...of("note"), ...of("writing_guidance")].map((r) => [r.topic_id, r])),
    cards: of("flashcard"),
    quiz: of("quiz_question"),
    papers: new Map(of("past_paper_question").map((r) => [r.id, r])),
    practice: [...of("writing_practice"), ...of("summary_exercise")],
    models: of("model_answer"),
    visuals: tamilVisuals(dir),
  };
}

// ── Tamil: the structured lesson the notes page draws (cards, colour-coded examples, activities) ──
// Codes like "(GR03, GR08)" point at other topics: shown as their titles, or dropped when they only repeat one.
function taClean(t, pkg) {
  const name = (code) => {
    const rec = pkg?.notes.get(code);
    return rec ? `‘${String(rec.title).split(/[:(]/)[0].trim()}’` : "";
  };
  return taText(t)
    .replace(/\s*\((?:(?:GR|WS|LIT)\d\d|G1[01]-CH\d\d)(?:\s*[,/]\s*(?:(?:GR|WS|LIT)\d\d|G1[01]-CH\d\d))*\)/g, "")
    .replace(/\b(?:GR|WS|LIT)\d\d\b/g, (code) => name(code) || code)
    .replace(/\s+([.,;])/g, "$1");
}
const taArr = (v) => (Array.isArray(v) ? v : v ? [v] : []);
const taLines = (v, pkg) => taArr(v).flatMap((x) => taText(x).split(/\n+/)).map((x) => taClean(x.replace(/^(?:[-•]\s*|\d+[.)]\s+)/, ""), pkg)).filter(Boolean);

/** How often the topic was asked, per year and paper (I, II, III), from the past-paper questions it owns. */
function tamilExamPattern(pkg, ids) {
  const list = [...new Set(ids || [])].map((id) => pkg.papers.get(id)).filter(Boolean);
  const years = {};
  const papers = { "Paper I": 0, "Paper II": 0, "Paper III": 0 };
  const where = {};
  let marks = 0;
  for (const q of list) {
    const row = (years[q.year] ||= [0, 0, 0]);
    const p = TAMIL_PAPER_ORDER[q.paper] ?? 0;
    if (p) row[p - 1]++;
    papers[q.paper] = (papers[q.paper] || 0) + 1;
    const n = String(q.question_number ?? "").match(/\d+/)?.[0];
    if (n) {
      const key = `${q.paper.replace("Paper ", "")}·${n}`;
      where[key] = (where[key] || 0) + 1;
    }
    marks += Number(q.marks) || (q.paper === "Paper I" ? 1 : 0);
  }
  const top = Object.entries(where).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, n]) => ({ paper: k.split("·")[0], question: Number(k.split("·")[1]), count: n }));
  const asked = Object.keys(years).length;
  return { total: list.length, asked, marks, years, papers, top };
}

/** The textbook explanation, written practice and tasks: kept as Markdown (with the reader's activities). */
function tamilDeepMarkdown(rec, pkg) {
  const c = rec.content || {};
  const parts = [
    c.background ? `### பின்னணி\n\n${taClean(c.background, pkg)}` : "",
    c.explanation && rec.topic_id.startsWith("GR") ? `### முழு விளக்கம்\n\n${taClean(c.explanation, pkg)}` : "",
    ...(c.teaching_sections || []).map((s) => `${s.heading ? `### ${taClean(s.heading, pkg)}` : ""}\n\n${taClean(s.body, pkg).replace(/^•\s+/gm, "- ")}`),
    c.subtopics?.length ? c.subtopics.map((s) => `### ${taText(s.subtopic)}\n\n${taClean(s.explanation, pkg)}`).join("\n\n") : "",
    c.textbook_reference ? `> 📖 **பாடநூல்:** ${taText(c.textbook_reference)}` : "",
  ].filter(Boolean);
  return parts.length ? tamilReading(parts.join("\n\n")) : "";
}

function tamilPracticeMarkdown(written, practice) {
  const parts = [
    written.length ? taWritten(written, true) : "",
    practice.length ? `${taText(practice[0].label || "StudyBuddy Practice Task (not a past-paper question)")}\n\n${taPractice(practice, true)}` : "",
  ].filter(Boolean);
  return parts.length ? tamilReading(parts.join("\n\n")) : "";
}

function tamilLesson(rec, pkg, written, practice) {
  const c = rec.content || {};
  const id = rec.topic_id;
  const kind = id.startsWith("GR") ? "grammar" : id.startsWith("LIT") ? "literature" : "writing";
  const clean = (t) => taClean(t, pkg);
  const pairs = (c.correct_vs_incorrect || []).map((p) => ({ incorrect: clean(p.incorrect), correct: clean(p.correct) }));
  const models = pkg.models
    .filter((m) => m.topic_id === id)
    .sort((a, b) => b.year - a.year)
    .map((m) => ({
      year: m.year,
      ref: `${m.paper} · ${m.display_number}`,
      question: taText(m.question_text),
      answer: taText(m.model_answer),
      points: taArr(m.key_marking_points).map(taText),
      marks: m.marks ?? null,
      label: m.answer_label || TAMIL_ANSWER_NOTE[m.answer_source] || "",
    }));
  return {
    kind,
    explanation: kind === "grammar" ? "" : clean(c.explanation),
    rule: clean(c.exam_principle),
    remember: taLines(c.remember, pkg),
    didYouKnow: clean(c.did_you_know),
    facts: [
      ["ஆசிரியர்", c.author],
      ["மூலம்", c.source],
      ["வகை", c.genre],
      ["பாடநூல்", kind === "literature" ? c.textbook_reference : ""],
    ].filter(([, v]) => taText(v)).map(([label, value]) => ({ label, value: clean(value) })),
    steps: taLines(kind === "writing" ? c.structure : c.step_by_step_explanation, pkg),
    path: kind === "literature" ? taLines(c.learning_path, pkg) : [],
    examples: (c.examples || []).map((e) => ({ label: clean(e.label), text: clean(e.example), note: clean(e.explanation) })),
    pairs,
    confused: (c.commonly_confused || []).map((x) => ({ concepts: clean(x.concepts), difference: clean(x.difference) })),
    mistakes: taLines(c.common_mistakes, pkg),
    tips: taLines(c.exam_tips, pkg),
    guidance: clean(c.exam_guidance),
    summary: clean(c.summary),
    themes: taLines(c.themes, pkg),
    keyPoints: taLines(c.key_points, pkg),
    characters: (c.characters || []).map((x) => ({ name: taText(x.name), description: clean(x.description) })),
    features: (c.literary_features || []).map((x) => ({ feature: clean(x.feature), example: clean(x.example) })),
    passages: (c.key_passages || []).map((k) => ({ quote: taPassage(k.quote), explanation: clean(k.explanation) })),
    vocab: (c.important_vocabulary || []).map((v) => ({ term: taText(v.term), meaning: clean(v.meaning) })),
    quick: taLines(c.quick_revision, pkg),
    tryYourself: (c.try_yourself || []).map((q) => ({ question: clean(q.question), answer: clean(q.answer) })),
    models,
    pattern: tamilExamPattern(pkg, rec.related_past_paper_ids),
    deep: tamilDeepMarkdown(rec, pkg),
    practice: tamilPracticeMarkdown(written, practice),
    visual: pkg.visuals[id] ?? null,
  };
}

/** Text from the files, safe inside markdown: no stray list/heading markers or table pipes, line breaks kept. */
const taText = (t) => String(t ?? "").trim();
const taLi = (t) => `- ${taText(t).replace(/\n+/g, "\n  ")}`;
const taCell = (t) => taText(t).replace(/\|/g, "\\|").replace(/\n+/g, " ");
const taList = (items) => (items || []).filter((x) => taText(x)).map(taLi).join("\n");
const taSteps = (items) => (items || []).filter((x) => taText(x)).map((x, i) => `${i + 1}. ${taText(x).replace(/\n+/g, "\n   ")}`).join("\n");
const taQuote = (icon, label, body) => {
  const lines = taText(body).split("\n");
  return [`> ${icon} **${label}**`, ">", ...lines.map((l) => `> ${l}`)].join("\n");
};
const taQuoteList = (icon, label, items) => {
  const list = (items || []).filter((x) => taText(x));
  if (!list.length) return "";
  return [`> ${icon} **${label}**`, ">", ...list.map((x) => `> - ${taText(x).replace(/\n+/g, " ")}`)].join("\n");
};
/** Sub-parts written on one line ("(அ) … (ஆ) …") each start a new line. */
const taParts = (t) => taText(t).replace(/[ \t]+(?=\((?:அ|ஆ|இ|ஈ|உ|ஊ|எ|ஏ)\)\s)/g, "\n");
/** Poems are written with " / " between lines in the files. */
const taPassage = (p) => taText(p).replace(/\s+\/\s+/g, "\n");

function taSection(title, body) {
  const b = taText(body);
  return b ? `## ${title}\n\n${b}` : "";
}

function taVocabulary(items) {
  if (!items?.length) return "";
  return ["| சொல் | பொருள் |", "|---|---|", ...items.map((v) => `| ${taCell(v.term)} | ${taCell(v.meaning)} |`)].join("\n");
}

// Keep the original Markdown for search, reading times and the tutor. Only the reader
// gets these extra blocks, using the same records as the printable notes.
function taActivity(data) {
  return "~~~sb-tamil\n" + JSON.stringify(data) + "\n~~~";
}

function taReveal(enabled, label, markdown) {
  if (!enabled || !markdown) return markdown;
  return taActivity({ kind: "reveal", label, markdown: tamilReading(markdown) });
}

function taTryYourself(items, interactive) {
  return (items || [])
    .map((q, i) => `**${i + 1}. ${taText(q.question).replace(/\*/g, "")}**\n\n${taReveal(interactive, "விடையைக் காண்க", "விடை: " + taText(q.answer))}`)
    .join("\n\n");
}

/** Short-answer and descriptive quiz items: shown in the notes with their model answers. */
function taWritten(items, interactive) {
  return items
    .map((q, i) => {
      const parts = [`### ${i + 1}. ${taText(q.question).replace(/\n+/g, " ")}`];
      if (q.model_answer) parts.push(`**மாதிரி விடை** (${q.answer_label || "StudyBuddy Suggested Answer"})\n\n${taParts(q.model_answer).replace(/\n/g, "\n\n")}`);
      if (q.essential_points?.length) parts.push(`**விடையில் இருக்க வேண்டியவை**\n\n${taList(q.essential_points)}`);
      if (q.marking_guidance) parts.push(`**புள்ளி வழங்கல்** (${q.marking_label || "Suggested Marking Guidance"}): ${taText(q.marking_guidance)}`);
      if (!interactive) return parts.join("\n\n");
      return [parts[0], taActivity({ kind: "draft" }), taReveal(true, "விடையுடன் ஒப்பிடுக", parts.slice(1).join("\n\n"))].filter(Boolean).join("\n\n");
    })
    .join("\n\n");
}

/** Writing practice tasks (not past-paper questions) and summary exercises for one skill. */
function taPractice(items, interactive) {
  return items
    .map((p, i) => {
      if (p.record_type === "summary_exercise") {
        const parts = [
          `### ${i + 1}. ${taText(p.instruction)}`,
          taText(p.passage),
          `**மாதிரிச் சுருக்கம்**${p.model_summary_word_count ? ` (${p.model_summary_word_count} சொற்கள்)` : ""}\n\n${taText(p.model_summary)}`,
          p.key_points?.length ? `**முக்கிய கருத்துகள்**\n\n${taList(p.key_points)}` : "",
          p.marking_guidance ? `**புள்ளி வழங்கல்:** ${taText(p.marking_guidance)}` : "",
        ].filter(Boolean);
        if (!interactive) return parts.join("\n\n");
        return [...parts.slice(0, 2), taActivity({ kind: "draft" }), taReveal(true, "மாதிரிச் சுருக்கத்துடன் ஒப்பிடுக", parts.slice(2).join("\n\n"))].join("\n\n");
      }
      return [
        `### ${i + 1}. ${taText(p.prompt).replace(/\n+/g, " ")}`,
        p.word_limit ? `**சொல் எல்லை:** ${taText(p.word_limit)}` : "",
        p.guidance_points?.length ? `**கவனிக்க வேண்டியவை**\n\n${taList(p.guidance_points)}` : "",
        interactive ? taActivity({ kind: "draft" }) : "",
        p.marking_guidance ? `**புள்ளி வழங்கல்:** ${taText(p.marking_guidance)}` : "",
      ]
        .filter(Boolean)
        .join("\n\n");
    })
    .join("\n\n");
}

function tamilTeachingSections(rec, interactive) {
  return (rec.content?.teaching_sections || [])
    .map((section) => {
      const body = taText(section.body).replace(/^•\s+/gm, "- ");
      const letterLesson = rec.topic_id === "G11-CH04" && section.heading?.includes("GR01");
      return [section.heading ? `## ${taText(section.heading)}` : "", body,
        interactive && letterLesson ? taActivity({ kind: "letters" }) : ""].filter(Boolean).join("\n\n");
    });
}

/** The notes of one lesson, topic or skill as markdown, in the order a student revises it. */
function tamilNotesBody(rec, written, practice, interactive = false) {
  const c = rec.content || {};
  const listField = (value) => (Array.isArray(value) ? value : value ? [value] : []).map(taText).filter(Boolean);
  const teachingSections = tamilTeachingSections(rec, interactive).filter(Boolean);
  const correctVsIncorrect = (c.correct_vs_incorrect || [])
    .map((item) => [`- **தவறு:** ${taText(item.incorrect)}`, `  **சரி:** ${taText(item.correct)}`].filter(Boolean).join("\n"))
    .join("\n");
  const commonlyConfused = (c.commonly_confused || [])
    .map((item) => `### ${taText(item.concepts)}\n\n${taText(item.difference)}`)
    .join("\n\n");
  const facts = [
    ["ஆசிரியர்", c.author],
    ["மூலம்", c.source],
    ["வகை", c.genre || rec.genre],
  ].filter(([, v]) => taText(v));
  const textbook = (rec.textbook_chapters || []).map((t) => t.title).filter(Boolean);
  return [
    facts.length ? facts.map(([k, v]) => `**${k}:** ${taText(v)}`).join("  \n") : "",
    taSection("விளக்கம்", c.explanation),
    interactive && ["GR01", "G10-CH01"].includes(rec.topic_id) ? taActivity({ kind: "letters" }) : "",
    c.exam_principle ? taQuote("🎓", "தேர்வு நோக்கு", c.exam_principle) : "",
    taSection("பின்னணி", c.background),
    listField(c.prerequisites).length ? taSection("முன் அறிந்திருக்க வேண்டியது", taList(listField(c.prerequisites))) : "",
    listField(c.learning_path).length ? taSection("கற்றல் பாதை", taList(listField(c.learning_path))) : "",
    teachingSections.join("\n\n"),
    correctVsIncorrect ? taSection("சரியானதும் தவறானதும்", interactive
      ? taActivity({ kind: "correct", pairs: c.correct_vs_incorrect }) + "\n\n" + taReveal(true, "எல்லாத் திருத்தங்களையும் காண்க", correctVsIncorrect)
      : correctVsIncorrect) : "",
    commonlyConfused ? taSection("குழப்பமடையக்கூடிய கருத்துகள்", commonlyConfused) : "",
    taSection("பாடச் சுருக்கம்", c.summary),
    taSection("முக்கிய கருத்துகள்", taList(c.key_points)),
    taSection("கருப்பொருள்கள்", taList(c.themes)),
    c.subtopics?.length ? `## உப தலைப்புகள்\n\n${c.subtopics.map((s) => `### ${taText(s.subtopic)}\n\n${taText(s.explanation)}`).join("\n\n")}` : "",
    taSection("படிமுறை விளக்கம்", taSteps(c.step_by_step_explanation)),
    taSection("அமைப்பு", interactive && c.structure?.length ? taActivity({ kind: "plan", steps: c.structure }) : taSteps(c.structure)),
    c.key_passages?.length
      ? `## முக்கிய பகுதிகள்\n\n${c.key_passages.map((k) => `${taQuote("📖", "பாடப் பகுதி", taPassage(k.quote))}\n\n${taReveal(interactive, "விளக்கத்தைக் காண்க", taText(k.explanation))}`).join("\n\n")}`
      : "",
    taSection("கதைமாந்தர்", (c.characters || []).map((x) => taLi(`**${taText(x.name)}**: ${taText(x.description)}`)).join("\n")),
    taSection("இலக்கிய நயங்கள்", (c.literary_features || []).map((x) => taLi(`**${taText(x.feature)}**: ${taText(x.example)}`)).join("\n")),
    c.examples?.length
      ? `## உதாரணங்கள்\n\n${c.examples
          .map((e) => (e.label ? `### ${taText(e.label)}\n\n${taText(e.example)}` : taLi(`**${taText(e.example)}**: ${taText(e.explanation)}`)))
          .join(c.examples[0]?.label ? "\n\n" : "\n")}`
      : "",
    taSection("முக்கிய சொற்கள்", interactive && c.important_vocabulary?.length
      ? taActivity({ kind: "words", words: c.important_vocabulary }) + "\n\n" + taReveal(true, "சொற்பொருள் அட்டவணை", taVocabulary(c.important_vocabulary))
      : taVocabulary(c.important_vocabulary)),
    taQuoteList("⚠️", "பொதுவான தவறுகள்", c.common_mistakes),
    taQuoteList("📝", "தேர்வுக் குறிப்புகள்", c.exam_tips),
    c.exam_guidance ? taQuote("🎓", "தேர்வு வழிகாட்டல்", c.exam_guidance) : "",
    taQuoteList("📌", "நினைவில் கொள்க", c.remember),
    c.did_you_know ? taQuote("💡", "உங்களுக்குத் தெரியுமா?", c.did_you_know) : "",
    taSection("விரைவு மீட்டல்", taList(c.quick_revision)),
    taSection("நீங்களே முயலுங்கள்", taTryYourself(c.try_yourself, interactive)),
    written.length ? taSection("எழுதிப் பழகுங்கள் (மாதிரி விடைகளுடன்)", taWritten(written, interactive)) : "",
    practice.length ? taSection("எழுத்துப் பயிற்சிகள்", `${taText(practice[0].label || "StudyBuddy Practice Task (not a past-paper question)")}\n\n${taPractice(practice, interactive)}`) : "",
    c.textbook_reference ? `> 📖 **பாடநூல் குறிப்பு:** ${taText(c.textbook_reference)}` : "",
    c.text_status ? `> 📌 **உரை குறிப்பு:** ${taText(c.text_status)}` : "",
    textbook.length ? `> 📌 **பாடநூலில்:** ${textbook.join(" · ")}` : "",
    rec.past_paper_note ? `> 📝 **கடந்தகால வினாக்கள்:** ${taText(rec.past_paper_note)}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

function tamilNotes(rec, written, practice) {
  const body = tamilNotesBody(rec, written, practice);
  const headings = [];
  for (const l of body.split("\n")) {
    const m = l.match(/^(##|###)\s+(.*)/);
    if (m) headings.push({ depth: m[1].length, text: plain(m[2]) });
  }
  const c = rec.content || {};
  const objectives = (c.themes?.length ? c.themes : c.key_points?.length ? c.key_points : c.quick_revision?.length ? c.quick_revision : c.structure || c.remember || [])
    .slice(0, 6)
    .map((x) => plain(taText(x)));
  const studyBody = tamilReading(tamilNotesBody(rec, written, practice, true));
  // Reuse the syllabus notes for paper revision without parsing rendered Markdown.
  // This stays in the protected chapter file, never the public catalogue.
  const review = {
    principle: taText(c.exam_principle).replace(" (GR15)", ""),
    points: c.structure || c.remember || [],
    recall: c.try_yourself?.[0] ?? null,
  };
  // Paper study selects the actual teaching sections of mixed language lessons.
  // Anthology works are read in full from studyBody.
  const textbook = /^G1[01]-CH/.test(rec.topic_id) ? tamilTeachingSections(rec, true).map(tamilReading) : undefined;
  // The six plain-text quotations in language lessons already occur inside
  // teaching_sections. Only the anthology has structured line-by-line commentary.
  const verses = rec.topic_id.startsWith("LIT") && c.prescribed_texts?.length ? c.prescribed_texts : undefined;
  return { title: rec.title, body, studyBody, objectives, headings, minutes: minutesOf(body), review, textbook, verses };
}

const taOption = (o) => ({ key: String(o.option), text: taText(o.text) });
const taIsMcq = (q) => Array.isArray(q.options) && q.options.length > 0 && q.correct_answer && typeof q.correct_answer === "object";

function tamilQuiz(q) {
  return {
    prompt: taText(q.question),
    options: q.options.map(taOption),
    answer: String(q.correct_answer.option),
    explanation: taText(q.explanation),
    difficulty: q.difficulty || "",
  };
}

const TAMIL_PAPER_ORDER = { "Paper I": 1, "Paper II": 2, "Paper III": 3 };
const taPaperSort = (a, b) =>
  a.year - b.year ||
  (TAMIL_PAPER_ORDER[a.paper] ?? 9) - (TAMIL_PAPER_ORDER[b.paper] ?? 9) ||
  (a.question_number ?? 0) - (b.question_number ?? 0) ||
  String(a.subpart ?? "").localeCompare(String(b.subpart ?? ""), "en", { numeric: true });
const taReview = (q) => (q.needs_educator_review ? "Answer to be confirmed: some teachers may accept another answer." : "");

function tamilPaperQuestion(q) {
  const lines = [];
  if (q.section_instruction) lines.push(taText(q.section_instruction));
  if (q.passage) lines.push(taPassage(q.passage));
  lines.push(taParts(q.question_text));
  return lines;
}

function tamilPaperMcq(q) {
  const right = q.options.find((o) => o.option === q.correct_answer.option);
  const label = q.answer_label || TAMIL_ANSWER_NOTE[q.answer_source] || "";
  return {
    prompt: tamilPaperQuestion(q).join("\n\n"),
    options: q.options.map(taOption),
    answer: String(q.correct_answer.option),
    explanation: [taText(q.explanation), label && `(${label})`, taReview(q)].filter(Boolean).join(" "),
    difficulty: "",
    year: q.year,
    yearLabel: String(q.year),
    reference: `${q.paper} · ${q.display_number}`,
    answerText: right ? taText(right.text) : "",
    status: label,
    alsoRelevant: "",
    verification: taReview(q),
  };
}

function tamilPaperStructured(q) {
  const [first, ...rest] = tamilPaperQuestion(q);
  const question = q.section_instruction ? [`**${first}**`, ...rest].join("\n\n") : [first, ...rest].join("\n\n");
  const correct = typeof q.correct_answer === "string" ? q.correct_answer : q.correct_answer?.text;
  const guidance = [
    ...(q.key_marking_points || []).map((p) => `• ${taText(p)}`),
    q.partial_credit ? taText(q.partial_credit) : "",
    q.alternative_answers?.length ? `ஏற்கப்படும் பிற விடைகள்: ${q.alternative_answers.map(taText).join("; ")}` : "",
    taReview(q),
  ].filter(Boolean);
  return {
    heading: `${q.year} · ${q.paper} · ${q.display_number}`,
    year: q.year,
    question,
    reference: `${q.paper} · ${q.display_number}`,
    marks: q.marks ? `${q.marks} ${q.marks === 1 ? "mark" : "marks"}` : "",
    answer: taParts(q.model_answer || correct || ""),
    explanation: taText(q.explanation),
    guidance: guidance.join("\n"),
    status: q.answer_label || "",
    verification: taReview(q),
    alsoRelevant: "",
    answerLabel: q.answer_label || TAMIL_ANSWER_NOTE[q.answer_source] || "",
    guidanceLabel: q.marking_label || "",
  };
}

/** How often each year's papers asked about this lesson, by paper. */
function tamilPattern(list) {
  if (!list.length) return "";
  const years = [...new Set(list.map((q) => q.year))].sort();
  const papers = ["Paper I", "Paper II", "Paper III"].filter((p) => list.some((q) => q.paper === p));
  const n = (y, p) => list.filter((q) => q.year === y && q.paper === p).length || "0";
  return [
    "## தேர்வில் இப்பகுதி",
    "",
    `| ஆண்டு | ${papers.map((p) => p.replace("Paper", "வினாத்தாள்")).join(" | ")} |`,
    `|---|${papers.map(() => "---").join("|")}|`,
    ...years.map((y) => `| ${y} | ${papers.map((p) => n(y, p)).join(" | ")} |`),
    "",
    "2020, 2021 ஆண்டு வினாத்தாள்கள் சேர்க்கப்படவில்லை. 2022 விடைகள் மட்டுமே அதிகாரபூர்வ புள்ளி வழங்கல் திட்டத்திலிருந்து பெறப்பட்டவை; ஏனையவை StudyBuddy பரிந்துரைக்கும் விடைகள்.",
  ].join("\n");
}

function tamilPastPapers(pkg, ids) {
  const list = [...new Set(ids || [])].map((id) => pkg.papers.get(id)).filter(Boolean).sort(taPaperSort);
  const years = {};
  for (const q of list) years[q.year] = (years[q.year] || 0) + 1;
  return {
    mcq: list.filter(taIsMcq).map(tamilPaperMcq),
    structured: list.filter((q) => !taIsMcq(q)).map(tamilPaperStructured),
    related: "",
    pattern: tamilPattern(list),
    years,
  };
}

/** The topics of one section in study order: [number, group]. The number is the record's own (GR13 → 13). */
function tamilTopics(grade) {
  return (TAMIL_GROUPS[grade] || []).flatMap(([name, note, numbers]) => numbers.map((n) => [n, { name, note }]));
}

function readTamilGrade(pkg, grade) {
  const seen = new Set();
  const units = tamilTopics(grade)
    .map(([number, group]) => {
      const topicId = `${TAMIL_PREFIX[grade]}${String(number).padStart(2, "0")}`;
      const rec = pkg.notes.get(topicId);
      if (!rec) throw new Error(`Tamil: ${topicId} is listed in TAMIL_GROUPS but missing from the package`);
      if (seen.has(topicId)) throw new Error(`Tamil: ${topicId} is listed twice in TAMIL_GROUPS`);
      seen.add(topicId);
      const quizItems = pkg.quiz.filter((q) => q.topic_reference?.topic_id === topicId);
      const written = quizItems.filter((q) => !taIsMcq(q));
      const practice = pkg.practice.filter((p) => p.topic_id === topicId);
      return {
        number,
        group,
        notes: tamilNotes(rec, written, practice),
        tamil: tamilLesson(rec, pkg, written, practice),
        flashcards: pkg.cards.filter((c) => c.topic_id === topicId).map((c) => ({ front: taText(c.front), back: taText(c.back) })),
        quiz: quizItems.filter(taIsMcq).map(tamilQuiz),
        pastPapers: tamilPastPapers(pkg, rec.related_past_paper_ids),
      };
    });
  // Every topic of the section must be listed in a group.
  const prefix = TAMIL_PREFIX[grade];
  const missing = [...pkg.notes.keys()].filter((k) => k.startsWith(prefix) && /^\D+\d\d$/.test(k) && !seen.has(k));
  if (missing.length) throw new Error(`Tamil: ${missing.join(", ")} not in TAMIL_GROUPS[${grade}]`);
  return units;
}

function build() {
  publishMathsNoteAssets();
  fs.mkdirSync(OUT_CHAPTERS, { recursive: true });
  fs.mkdirSync(path.dirname(OUT_CATALOG), { recursive: true });
  for (const f of fs.readdirSync(OUT_CHAPTERS)) fs.unlinkSync(path.join(OUT_CHAPTERS, f));

  const catalog = { generatedAt: new Date().toISOString(), subjects: [] };
  const totals = { chapters: 0, quiz: 0, flashcards: 0, mcq: 0, structured: 0 };

  fs.mkdirSync(OUT_GUIDES, { recursive: true });
  fs.mkdirSync(OUT_PICTURES, { recursive: true });

  for (const subject of SUBJECTS) {
    const { dir: dirName = subject.id, layout, sciencePackage: _pkg, ...meta } = subject;
    const dir = path.join(CONTENT, dirName);
    if (!exists(dir)) continue;
    const gradeFiles = layout === "grade-files";
    const mathsJson = layout === "maths-json" || layout === "maths-json-ta";
    const tamilMaths = layout === "maths-json-ta";
    const science = layout === "science-json";
    const tamil = layout === "tamil-json";
    const tamilPkg = tamil ? tamilPackage(dir) : null;
    const english = layout === "english-json";
    const enPkg = english ? englishPackage(dir) : null;
    const sciImages = science ? scienceImages({ ...subject, dir: dirName }) : null;
    const grades = english
      ? englishGrades(enPkg).map(String)
      : tamil
      ? TAMIL_SECTION_ORDER
      : science
      ? scienceGrades({ ...subject, dir: dirName }).map(String)
      : fs
      .readdirSync(dir)
      .filter((d) => (mathsJson ? (tamilMaths ? /^Grade_\d+_Tamil$/ : /^Grade_\d+_English$/) : gradeFiles ? /^grade[ _-]?\d+$/i : /^grade-\d+$/).test(d))
      .sort();
    const subjectEntry = { ...meta, grades: [] };
    if (mathsJson) {
      subjectEntry.pathways = MATHS_ONE_PATHWAY;
      subjectEntry.quickRevision = true;
      subjectEntry.formulas = true;
    }
    if (science) {
      subjectEntry.pathways = MATHS_ONE_PATHWAY;
      subjectEntry.formulas = true;
      subjectEntry.formulaLabel = "Revision bank";
      subjectEntry.formulaTab = "Revision";
      // one Revision tab per chapter: the key points, the revision bank and the past-paper questions together
      subjectEntry.quickRevision = true;
      subjectEntry.revisionIncludesBank = true;
    }
    const guides = {};
    const pictureBook = { textbook: {}, papers: [] };

    for (const g of grades) {
      const grade = Number(g.match(/\d+/)[0]);
      const chapters = [];
      let units;
      if (english) {
        units = readEnglishGrade(enPkg, grade);
      } else if (tamil) {
        units = readTamilGrade(tamilPkg, grade);
      } else if (science) {
        units = readScienceGrade({ ...subject, dir: dirName }, grade, sciImages);
      } else if (mathsJson) {
        units = (tamilMaths ? readMathsGradeTa : readMathsGrade)({ ...subject, dir: dirName }, grade);
      } else if (gradeFiles) {
        const parsed = readGradeFiles({ ...subject, dir: dirName }, g, grade);
        units = parsed.chapters;
        if (parsed.mapGuide) guides[grade] = parsed.mapGuide;
        pictureBook.papers.push(...parsed.paperPictures);
        const withPictures = units.filter((u) => u.pictures.length);
        if (withPictures.length)
          pictureBook.textbook[grade] = withPictures.map((u) => ({ number: u.number, title: u.notes?.title || "", pictures: u.pictures }));
      } else {
        units = fs
          .readdirSync(path.join(dir, g))
          .filter((d) => /^chapter-\d+$/.test(d))
          .sort()
          .map((c) => {
            const base = path.join(dir, g, c);
            return {
              number: Number(c.split("-")[1]),
              notes: exists(path.join(base, "Notes.md")) ? parseNotes(read(path.join(base, "Notes.md"))) : null,
              flashcards: exists(path.join(base, "Flashcards.md")) ? parseFlashcards(read(path.join(base, "Flashcards.md"))) : [],
              quiz: exists(path.join(base, "Quiz.md")) ? parseQuiz(read(path.join(base, "Quiz.md"))) : [],
              pastPapers: exists(path.join(base, "PastPaper_Questions.md"))
                ? parsePastPapers(read(path.join(base, "PastPaper_Questions.md")), subject.id)
                : { mcq: [], structured: [], related: "", pattern: "", years: {} },
            };
          });
      }
      for (const { number, notes, flashcards, quiz, pastPapers, pictures = [], paperPictures = 0, maths, tamil: lesson, english: enContent, englishCounts, group, ...extra } of units) {
        const id = `${subject.id}-${grade}-${String(number).padStart(2, "0")}`;
        const title = notes?.title || `Chapter ${number}`;
        const payload = { id, subjectId: subject.id, grade, number, title, notes, flashcards, quiz, pastPapers, ...(maths ? { maths } : {}), ...(lesson ? { tamil: lesson } : {}), ...(enContent ? { english: enContent } : {}) };
        fs.writeFileSync(path.join(OUT_CHAPTERS, `${id}.json`), JSON.stringify(payload));

        chapters.push({
          id,
          grade,
          number,
          title,
          objectives: notes?.objectives?.slice(0, 6) ?? [],
          minutes: notes?.minutes ?? 0,
          counts: maths
            ? {
                flashcards: extra.mathsCards,
                quiz: extra.mathsQuiz,
                mcq: maths.paperMcq?.length ?? 0,
                structured: maths.papers.length,
                formulas: extra.formulas,
              }
            : englishCounts
            ? { flashcards: flashcards.length, ...englishCounts }
            : {
                flashcards: flashcards.length,
                quiz: quiz.length,
                mcq: pastPapers.mcq.length,
                structured: pastPapers.structured.length,
                pictures: pictures.length,
                paperPictures,
              },
          ...(maths ? { pathwayCounts: extra.pathwayCounts } : {}),
          years: pastPapers.years,
          free: number <= subject.freeChapters,
          ...(group ? { group } : {}),
        });
        const counts = chapters.at(-1).counts;
        totals.chapters++;
        totals.quiz += counts.quiz;
        totals.flashcards += counts.flashcards;
        totals.mcq += counts.mcq;
        totals.structured += counts.structured;
      }
      const section = tamil ? TAMIL_SECTIONS[grade] : english && grade === ENGLISH_WRITING ? ENGLISH_SECTION : null;
      subjectEntry.grades.push({ grade, chapters, ...(section ? { section } : {}) });
    }
    catalog.subjects.push(subjectEntry);
    if (english) writeEnglishPapers(enPkg, OUT_ENGLISH_PAPERS);
    if (Object.keys(guides).length) fs.writeFileSync(path.join(OUT_GUIDES, `${subject.id}.json`), JSON.stringify(guides));
    if (pictureBook.papers.length || Object.keys(pictureBook.textbook).length) {
      pictureBook.papers.sort((a, b) => a.year - b.year || a.part.localeCompare(b.part));
      fs.writeFileSync(path.join(OUT_PICTURES, `${subject.id}.json`), JSON.stringify(pictureBook));
      subjectEntry.pictures = {
        papers: pictureBook.papers.length,
        years: [...new Set(pictureBook.papers.map((p) => p.year))],
        textbook: Object.fromEntries(Object.entries(pictureBook.textbook).map(([g, cs]) => [g, cs.reduce((n, c) => n + c.pictures.length, 0)])),
      };
    }
    const all = subjectEntry.grades.flatMap((g) => g.chapters);
    const sum = (k) => all.reduce((n, c) => n + c.counts[k], 0);
    console.log(
      `  ${subject.id}: ${all.length} chapters · ${sum("quiz")} quiz · ${sum("flashcards")} flashcards · ${sum("mcq")} past MCQ · ${sum("structured")} structured` +
        (subjectEntry.pictures ? ` · ${sum("pictures")} pictures · ${subjectEntry.pictures.papers} past-paper pictures` : ""),
    );
  }

  fs.writeFileSync(OUT_CATALOG, JSON.stringify(catalog, null, 1));
  console.log(
    `content: ${totals.chapters} chapters · ${totals.quiz} quiz · ${totals.flashcards} flashcards · ${totals.mcq} past MCQ · ${totals.structured} structured`,
  );
}

build();
