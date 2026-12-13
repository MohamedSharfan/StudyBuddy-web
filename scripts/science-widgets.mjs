// Where the interactive widgets (src/components/maths/Sci*.tsx) are placed in the Science notes.
// The notes files stay exactly as supplied: the content build adds a { type: "widget" } block at the END of the
// main lesson of the topic with that number (the topic numbers are the same in English and Tamil).

export const SCIENCE_WIDGETS = [
  // Grade 10
  { grade: 10, chapter: 1, topic: "1.3", widget: { kind: "foodtest" } },
  { grade: 10, chapter: 2, topic: "2.6", widget: { kind: "motion" } },
  { grade: 10, chapter: 3, topic: "3.2", widget: { kind: "atom" } },
  { grade: 10, chapter: 4, topic: "4.1", widget: { kind: "force" } },
  { grade: 10, chapter: 6, topic: "6.3", widget: { kind: "label", diagram: "animalcell" } },
  { grade: 10, chapter: 6, topic: "6.3", widget: { kind: "label", diagram: "plantcell" } },
  { grade: 10, chapter: 11, topic: "11.1", widget: { kind: "moments" } },
  { grade: 10, chapter: 15, topic: "15.2", widget: { kind: "pressure" } },
  { grade: 10, chapter: 16, topic: "16.2", widget: { kind: "balance" } },
  { grade: 10, chapter: 17, topic: "17.1", widget: { kind: "rate" } },
  { grade: 10, chapter: 19, topic: "19.2", widget: { kind: "label", diagram: "circuit" } },
  { grade: 10, chapter: 19, topic: "19.4", widget: { kind: "ohm" } },
  { grade: 10, chapter: 19, topic: "19.7", widget: { kind: "resistors" } },
  { grade: 10, chapter: 20, topic: "20.3", widget: { kind: "punnett" } },
  // Grade 11
  { grade: 11, chapter: 2, topic: "2.1", widget: { kind: "photosynthesis" } },
  { grade: 11, chapter: 4, topic: "4.1", widget: { kind: "wave" } },
  { grade: 11, chapter: 5, topic: "5.4", widget: { kind: "lens" } },
  { grade: 11, chapter: 7, topic: "7.4", widget: { kind: "ph" } },
  { grade: 11, chapter: 9, topic: "9.3", widget: { kind: "particles" } },
];

/** Adds the widget blocks of one chapter to its (merged) notes. */
export function addScienceWidgets(notes, grade, chapter, lang) {
  if (!notes) return notes;
  const todo = SCIENCE_WIDGETS.filter((w) => w.grade === grade && w.chapter === chapter);
  if (!todo.length) return notes;
  const concepts = notes.concepts.map((c) => ({ ...c, blocks: [...c.blocks] }));
  for (const w of todo) {
    const c = concepts.find((x) => x.number === w.topic);
    if (!c) throw new Error(`Science widget: no topic ${w.topic} in Grade ${grade} Chapter ${chapter} (${lang})`);
    c.blocks.push({ type: "widget", widget: { ...w.widget, lang } });
  }
  return { ...notes, concepts };
}
