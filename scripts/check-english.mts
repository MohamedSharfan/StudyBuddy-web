// Checks the English units: every answer index is in range, and every quiz and typed answer is accepted by the
// same checker the site uses. Run: node scripts/check-english.mts [file ...]
import { readFileSync, readdirSync } from "node:fs";
import { checkQuiz, isAccepted } from "../src/lib/english.ts";
import { expandAnswer } from "./english-content.mjs";

const dir = "content/english-ol/units";
const files = process.argv.slice(2).length ? process.argv.slice(2) : readdirSync(dir).map((f) => `${dir}/${f}`);
let problems = 0;
const bad = (where: string, msg: string) => {
  problems++;
  console.log(`  ${where}: ${msg}`);
};
const expand = (a: string[]) => a.flatMap((x) => expandAnswer(x));

function activity(a: any, where: string) {
  const w = `${where} ${a.id}`;
  const inRange = (n: number, len: number, what: string) => (n >= 0 && n < len) || bad(w, `${what} index ${n} out of range`);
  switch (a.type) {
    case "choose":
      a.items.forEach((it: any, i: number) => inRange(it.answer, it.options.length, `item ${i + 1}`));
      break;
    case "fill":
    case "rewrite":
      a.items.forEach((it: any, i: number) => {
        if (!it.answers?.length) return bad(w, `item ${i + 1} has no answers`);
        const all = expand(it.answers);
        if (!isAccepted(all[0], all)) bad(w, `item ${i + 1}: "${all[0]}" not accepted`);
        for (const k of Object.keys(it.wrong ?? {})) if (isAccepted(k, all)) bad(w, `item ${i + 1}: wrong answer "${k}" is accepted`);
        if (a.bank && a.type === "fill" && !a.bank.some((b: string) => isAccepted(b, all))) bad(w, `item ${i + 1}: no answer is in the bank`);
      });
      break;
    case "error":
      a.items.forEach((it: any, i: number) => inRange(it.wrong, it.words.length, `item ${i + 1}`));
      break;
    case "sort":
      a.items.forEach((it: any) => inRange(it.bin, a.bins.length, it.text));
      break;
    case "reading":
      a.questions.forEach((q: any, i: number) => q.kind === "choose" && inRange(q.answer, q.options.length, `question ${i + 1}`));
      break;
    case "dialogue":
      a.lines.forEach((l: any, i: number) => l.answers && !isAccepted(expand(l.answers)[0], expand(l.answers)) && bad(w, `line ${i + 1} not accepted`));
      break;
  }
}

for (const f of files) {
  const u = JSON.parse(readFileSync(f, "utf8"));
  console.log(`${f}: ${u.sections.length} sections, ${u.flashcards.length} flashcards, ${u.quiz.length} quiz`);
  const ids = new Set<string>();
  for (const s of u.sections) {
    const acts = [...(s.practice ?? []), ...[...(s.blocks ?? []), ...(s.learn ?? []), ...(s.examples ?? [])].filter((b: any) => b.type === "activity").map((b: any) => b.activity)];
    for (const a of acts) {
      if (ids.has(a.id)) bad(s.id, `duplicate activity id ${a.id}`);
      ids.add(a.id);
      activity(a, s.id);
    }
  }
  const levels: Record<string, number> = {};
  u.quiz.forEach((q: any, i: number) => {
    levels[q.level] = (levels[q.level] ?? 0) + 1;
    const right = q.answers ? expand(q.answers)[0] : q.type === "order" ? q.words.join(" | ") : q.type === "match" ? q.pairs.map((_: unknown, k: number) => k).join(",") : String(q.answer);
    const qq = q.answers ? { ...q, answers: expand(q.answers) } : q;
    if (q.options && (q.answer < 0 || q.answer >= q.options.length)) bad(`quiz ${i + 1}`, "answer out of range");
    if (q.type === "error" && (q.answer < 0 || q.answer >= q.words.length)) bad(`quiz ${i + 1}`, "error index out of range");
    try {
      if (!checkQuiz(qq, right)) bad(`quiz ${i + 1}`, `own answer not accepted (${right})`);
    } catch (e) {
      bad(`quiz ${i + 1}`, String(e));
    }
  });
  console.log(`  quiz levels ${JSON.stringify(levels)}`);
}
console.log(problems ? `${problems} problem(s)` : "no problems");
process.exitCode = problems ? 1 : 0;
