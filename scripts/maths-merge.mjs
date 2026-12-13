// One Mathematics note from the two pathways (Foundation and Standard).
//
// The Foundation notes are the friendly full lesson (simple explanations, many worked examples). The Standard notes
// are the shorter exam-level version of the same sections. A student should not have to choose, so each chapter
// becomes ONE note: the Foundation lesson section by section, and under each section a collapsible "Go deeper" box
// holding the Standard version of the same section (the "why it works", the exam-style examples).
//
// Sections are matched by their number (## 7.1 …) which is the same in both pathways and in both mediums;
// un-numbered sections are matched by title, and the closing summaries are matched to each other.
// The box is a fenced block (``````more): its first line is the box title, the rest is ordinary markdown.

const FENCE = "``````";

/** { head, lines, key, title } for each "## " section; `pre` is whatever comes before the first one. */
export function sections(markdown) {
  const lines = markdown.split("\n");
  const out = [];
  let pre = [];
  let cur = null;
  let inFence = false;
  for (const line of lines) {
    if (/^(`{3,}|~{3,})/.test(line)) inFence = !inFence;
    const h = !inFence && line.match(/^## (.+?)\s*#*\s*$/);
    if (h) {
      cur = { head: line, title: h[1], lines: [] };
      const n = h[1].replace(/^\$?/, "").match(/^(\d+\.\d+)(?=[\s.])/);
      cur.key = n ? n[1] : null;
      out.push(cur);
    } else if (cur) cur.lines.push(line);
    else pre.push(line);
  }
  return { pre: pre.join("\n"), list: out };
}

const norm = (s) => s.toLowerCase().replace(/[\s$\\{}^_*]+/g, "");
const bodyOf = (s) => s.lines.join("\n").replace(/^\s*\n+/, "").replace(/\n+\s*(---\s*)?$/, "").trim();

const more = (title, body) => (body ? `\n${FENCE}more\n${title}\n${body}\n${FENCE}\n` : "");

/**
 * @param {string} foundation  markdown of the Foundation notes (already prepared: widgets, display maths)
 * @param {string} standard    markdown of the Standard notes
 * @param {{deeper: string, extra: string}} labels  box titles in the medium's language
 */
export function mergePathways(foundation, standard, labels) {
  const F = sections(foundation);
  const S = sections(standard);
  const used = new Set();

  const match = (f) => {
    let hit = f.key ? S.list.find((s) => s.key === f.key && !used.has(s)) : undefined;
    if (!hit) hit = S.list.find((s) => !used.has(s) && !s.key && !f.key && norm(s.title) === norm(f.title));
    return hit;
  };
  const pairs = new Map();
  for (const f of F.list) {
    const s = match(f);
    if (s) {
      used.add(s);
      pairs.set(f, s);
    }
  }
  // the closing summaries (called differently in each pathway)
  const lastF = F.list[F.list.length - 1];
  const lastS = S.list[S.list.length - 1];
  if (lastF && lastS && !pairs.has(lastF) && !used.has(lastS) && !lastF.key && !lastS.key) {
    pairs.set(lastF, lastS);
    used.add(lastS);
  }

  const out = [F.pre.trimEnd()];
  for (const f of F.list) {
    const body = f.lines.join("\n").replace(/\n+$/, "");
    const s = pairs.get(f);
    out.push(`${f.head}\n${body}${s ? "\n" + more(labels.deeper, bodyOf(s)) : "\n"}`);
  }
  // Standard sections that have no Foundation counterpart
  const left = S.list.filter((s) => !used.has(s));
  if (left.length) out.push(left.map((s) => more(`${labels.extra}: ${s.title}`, bodyOf(s))).join("\n"));
  return out.join("\n").replace(/\n{4,}/g, "\n\n\n");
}

export function mergeStats(foundation, standard) {
  const F = sections(foundation).list;
  const S = sections(standard).list;
  const fk = new Set(F.map((s) => s.key).filter(Boolean));
  const sk = new Set(S.map((s) => s.key).filter(Boolean));
  return {
    f: F.length,
    s: S.length,
    sNumberedMissingInF: [...sk].filter((k) => !fk.has(k)),
    fNumberedMissingInS: [...fk].filter((k) => !sk.has(k)),
  };
}
