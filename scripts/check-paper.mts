import { checkPaperItem } from "../src/lib/english.ts";
import { readFileSync } from "node:fs";
const p = JSON.parse(readFileSync(process.argv[2], "utf8"));
let bad = 0;
for (const t of p.tests) for (const it of t.items ?? []) {
  if (it.kind === "short") continue;
  if (!checkPaperItem(it, it.answer)) { bad++; console.log("own answer fails", t.test, it.n); }
  for (const a of it.accepted ?? []) if (!checkPaperItem(it, a)) { bad++; console.log("accepted fails", t.test, it.n, a); }
  if (it.kind === "choose" && !(it.options?.length > "abcdefgh".indexOf(it.answer))) { bad++; console.log("answer out of range", t.test, it.n); }
}
const tries = [["5","d","91 kg"],["5","e","2 tons"],["10","1","will be"],["15","2","the gift"],["4","2","up"]];
if (p.year === 2023) for (const [tn, n, a] of tries) { const it = p.tests.find((t:any)=>String(t.test)===tn).items.find((i:any)=>i.n===n); console.log(tn, n, a, checkPaperItem(it, a)); }
console.log(bad ? bad + " problems" : "all answers check");
