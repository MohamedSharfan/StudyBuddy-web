// O/L English Language: turns the JSON in content/english-ol into chapter payloads (see src/lib/english.ts).
//   units/g<grade>-u<NN>.json   a textbook unit: lesson sections with activities, flashcards, quiz
//   writing/<NN>-<id>.json      a Writing Skills module (section 21): structure, phrases, builder, models, practice
//   papers/<year>.json          one exam (Papers I and II): every test, with the marking scheme's answers
// Past-paper tests reach chapters through tags: a unit's `skills` meet a test's `topics`; a writing task's `format`
// is a module id. A test is stored once and shown in every chapter it belongs to.
// Answers may use [optional] words and {a|b} alternatives; they are expanded here into every accepted form.

import fs from "node:fs";
import path from "node:path";

export const ENGLISH_WRITING = 21;
export const ENGLISH_SECTION = { id: "writing", name: "Writing Skills", nameLocal: "", unit: "Module", unitLocal: "Module" };

/** Writing Skills modules are listed in these groups (by module number). */
const WRITING_GROUPS = [
  ["Building blocks", "Paper I · Test 3 and 8, and every writing task", [1, 2, 3]],
  ["Short writing", "Paper I · Test 6", [4, 5, 6, 7]],
  ["Emails and letters", "Paper II · Test 14 (a)", [8, 9, 10]],
  ["Charts and tables", "Paper II · Test 14 (b)", [11, 12, 13, 14]],
  ["Long writing", "Paper II · Test 16", [15, 16, 17, 18, 19]],
];

const readJson = (p) => JSON.parse(fs.readFileSync(p, "utf8").replace(/^﻿/, ""));
const words = (s) => String(s ?? "").split(/\s+/).filter(Boolean).length;

/** "He said [that] he {was|is} here" → every combination, without double spaces. */
export function expandAnswer(s) {
  const m = s.match(/\[([^\[\]]*)\]|\{([^{}]*)\}/);
  if (!m) return [s.replace(/\s+/g, " ").replace(/\s+([,.!?])/g, "$1").trim()];
  const choices = m[1] !== undefined ? [m[1], ""] : m[2].split("|");
  return choices.flatMap((c) => expandAnswer(s.slice(0, m.index) + c + s.slice(m.index + m[0].length)));
}
const expandAll = (list) => [...new Set((list ?? []).flatMap(expandAnswer))];

/** Expands every `answers` / `accepted` list (and dialogue line answers) in a piece of content. */
function expandAnswers(node) {
  if (Array.isArray(node)) return node.map(expandAnswers);
  if (!node || typeof node !== "object") return node;
  const out = {};
  for (const [k, v] of Object.entries(node)) {
    out[k] = (k === "answers" || k === "accepted") && Array.isArray(v) && v.every((x) => typeof x === "string") ? expandAll(v) : expandAnswers(v);
  }
  return out;
}

function readDir(dir, re) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => re.test(f))
    .sort()
    .map((f) => {
      try {
        return expandAnswers(readJson(path.join(dir, f)));
      } catch (e) {
        throw new Error(`English: ${f}: ${e.message}`);
      }
    });
}

/** The pack's index of every writing task in the 2016–2025 papers (Writing_Question_Index.csv). */
function writingIndex(dir) {
  const file = path.join(dir, "writing-index.csv");
  if (!fs.existsSync(file)) return [];
  const rows = fs.readFileSync(file, "utf8").replace(/^\ufeff/, "").trim().split(/\r?\n/);
  const cells = (line) => {
    const out = [];
    let cur = "";
    let q = false;
    for (const ch of line) {
      if (ch === '"') q = !q;
      else if (ch === "," && !q) {
        out.push(cur);
        cur = "";
      } else cur += ch;
    }
    out.push(cur);
    return out;
  };
  const head = cells(rows[0]);
  return rows.slice(1).map((r) => Object.fromEntries(cells(r).map((v, i) => [head[i], v])));
}

