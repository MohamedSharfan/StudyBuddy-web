// "Try it first" worked examples.
//
// In a worked example the question stays visible and the working is hidden behind a button: the student tries it,
// then reveals one step at a time (or all at once). The working is wrapped in a ````````steps fence:
//   line 1 = the language (en | ta), then the steps separated by a line of =====
// Markdown.tsx draws it with <StepReveal>. Only examples where the notes themselves mark the start of the working
// (**Solution** / **Proof** / **Step 1**) are changed; anything else is left exactly as written.

const FENCE = "````````";
const SEP = "=====";
const EXAMPLE = /^(Worked Example|Example|உதாரணம்)/i;
const START = /^\*\*(Solution|Proof|தீர்வு|நிறுவல்|Step\s*1\b|படி\s*1\b)/i;
const STOP = /^(>\s*\*\*(Check your understanding|புரிதலைச் சோதிப்போம்)|---\s*$)/i;
const LIST = /^(\s*[-*+]\s|\s*\d+[.)]\s)/;

/** Blocks of the working: paragraphs, with display equations kept with the text above and lists kept whole. */
function blocksOf(lines) {
  const raw = [];
  let cur = [];
  let inMath = false;
  const flush = () => {
    if (cur.length) raw.push(cur);
    cur = [];
  };
  for (const line of lines) {
    if (line.trim() === "$$") inMath = !inMath;
    if (!inMath && line.trim() === "") flush();
    else cur.push(line);
  }
  flush();
  const out = [];
  for (const b of raw) {
    const text = b.join("\n");
    const prev = out[out.length - 1];
    if (prev && (/^\$\$/.test(text) || (LIST.test(text) && LIST.test(prev)))) out[out.length - 1] = prev + "\n\n" + text;
    else out.push(text);
  }
  return out;
}

/** When the working has "**Step 1**, **Step 2** …", each step is one reveal (with the lines under it). */
function groupSteps(blocks) {
  const isStep = (b) => /^\*\*(Step|படி)\s*\d/i.test(b);
  if (!blocks.some(isStep)) return blocks;
  const out = [];
  for (const b of blocks) {
    if (isStep(b) || !out.length) out.push(b);
    else out[out.length - 1] += "\n\n" + b;
  }
  return out;
}

export function stepWorkings(markdown, lang) {
  const lines = markdown.split("\n");
  const out = [];
  let inFence = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^(`{3,}|~{3,})/.test(line)) inFence = !inFence;
    const h = !inFence && line.match(/^#{3,4} (.+)$/);
    if (!h || !EXAMPLE.test(h[1])) {
      out.push(line);
      continue;
    }
    // the example: up to the next heading (outside code), or a rule / a "Check your understanding" box
    let end = i + 1;
    let fenced = false;
    for (; end < lines.length; end++) {
      if (/^(`{3,}|~{3,})/.test(lines[end])) fenced = !fenced;
      if (!fenced && (/^#{1,6} /.test(lines[end]) || STOP.test(lines[end]))) break;
    }
    const body = lines.slice(i + 1, end);
    const at = body.findIndex((l) => START.test(l));
    const working = at < 0 ? [] : body.slice(at);
    if (at < 0 || working.some((l) => /^(`{3,}|~{3,})/.test(l)) || !working.join("").trim()) {
      out.push(line);
      continue;
    }
    const blocks = groupSteps(blocksOf(working));
    out.push(line, ...body.slice(0, at), FENCE + "steps", lang, blocks.join(`\n${SEP}\n`), FENCE, "");
    i = end - 1;
  }
  return out.join("\n");
}
