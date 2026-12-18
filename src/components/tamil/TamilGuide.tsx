import { BookOpen, ClipboardList, FileQuestion, Languages, Layers, NotebookText, PenLine } from "lucide-react";

const rows = [
  { icon: Languages, section: "இலக்கணம்", name: "Grammar", papers: "Paper I (40 MCQs) · Paper II Q1", what: "எழுத்து, சொல், வாக்கியம், சொல்வளம், மரபுத்தொடர், அணி" },
  { icon: BookOpen, section: "இலக்கியம்", name: "Literature", papers: "Paper III (80 marks)", what: "18 anthology lessons: poems, stories, drama, epics" },
  { icon: PenLine, section: "எழுத்துத் திறன்", name: "Writing", papers: "Paper II Q2 to Q5", what: "கட்டுரை, பேச்சு, சுருக்கம், கருத்துணர்தல், கடிதம், அறிக்கை" },
];
const steps = [
  { icon: NotebookText, name: "Notes" },
  { icon: Layers, name: "Flashcards" },
  { icon: FileQuestion, name: "Quiz" },
  { icon: ClipboardList, name: "Past papers" },
];

/** What each section is for in the exam, and how to study a lesson. */
export function TamilGuide() {
  return (
    <section aria-label="How to study Tamil" className="glass p-4 mt-5">
      <p className="font-bold leading-7">Three sections for the three exam papers</p>
      <ul className="mt-2 grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 13rem), 1fr))" }}>
        {rows.map(({ icon: Icon, section, name, papers, what }) => (
          <li key={section} className="min-w-0 rounded-xl border border-line bg-card-2 p-3">
            <span className="flex items-start gap-2 font-bold text-gold min-w-0">
              <Icon size={17} className="shrink-0 mt-1" aria-hidden />
              <span className="min-w-0">
                <span lang="ta" className="block leading-7 [overflow-wrap:anywhere]">{section}</span>
                <span className="block text-xs font-semibold text-muted leading-5">{name}</span>
              </span>
            </span>
            <span className="block text-sm font-semibold leading-6 mt-1">{papers}</span>
            <span lang={/[஀-௿]/.test(what) ? "ta" : "en"} className="block text-xs text-muted leading-6 mt-0.5">{what}</span>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm font-bold leading-6">Study each lesson in this order</p>
      <ol className="mt-2 grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 9.5rem), 1fr))" }}>
        {steps.map(({ icon: Icon, name }, i) => (
          <li key={name} className="min-w-0 flex items-center gap-2 rounded-xl border border-line bg-card-2 px-3 py-2 min-h-11 text-sm font-bold leading-5">
            <span className="grid place-items-center w-6 h-6 rounded-full bg-gold text-bg text-xs font-extrabold shrink-0">{i + 1}</span>
            <Icon size={16} className="text-lilac shrink-0" aria-hidden />{name}
          </li>
        ))}
      </ol>
      <p className="mt-3 text-sm text-muted leading-6">Then finish with the exam practice below.</p>
    </section>
  );
}