export function englishPackage(dir) {
  const units = readDir(path.join(dir, "units"), /^g1[01]-u\d\d\.json$/);
  const index = writingIndex(dir);
  const writing = readDir(path.join(dir, "writing"), /^\d\d-[a-z-]+\.json$/).map((w) => ({
    ...w,
    asked: index
      .filter((r) => (w.formats ?? []).includes(r.format))
      .map((r) => ({ year: Number(r.year), paper: r.paper, option: r.option, topic: r.topic, words: r.approx_words, marks: Number(r.marks), selection: r.selection }))
      .sort((a, b) => b.year - a.year),
  }));
  const papers = readDir(path.join(dir, "papers"), /^\d{4}\.json$/).sort((a, b) => b.year - a.year);
  const ids = new Set(writing.map((w) => w.id));
  for (const p of papers)
    for (const t of p.tests)
      for (const o of t.options ?? []) if (!ids.has(o.format)) console.warn(`  english: ${p.year} Test ${t.test}(${o.key}) has format "${o.format}" with no Writing Skills module`);
  return { units, writing, papers };
}

// ── Text for search, reading time and the tutor ──

function blockText(b) {
  switch (b.type) {
    case "text":
    case "tip":
      return b.text;
    case "rule":
      return [b.title, b.text].filter(Boolean).join(": ");
    case "examples":
      return b.items.map((x) => x.text).join("\n");
    case "table":
      return [b.caption, b.head.join(" | "), ...b.rows.map((r) => r.join(" | "))].filter(Boolean).join("\n");
    case "mistakes":
      return b.items.map((x) => `${x.wrong} ➜ ${x.right}. ${x.why}`).join("\n");
    case "remember":
      return b.items.join("\n");
    case "dialogue":
      return b.lines.map((l) => `${l.who}: ${l.text}`).join("\n");
    case "passage":
      return [b.title, b.text].filter(Boolean).join("\n");
    case "vocab":
      return b.words.map((w) => `${w.word}: ${w.meaning}. ${w.example}`).join("\n");
    case "expressions":
      return b.items.map((x) => `${x.phrase} (${x.use})`).join("\n");
    case "structure":
      return b.rows.map((r) => r.map((p) => p.text).join(" ")).join("\n");
    case "activity":
      return b.activity.instructions;
    default:
      return "";
  }
}
const plain = (s) => String(s ?? "").replace(/\*\*|__/g, "");

function lessonMarkdown(u) {
  const parts = [`# ${u.title}`, plain(u.intro)];
  for (const s of u.sections) {
    parts.push(`## ${s.title}`);
    if (s.summary) parts.push(plain(s.summary));
    for (const b of [...(s.blocks ?? []), ...(s.learn ?? []), ...(s.examples ?? [])]) parts.push(plain(blockText(b)));
    for (const a of s.practice ?? []) parts.push(plain(a.instructions));
    if (s.remember?.length) parts.push(s.remember.map((r) => `- ${plain(r)}`).join("\n"));
  }
  return parts.filter(Boolean).join("\n\n");
}

function moduleMarkdown(w) {
  return [
    `# ${w.title}`,
    plain(w.intro),
    `## In the exam\n${w.exam.where}. ${w.exam.words}. ${w.exam.marks}. ${w.exam.pattern}`,
    `## Structure\n${w.structure.map((s) => `- ${s.part}: ${s.what}`).join("\n")}`,
    `## Useful phrases\n${w.patterns.map((p) => `- ${p.pattern} (${p.use})`).join("\n")}`,
    `## Model answers\n${w.models.map((m) => `${m.question}\n\n${m.answer}`).join("\n\n")}`,
    `## Common mistakes\n${w.mistakes.map((m) => `- ${m.wrong} ➜ ${m.right}: ${m.why}`).join("\n")}`,
    `## Checklist\n${w.checklist.map((c) => `- ${c}`).join("\n")}`,
  ]
    .map(plain)
    .join("\n\n");
}

