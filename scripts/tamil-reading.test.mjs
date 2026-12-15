import { test } from "node:test";
import assert from "node:assert/strict";
import { tamilReading } from "./tamil-reading.mjs";

test("separates a bare comparison table from the surrounding explanation", () => {
  const header = "வகை | சொல் | பொருள்";
  const rows = "அ | ஆ | இ\nஈ | உ | ஊ";
  const source = `முன்னுரை\n${header}\n${rows}\nவிளக்கம்`;
  assert.equal(tamilReading(source), `முன்னுரை\n\n${header}\n--- | --- | ---\n${rows}\n\nவிளக்கம்`);
});

test("keeps text after an existing table out of its last row", () => {
  const table = "| சொல் | பொருள் |\n|---|---|\n| அ | ஆ |";
  assert.equal(tamilReading(table + "\nவிளக்கம்"), table + "\n\nவிளக்கம்");
  assert.equal(tamilReading("- அ | ஆ\n- இ | ஈ"), "- அ | ஆ\n- இ | ஈ");
});

test("keeps learning paths numbered once and preserves numbers in mixed lists", () => {
  const path = "1. படி\n2. எழுது";
  assert.equal(tamilReading("- 1. படி\n  2. எழுது"), path);
  assert.equal(tamilReading("- 1. படி\n- 2. எழுது"), path);
  assert.equal(tamilReading("• சொல்\n- 1) எழுது"), "- சொல்\n- 1\\) எழுது");
});

test("preserves verse, quotation text and interactive answers", () => {
  const verse = "தொட்டனைத் தூறும் மணற்கேணி மாந்தர்க்குக்\nகற்றனைத் தூறும் அறிவு.";
  const block = '~~~sb-tamil\n{"answer":"important_vocabulary","text":"அ | ஆ"}\n~~~';
  const source = verse + "\n\n" + block;
  assert.equal(tamilReading(source), source);
});

test("reflows dense explanations without changing their words or punctuation", () => {
  const text = "சொல்லின் பொருளைக் காண்க. ".repeat(24).trim();
  assert.match(tamilReading(text), /\.\n\n/);
  for (const input of [text, "1. " + text, "சொல் (பொருள்), ".repeat(40).trim()]) {
    assert.equal(tamilReading(input).replace(/\s+/g, " "), input);
  }
});
