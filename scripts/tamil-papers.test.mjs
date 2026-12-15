// Run after npm run content, on Node with built-in TypeScript support.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { test } from "node:test";
import { paperUnits } from "../src/lib/tamil-paper-notes.ts";
import { matchesUnit, paperQuestions, papers, paperYears } from "../src/lib/tamil-papers.ts";
import { bookLengths, lessonSource, pageOwner, sectionForLesson, textbookSections, withTextbookLessons } from "../src/lib/tamil-textbooks.ts";

const chapters = readdirSync("generated/chapters")
  .filter((f) => f.startsWith("tamil-ol-"))
  .map((f) => JSON.parse(readFileSync("generated/chapters/" + f, "utf8")));
const records = readdirSync("content/tamil-ol/json")
  .filter((f) => f.endsWith(".json"))
  .flatMap((f) => JSON.parse(readFileSync("content/tamil-ol/json/" + f, "utf8")).records)
  .filter((q) => q.record_type === "past_paper_question");

test("all lessons have revision material, a valid textbook reference and a paper", () => {
  assert.equal(chapters.length, 85);
  for (const c of chapters) {
    assert.ok(c.notes.review.points.length > 0, c.id);
    assert.ok(lessonSource(c));
    assert.ok(textbookSections.some((s) => sectionForLesson(s, c.grade, c.number)), c.id);
    assert.ok(papers.some(({ id }) => paperUnits[id].some((u) => matchesUnit(id, withTextbookLessons(u), c))), c.id);
  }
  const sample = paperUnits["2"].find((u) => u.id === "summary").solution;
  assert.equal(sample.split(" (")[0].split(/\s+/u).length, 42);
  for (const [id, words] of [["composition", 250], ["formats", 100]]) {
    const answer = paperUnits["2"].find((u) => u.id === id).solution;
    assert.equal(answer.split(/\s+/u).length, words);
  }
});

test("all 437 printed pages are present, with no gaps or conflicting chapter permissions", () => {
  assert.equal(new Set(textbookSections.map((s) => s.id)).size, 109);
  for (const [book, length] of Object.entries(bookLengths)) {
    assert.equal(pageOwner(book, 0), undefined);
    assert.equal(pageOwner(book, length + 1), undefined);
    for (let p = 1; p <= length; p++) {
      const owner = pageOwner(book, p);
      assert.ok(owner, book + " p." + p);
      const references = textbookSections.filter((s) => s.book === book && p >= s.start && p <= s.end);
      assert.ok(references.every((s) => s.grade === owner.grade && s.chapter === owner.chapter));
      const bytes = readFileSync(`content/tamil-ol/textbooks/${book}/${p}.webp`);
      assert.equal(bytes.toString("ascii", 8, 12), "WEBP");
      assert.equal(bytes.readUInt32LE(4) + 8, bytes.length);
    }
  }
  assert.equal(pageOwner("../10", 1), undefined);
});

test("the 150 language teaching sections appear once in their assigned paper, independent of exam history", () => {
  const sections = textbookSections.flatMap((s) => s.sections);
  assert.equal(sections.length, 150);
  for (const c of chapters.filter((c) => c.grade < 20)) {
    const assigned = textbookSections.filter((s) => sectionForLesson(s, c.grade, c.number));
    if (c.number >= 10) {
      assert.equal(assigned.length, 1);
      assert.equal(assigned[0].paper, "3");
      assert.ok(c.notes.studyBody.length > 1000);
    } else {
      assert.deepEqual(assigned.flatMap((s) => s.sections).sort((a, b) => a - b), c.notes.textbook.map((_, i) => i + 1), c.id);
      for (const s of assigned) {
        assert.ok(paperUnits[s.paper].some((u) => u.id === s.topic));
        assert.ok(s.sections.every((n) => c.notes.textbook[n - 1].length > 100));
      }
    }
  }
  assert.deepEqual([58, 63, 66, 71].map((n) => pageOwner("10", n).paper), ["1", "2", "1", "1"]);
  assert.equal(pageOwner("11", 79).topic, "formats");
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

test("language-book quotations are already included in their detailed teaching sections", () => {
  for (const f of readdirSync("content/tamil-ol/json").filter((file) => /^(13|16)_/.test(file))) {
    const records = JSON.parse(readFileSync("content/tamil-ol/json/" + f, "utf8")).records;
    for (const r of records) {
      for (const quote of r.content.prescribed_texts ?? []) {
        const [, grade, number] = r.topic_id.match(/^G(\d+)-CH(\d+)$/);
        const c = chapters.find((item) => item.grade === Number(grade) && item.number === Number(number));
        const compact = (s) => s.replace(/[\s.]/g, "");
        assert.ok(c.notes.textbook.some((t) => compact(t).includes(compact(quote.text))), r.topic_id);
      }
    }
  }
});

for (const { id, label } of papers) {
  test(label + " covers each source question once, in both topic and year views", () => {
    const expected = records.filter((q) => q.paper === label).map((q) => q.year + "-" + label + " · " + q.display_number).sort();
    const byTopic = paperUnits[id].map(withTextbookLessons).flatMap((u) => paperQuestions(id, chapters.filter((c) => matchesUnit(id, u, c)), u));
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

test("Grade-specific literature practice cannot pull in the other grade", () => {
  for (const grade of [10, 11]) {
    const available = chapters.filter((c) => c.grade === grade || c.grade >= 20);
    const practice = paperQuestions("3", available);
    assert.ok(practice.length);
    assert.ok(practice.every((q) => q.lesson.startsWith("tamil-ol-" + grade + "-")));
  }
  assert.equal(paperQuestions("3", []).length, 0);
});
