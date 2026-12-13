// The "Revision" page of a Mathematics chapter: what to remember before the exam, on one page.
//
// Built from the notes themselves (no new content is invented):
//   keyPoints  the chapter's closing summaries (Foundation "Summary"/"Key Ideas" + Standard "Summary")
//   rules      the boxes marked Theorem / Definition / Key idea
//   mistakes   the boxes marked Common mistake / Pitfall
//   tips       the boxes marked Tip
// The formulas and the past-paper questions of the chapter are added by the page from their own data.

import { sections } from "./maths-merge.mjs";

const LABELS = {
  rules: [/^theorem/i, /^definition/i, /^key idea/i, /^key rule/i, /^rule$/i, /^தேற்றம்/, /^வரைவிலக்கணம்/, /^முக்கிய எண்ணக்கரு/, /^விதி/],
  mistakes: [/^common mistake/i, /^pitfall/i, /^பொதுவான தவறு/],
  tips: [/^tip$/i, /^உதவிக் குறிப்பு/],
};

const norm = (s) => s.toLowerCase().replace(/[\s$\\{}^_*().,:;'"-]+/g, "");

/** Every "> **Label.** text" box of the notes as { kind, text } (the label removed, quote marks removed). */
function callouts(markdown) {
  const out = [];
  const lines = markdown.split("\n");
  for (let i = 0; i < lines.length; i++) {
    const head = lines[i].match(/^>\s*\*\*([^*\n]{2,60}?)\*\*\s*(.*)$/);
    if (!head) continue;
    const label = head[1].replace(/[.:\s]+$/, "").trim();
    const kind = Object.keys(LABELS).find((k) => LABELS[k].some((re) => re.test(label)));
    // the whole box
    const body = [head[2]];
    let j = i + 1;
    for (; j < lines.length && lines[j].startsWith(">"); j++) body.push(lines[j].replace(/^>\s?/, ""));
    i = j - 1;
    if (!kind) continue;
    const text = body.join("\n").replace(/^\s+|\s+$/g, "").replace(/\n{3,}/g, "\n\n");
    if (text.length > 12) out.push({ kind, label, text });
  }
  return out;
}

function summaryOf(markdown) {
  const list = sections(markdown).list;
  const last = list[list.length - 1];
  return last && !last.key ? last.lines.join("\n").replace(/\n+\s*(---\s*)?$/, "").trim() : "";
}

/**
 * @param {string[]} markdowns  the prepared markdown of each pathway (Foundation first)
 * @param {number} limit        most items per list
 */
export function reviseNotes(markdowns, limit = 8) {
  const seen = { rules: new Set(), mistakes: new Set(), tips: new Set() };
  const lists = { rules: [], mistakes: [], tips: [] };
  for (const md of markdowns)
    for (const c of callouts(md)) {
      const k = norm(c.text).slice(0, 80);
      if (seen[c.kind].has(k)) continue;
      seen[c.kind].add(k);
      lists[c.kind].push(c.text);
    }
  // key points: the first summary as written; from the others, only the bullet lines not already there
  // (a summary with a table or a display equation is kept whole, so none is ever cut in half)
  const summaries = markdowns.map(summaryOf).filter(Boolean);
  const seenLine = new Set(summaries[0]?.split("\n").map(norm));
  let keyPoints = summaries[0] ?? "";
  for (const text of summaries.slice(1)) {
    if (/^\||\$\$/m.test(text)) {
      keyPoints += "\n\n" + text;
      continue;
    }
    const fresh = text.split("\n").filter((l) => l.trim() && !seenLine.has(norm(l)));
    for (const l of fresh) seenLine.add(norm(l));
    if (fresh.length) keyPoints += "\n" + fresh.join("\n");
  }
  return {
    keyPoints,
    rules: lists.rules.slice(0, limit),
    mistakes: lists.mistakes.slice(0, limit),
    tips: lists.tips.slice(0, 5),
  };
}