const activitiesIn = (u) =>
  u.sections.reduce((n, s) => n + (s.practice?.length ?? 0) + (s.blocks ?? []).filter((b) => b.type === "activity").length, 0);
const minutes = (text, activities) => Math.max(5, Math.round(words(text) / 110 + activities * 1.5));

// ── Past papers in a chapter ──

const paperSort = (a, b) => b.year - a.year || a.test.paper.localeCompare(b.test.paper) || a.test.test - b.test.test;

/** Objective tests whose topics meet the unit's skills; writing tasks of the module's format. Items to be scored get an `idx`. */
function chapterPapers(pkg, { skills, format }) {
  const list = [];
  for (const p of pkg.papers) {
    for (const t of p.tests) {
      if (format) {
        const options = (t.options ?? []).filter((o) => o.format === format);
        if (options.length) list.push({ year: p.year, label: p.label, test: { ...t, options } });
      } else if (!t.options?.length && t.topics?.some((x) => skills.includes(x))) {
        list.push({ year: p.year, label: p.label, test: t });
      }
    }
  }
  list.sort(paperSort);
  const paperItems = [];
  for (const entry of list) {
    if (!entry.test.items) continue;
    entry.test = {
      ...entry.test,
      items: entry.test.items.map((it) => {
        if (it.kind === "short") return it;
        paperItems.push({ answer: it.answer, ...(it.accepted ? { accepted: it.accepted } : {}), ...(it.kind ? { kind: it.kind } : {}) });
        return { ...it, idx: paperItems.length - 1 };
      }),
    };
  }
  const years = {};
  for (const e of list) years[e.year] = (years[e.year] || 0) + (e.test.items?.length || e.test.options?.length || 1);
  return { papers: list, paperItems, years, structured: list.reduce((n, e) => n + (e.test.options?.length ?? 0), 0) };
}

// ── Writing modules: flashcards and a quiz from the module's own phrases, words, parts and mistakes ──

/** Picks `n` other entries, the same ones every build. */
function others(list, i, n) {
  const out = [];
  for (let k = 1; out.length < n && k < list.length; k++) out.push(list[(i + k * 3) % list.length]);
  return [...new Set(out)].filter((x) => x !== list[i]).slice(0, n);
}
function placeAnswer(right, wrong, seed) {
  const at = seed % (wrong.length + 1);
  const options = [...wrong];
  options.splice(at, 0, right);
  return { options, answer: at };
}

function moduleCards(w) {
  return [
    ...w.structure.map((s, i) => ({ front: `${w.title}: part ${i + 1} of ${w.structure.length}`, back: `${s.part}: ${s.what}` })),
    ...w.patterns.map((p) => ({ front: `A phrase for: ${p.use.toLowerCase()}`, back: p.pattern })),
    ...w.vocabulary.map((v) => ({ front: `What does "${v.word}" mean?`, back: v.meaning })),
    ...w.mistakes.map((m) => ({ front: `Correct this: ${m.wrong}`, back: `${m.right} (${m.why})` })),
    { front: `${w.title}: length and marks in the exam`, back: `${w.exam.words}. ${w.exam.marks}.` },
    ...(w.flashcards ?? []),
  ];
}

