// One Science note from the two pathways (Foundation and Standard).
//
// The notes are lists of blocks (explanations, diagrams, experiments, equations, boxes) per topic. The topics are
// the same in both pathways (matched by their number, e.g. "1.1"). The Foundation topic is the main lesson; the
// blocks that only the Standard version has go in `deeper`, shown as a collapsible "Go deeper" box under the topic.
// A block that is identical in both (the same diagram, the same table) is shown once.

const key = (b) => JSON.stringify(b);
const idOf = (c) => c.number ?? c.title;
const union = (a = [], b = []) => [...new Set([...a, ...b])];

/** @param f Foundation notes (from sciNotes), @param s Standard notes */
export function mergeScienceNotes(f, s) {
  if (!f || !s) return f || s || null;

  const concepts = f.concepts.map((c) => {
    const sc = s.concepts.find((x) => idOf(x) === idOf(c));
    if (!sc) return c;
    const have = new Set(c.blocks.map(key));
    const deeper = sc.blocks.filter((b) => !have.has(key(b)));
    return deeper.length ? { ...c, deeper } : c;
  });
  // topics only the Standard notes have (none today, but never lose content)
  for (const sc of s.concepts) if (!f.concepts.some((c) => idOf(c) === idOf(sc))) concepts.push({ ...sc, extra: true });

  const haveBefore = new Set((f.before || []).map(key));
  const beforeDeeper = (s.before || []).filter((b) => !haveBefore.has(key(b)));

  return {
    ...f,
    intro: f.intro || s.intro,
    ...(beforeDeeper.length ? { beforeDeeper } : {}),
    concepts,
    summary: {
      points: union(f.summary?.points, s.summary?.points),
      formulae: union(f.summary?.formulae, s.summary?.formulae),
      exam: union(f.summary?.exam, s.summary?.exam),
      checklist: union(f.summary?.checklist, s.summary?.checklist),
    },
  };
}
