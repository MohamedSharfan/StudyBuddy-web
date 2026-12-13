// Where the interactive graphs (src/components/maths/GraphLab.tsx, GeoLab.tsx) are placed in the Mathematics notes.
// The notes files stay exactly as supplied: the content build adds a ```graph block at the END of the section
// whose heading starts with `section` (the section numbers are the same in the English and Tamil notes).

export const MATHS_WIDGETS = [
  // Grade 10 · Triangles I, Angles in a Circle
  { grade: 10, chapter: 8, section: "8.1", widget: { kind: "triangle" } },
  { grade: 10, chapter: 31, section: "31.2", widget: { kind: "circle", mode: "centre" } },
  { grade: 10, chapter: 31, section: "31.6", widget: { kind: "circle", mode: "semicircle" } },
  // Grade 11 · Cyclic Quadrilaterals, Trigonometry
  { grade: 11, chapter: 21, section: "21.1", widget: { kind: "circle", mode: "cyclic" } },
  { grade: 11, chapter: 18, section: "18.2", widget: { kind: "trig" } },
  // Grade 10 · Graphs
  { grade: 10, chapter: 21, section: "21.1", widget: { kind: "line" } },
  { grade: 10, chapter: 21, section: "21.4", widget: { kind: "parabola", free: ["a"], init: { a: 1, b: 0, c: 0 } } },
  { grade: 10, chapter: 21, section: "21.5", widget: { kind: "parabola", free: ["a", "c"], init: { a: 1, b: 0, c: 0 }, cName: "b" } },
  // Grade 11 · Graphs
  { grade: 11, chapter: 12, section: "12.1", widget: { kind: "pair" } },
  { grade: 11, chapter: 12, section: "12.2", widget: { kind: "parabola", free: ["a", "b", "c"], init: { a: 1, b: -2, c: -3 } } },
];

/** Adds the widgets for one chapter to its markdown. */
export function addMathsWidgets(markdown, grade, chapter, lang) {
  const todo = MATHS_WIDGETS.filter((w) => w.grade === grade && w.chapter === chapter);
  if (!todo.length) return markdown;
  const lines = markdown.split("\n");
  for (const w of todo) {
    const start = lines.findIndex((l) => l.startsWith(`## ${w.section} `) || l.startsWith(`## ${w.section}.`));
    if (start < 0) throw new Error(`Maths widget: no "## ${w.section}" heading in Grade ${grade} Chapter ${chapter} (${lang})`);
    let end = lines.findIndex((l, i) => i > start && /^## /.test(l));
    if (end < 0) end = lines.length;
    // sit above the "---" rule that separates the sections
    while (end > start + 1 && (lines[end - 1].trim() === "" || lines[end - 1].trim() === "---")) end--;
    lines.splice(end, 0, "", "```graph", JSON.stringify({ ...w.widget, lang }), "```", "");
  }
  return lines.join("\n");
}

/** Text for reading time and the AI tutor's search: without the widget blocks. */
export const withoutWidgets = (markdown) => markdown.replace(/```graph\n[\s\S]*?```\n?/g, "");