function moduleQuiz(w) {
  const quiz = [];
  w.vocabulary.forEach((v, i) => {
    const wrong = others(w.vocabulary, i, 2).map((x) => x.meaning);
    if (wrong.length < 2) return;
    quiz.push({ level: "easy", type: "vocab", q: `What does "${v.word}" mean?`, ...placeAnswer(v.meaning, wrong, i), explain: `${v.word}: ${v.meaning}.${v.example ? ` ${v.example}` : ""}` });
  });
  w.patterns.forEach((p, i) => {
    const wrong = others(w.patterns, i, 2).map((x) => x.pattern);
    if (wrong.length < 2) return;
    quiz.push({ level: "intermediate", type: "mcq", q: `Which phrase would you use for this: ${p.use.toLowerCase()}?`, ...placeAnswer(p.pattern, wrong, i + 1), explain: `"${p.pattern}" is used for: ${p.use.toLowerCase()}.` });
  });
  // Only mistakes given as example sentences ("She go to school."), not advice ("Writing one long paragraph.").
  const isExample = (s) => s.length <= 90 && !/^(\w+ing\b|No |One |Too |A list|Starting|Copying)/.test(s) && !s.includes("\n");
  w.mistakes.forEach((m, i) => {
    if (!isExample(m.wrong) || !isExample(m.right)) return;
    quiz.push({ level: "advanced", type: "mcq", q: "Which one is correct?", ...placeAnswer(m.right, [m.wrong], i), explain: m.why });
  });
  if (w.structure.length >= 3) {
    quiz.push({ level: "advanced", type: "order", q: `${w.title}: put the parts in the right order.`, words: w.structure.map((s) => s.part), explain: w.structure.map((s, i) => `${i + 1}. ${s.part}`).join(", ") });
  }
  return [...quiz, ...(w.quiz ?? [])];
}

// ── Chapters ──

function unitChapter(pkg, u) {
  const body = lessonMarkdown(u);
  const { papers, paperItems, years, structured } = chapterPapers(pkg, { skills: u.skills ?? [] });
  const { flashcards = [], quiz = [], skills: _s, ...lesson } = u;
  return {
    number: u.unit,
    notes: {
      title: u.title,
      body,
      objectives: u.objectives,
      headings: u.sections.map((s) => ({ depth: 2, text: s.title })),
      minutes: minutes(body, activitiesIn(u)),
    },
    flashcards,
    quiz: [],
    pastPapers: { mcq: [], structured: [], related: "", pattern: "", years },
    english: { lesson, quiz, papers, paperItems },
    englishCounts: { quiz: quiz.length, mcq: paperItems.length, structured },
  };
}

function writingChapter(pkg, w, group) {
  const body = moduleMarkdown(w);
  const { papers, paperItems, years, structured } = chapterPapers(pkg, { format: w.id });
  const quiz = moduleQuiz(w);
  return {
    number: w.number,
    group,
    notes: {
      title: w.title,
      body,
      objectives: [
        `Know where ${w.title.toLowerCase()} come${/s$/.test(w.title) ? "" : "s"} in the exam and how they are marked`,
        "Learn the structure and the useful phrases",
        "Build an answer step by step",
        "Write your own answer and check it",
      ],
      headings: [],
      minutes: minutes(body, w.guided.length + 2),
    },
    flashcards: moduleCards(w),
    quiz: [],
    pastPapers: { mcq: [], structured: [], related: "", pattern: "", years },
    english: { writing: w, quiz, papers, paperItems },
    englishCounts: { quiz: quiz.length, mcq: paperItems.length, structured },
  };
}

export function englishGrades(pkg) {
  const grades = [...new Set(pkg.units.map((u) => u.grade))].sort((a, b) => a - b);
  return [...grades, ...(pkg.writing.length ? [ENGLISH_WRITING] : [])];
}

export function readEnglishGrade(pkg, grade) {
  if (grade === ENGLISH_WRITING) {
    const groupOf = (n) => {
      const g = WRITING_GROUPS.find(([, , list]) => list.includes(n));
      return g ? { name: g[0], note: g[1] } : undefined;
    };
    return pkg.writing.sort((a, b) => a.number - b.number).map((w) => writingChapter(pkg, w, groupOf(w.number)));
  }
  return pkg.units
    .filter((u) => u.grade === grade)
    .sort((a, b) => a.unit - b.unit)
    .map((u) => unitChapter(pkg, u));
}

/** Every paper, for the past-paper pages (by year and by skill). */
export function writeEnglishPapers(pkg, file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const modules = Object.fromEntries(pkg.writing.map((w) => [w.id, { number: w.number, title: w.title }]));
  const units = pkg.units.map((u) => ({ grade: u.grade, unit: u.unit, title: u.title, skills: u.skills ?? [] }));
  fs.writeFileSync(file, JSON.stringify({ papers: pkg.papers, modules, units }));
}
