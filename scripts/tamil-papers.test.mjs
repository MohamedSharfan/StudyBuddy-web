// Run after npm run content, on Node with built-in TypeScript support.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { paperUnits } from "../src/lib/tamil-paper-notes.ts";
import { matchesUnit, paperQuestions, papers, paperYears } from "../src/lib/tamil-papers.ts";

const chapters = readdirSync("generated/chapters")
  .filter((f) => f.startsWith("tamil-ol-"))
  .map((f) => JSON.parse(readFileSync("generated/chapters/" + f, "utf8")));
const records = readdirSync("content/tamil-ol/json")
  .filter((f) => f.endsWith(".json"))
  .flatMap((f) => JSON.parse(readFileSync("content/tamil-ol/json/" + f, "utf8")).records)
  .filter((q) => q.record_type === "past_paper_question");

test("three sections: 33 grammar topics, 18 literature lessons, 16 writing skills, each with a structured lesson", () => {
  const count = (g) => chapters.filter((c) => c.grade === g).length;
  assert.deepEqual([count(20), count(22), count(21)], [33, 18, 16]);
  assert.equal(chapters.length, 67);
  for (const c of chapters) {
    assert.ok(c.notes.review.points.length > 0 || c.grade === 22, c.id);
    assert.ok(c.tamil, c.id);
    assert.equal(c.tamil.kind, { 20: "grammar", 22: "literature", 21: "writing" }[c.grade]);
    assert.ok(papers.some(({ id }) => paperUnits[id].some((u) => matchesUnit(id, u, c))), c.id);
  }
  const catalog = JSON.parse(readFileSync("src/generated/catalog.json", "utf8")).subjects.find((s) => s.id === "tamil-ol");
  assert.deepEqual(catalog.grades.map((g) => g.grade), [20, 22, 21]);
  for (const g of catalog.grades) assert.ok(g.chapters.every((c) => c.group?.name), g.grade);
  const sample = paperUnits["2"].find((u) => u.id === "summary").solution;
  assert.equal(sample.split(" (")[0].split(/\s+/u).length, 42);
  for (const [id, words] of [["composition", 250], ["formats", 100]]) {
    const answer = paperUnits["2"].find((u) => u.id === id).solution;
    assert.equal(answer.split(/\s+/u).length, words);
  }
});

test("every past-paper question belongs to a grammar, literature or writing lesson", () => {
  const owned = new Set(chapters.flatMap((c) => [...c.pastPapers.mcq, ...c.pastPapers.structured].map((q) => q.year + "-" + q.reference)));
  for (const q of records) assert.ok(owned.has(q.year + "-" + q.paper + " · " + q.display_number), q.id);
});

test("hand-made visuals only use known tones, and every activity answer points at an option", () => {
  const tones = new Set(["a", "b", "c", "d", "e"]);
  const acts = new Set(["wave", "point", "bow", "cry", "angry", "jump", "happy", "rise", "think", "fly"]);
  const effects = new Set(["rain", "fire", "smoke", "sparkle", "leaves", "petals", "splash", "ripples", "stars", "lightning"]);
  const tagged = (words) => words.every((w) => typeof w === "string" || (w.length === 2 && tones.has(w[1])));
  for (const c of chapters) {
    const v = c.tamil.visual;
    if (!v) continue;
    for (const k of v.concepts ?? []) assert.ok(!k.example || tagged(k.example), c.id);
    for (const t of v.tagged ?? []) assert.ok(tagged(t.words), c.id);
    for (const t of v.splits ?? []) assert.ok(tagged(t.parts), c.id);
    for (const a of v.activities ?? []) {
      assert.ok(a.items.length > 0, c.id + " " + a.title);
      for (const it of a.items) {
        if (a.type === "find") assert.ok(it.answer.length && it.answer.every((n) => n >= 0 && n < it.words.length), c.id + " " + it.prompt);
        if (a.type === "sort") assert.ok(it.bin >= 0 && it.bin < a.bins.length, c.id + " " + it.text);
        if (a.type === "choose") assert.ok(it.answer >= 0 && it.answer < it.options.length, c.id + " " + it.prompt);
        if (a.type === "order") assert.ok(it.sentences.length >= 3, c.id + " " + it.sentences[0]);
      }
    }
    if (v.story) {
      const ids = new Set(v.story.cast.map((x) => x.id));
      for (const sc of v.story.scenes) {
        assert.ok(sc.caption, c.id);
        for (const who of sc.cast ?? []) {
          assert.ok(ids.has(who.id), c.id + " " + who.id);
          assert.ok(!who.act || acts.has(who.act), c.id + " act " + who.act);
        }
        for (const f of sc.fx ?? []) assert.ok(effects.has(f), c.id + " fx " + f);
      }
    }
  }
});

test("anthology lessons retain all supplied verse texts, meanings and literary devices", () => {
  const verses = chapters.flatMap((c) => c.notes.verses ?? []);
  assert.equal(verses.length, 89);
  assert.equal(verses.flatMap((v) => v.line_by_line).length, 377);
  assert.equal(verses.flatMap((v) => v.word_meanings).length, 854);
  for (const v of verses) {
    assert.ok(v.original_text && v.explanation && v.appreciation && v.literary_devices.length, v.unit);
    assert.ok(v.line_by_line.every((part) => part.line && part.meaning));
  }
});

for (const { id, label } of papers) {
  test(label + " covers each source question once, in both topic and year views", () => {
    const expected = records.filter((q) => q.paper === label).map((q) => q.year + "-" + label + " · " + q.display_number).sort();
    const byTopic = paperUnits[id].flatMap((u) => paperQuestions(id, chapters.filter((c) => matchesUnit(id, u, c)), u));
    assert.deepEqual(byTopic.map((q) => q.id).sort(), expected);
    const byYear = paperYears.flatMap((year) => {
      const rows = paperQuestions(id, chapters, undefined, year);
      assert.equal(rows.length, id === "1" ? 40 : id === "3" && year === 2024 ? 16 : 22);
      assert.equal(rows[0].label, id === "1" ? "Q1" : id === "3" && year === 2024 ? "Q1 (vii)" : "Q1 (i)");
      if (id !== "1") assert.ok(rows.findIndex((r) => r.label === "Q2 (ii)") < rows.findIndex((r) => r.label === "Q2 (iv)"));
      return rows;
    });
    assert.deepEqual(byYear.map((q) => q.id).sort(), expected);
    for (const { year, data } of byTopic) {
      assert.equal(data.status, year === 2022 ? "Official Marking Scheme" : "StudyBuddy Suggested Answer");
      assert.ok(data.answer.trim() && (data.question || data.prompt).trim());
      if (id === "1") assert.ok(data.options.some((o) => o.key === data.answer));
    }
    assert.equal(byTopic.filter((q) => q.data.verification).length, records.filter((q) => q.paper === label && q.needs_educator_review).length);
  });
}

test("Paper I 2022 matches the 40 answers on PDF page 11 of the supplied official scheme", () => {
  const answers = paperQuestions("1", chapters, undefined, 2022).map((q) => q.data.answer).join("");
  assert.equal(answers, "2341242123" + "2124213233" + "4213214213" + "2334134413");
});

test("Paper III practice uses only the literature lessons", () => {
  const practice = paperQuestions("3", chapters);
  assert.ok(practice.length);
  assert.ok(practice.every((q) => q.lesson.startsWith("tamil-ol-22-")));
  assert.equal(paperQuestions("3", []).length, 0);
});
