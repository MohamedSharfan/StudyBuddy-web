import { BookOpen, Languages, PenLine } from "lucide-react";

const rows = [
  { icon: Languages, section: "இலக்கணம்", name: "Grammar", papers: "Paper I (40 MCQs) · Paper II Q1", what: "எழுத்து, சொல், வாக்கியம், சொல்வளம், மரபுத்தொடர், அணி" },
  { icon: BookOpen, section: "இலக்கியம்", name: "Literature", papers: "Paper III (80 marks)", what: "18 anthology lessons: poems, stories, drama, epics" },
  { icon: PenLine, section: "எழுத்துத் திறன்", name: "Writing", papers: "Paper II Q2–5", what: "கட்டுரை, பேச்சு, சுருக்கம், கருத்துணர்தல், கடிதம், அறிக்கை…" },
];

/** What each section is for in the exam, and how to study a lesson. */
export function TamilGuide() {
  return (
    <section aria-label="How to study Tamil" className="glass p-4 mt-5">
      <p className="font-bold leading-7">Three sections = three exam papers</p>
      <ul className="mt-2 grid gap-2 sm:grid-cols-3">
        {rows.map(({ icon: Icon, section, name, papers, what }) => (
          <li key={section} className="rounded-xl border border-line bg-card-2 p-3">
            <span className="flex items-center gap-2 font-bold text-gold"><Icon size={17} className="shrink-0" aria-hidden /><span lang="ta">{section}</span><span className="text-xs font-semibold opacity-80">· {name}</span></span>
            <span className="block text-sm font-semibold leading-6 mt-1">{papers}</span>
            <span lang={/[஀-௿]/.test(what) ? "ta" : "en"} className="block text-xs text-muted leading-6 mt-0.5">{what}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-muted leading-6">
        Each lesson: <b className="text-white">① Notes</b> → <b className="text-white">② Flashcards</b> → <b className="text-white">③ Quiz</b> → <b className="text-white">④ Past papers</b>. Then finish with the paper practice below.
      </p>
    </section>
  );
}
