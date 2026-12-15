"use client";

import { useState } from "react";
import { ArrowRight, BookOpen, Check, CheckCheck, ListChecks, PencilLine, RotateCcw, SpellCheck, X } from "lucide-react";
import "./activities.css";

type Practice =
  | { kind: "words"; words: { term: string; meaning: string }[] }
  | { kind: "correct"; pairs: { incorrect: string; correct: string }[] };
type Activity = Practice | { kind: "letters" } | { kind: "plan"; steps: string[] } | { kind: "draft" };
export type TamilBlock = Activity | { kind: "reveal"; label: string; markdown: string };

export function TamilActivity(props: Activity) {
  switch (props.kind) {
    case "letters": return <LetterBuilder />;
    case "plan": return <WritingPlan steps={props.steps} />;
    case "draft": return <Draft />;
    default: return <PracticeRound {...props} />;
  }
}

const consonants = Array.from("கஙசஞடணதநபமயரலவழளறன");
const vowels = Array.from("அஆஇஈஉஊஎஏஐஒஓஔ");
const signs = ["", "ா", "ி", "ீ", "ு", "ூ", "ெ", "ே", "ை", "ொ", "ோ", "ௌ"];

function LetterBuilder() {
  const [base, setBase] = useState("க");
  const [vowel, setVowel] = useState(1);
  return (
    <section lang="ta" className="ta-lab" aria-label="உயிர்மெய் எழுத்துகள்">
      <div className="ta-heading"><SpellCheck size={20} />உயிர்மெய் உருவாக்கலாம்</div>
      <div className="ta-caption">ஒரு மெய்யையும் ஓர் உயிரையும் தேர்ந்தெடுக்கவும்.</div>
      <div className="ta-equation" aria-live="polite" aria-atomic="true">
        <span>{base + "்"}</span> + <span>{vowels[vowel]}</span> = <b>{base + signs[vowel]}</b>
      </div>
      <div className="ta-caption">மெய்</div>
      <div className="ta-keys" role="group" aria-label="மெய்யெழுத்துகள்">
        {consonants.map((c) => (
          <button key={c} type="button" aria-pressed={base === c} onClick={() => setBase(c)}>{c + "்"}</button>
        ))}
      </div>
      <div className="ta-caption">உயிர்</div>
      <div className="ta-keys" role="group" aria-label="உயிரெழுத்துகள்">
        {vowels.map((v, i) => (
          <button key={v} type="button" aria-pressed={vowel === i} onClick={() => setVowel(i)}>{v}</button>
        ))}
      </div>
    </section>
  );
}

// Keep the first render identical on server and client. Move the answer when practising again.
function choicesFor(data: Practice, index: number, round: number) {
  const answer = data.kind === "words" ? data.words[index].meaning : data.pairs[index].correct;
  const alternatives = data.kind === "words"
    ? [...new Set(data.words.filter((w) => w.term !== data.words[index].term).map((w) => w.meaning))].filter((s) => s !== answer)
    : [data.pairs[index].incorrect];
  const start = (index + round) % Math.max(1, alternatives.length);
  const choices = [...alternatives.slice(start), ...alternatives.slice(0, start)].slice(0, 2);
  const slot = (answer.length + index + round) % (choices.length + 1);
  choices.splice(slot, 0, answer);
  return { choices, answer };
}

function PracticeRound(data: Practice) {
  const total = data.kind === "words" ? data.words.length : data.pairs.length;
  const [queue, setQueue] = useState(() => Array.from({ length: total }, (_, i) => i));
  const [missed, setMissed] = useState<number[]>([]);
  const [position, setPosition] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  const index = queue[position];
  const { choices, answer } = choicesFor(data, index, round);
  const answered = picked !== null;
  const last = position === queue.length - 1 && answered;
  const retry = picked === answer ? missed : [...missed, index];
  const title = data.kind === "words" ? "சரியான பொருளைத் தேர்ந்தெடுக்கவும்" : "சரியானதைத் தேர்ந்தெடுக்கவும்";

  function advance() {
    if (last) {
      setQueue(retry.length ? retry : Array.from({ length: total }, (_, i) => i));
      setPosition(0);
      setRound(round + 1);
      setMissed([]);
    } else {
      setPosition(position + 1);
      setMissed(retry);
    }
    setPicked(null);
  }

  return (
    <section className="ta-lab" lang="ta" aria-label={title}>
      <div className="ta-row">
        <div className="ta-heading">{data.kind === "words" ? <BookOpen size={19} /> : <SpellCheck size={19} />}{title}</div>
        <span className="ta-count">{position + 1} / {queue.length}</span>
      </div>
      <progress value={position + Number(answered)} max={queue.length} />
      <div aria-live="polite" aria-atomic="true">
        {data.kind === "words" && <div className="ta-term">{data.words[index].term}</div>}
        <div className="ta-options">
          {choices.map((choice, i) => {
            const correct = answered && choice === answer;
            const wrong = answered && choice === picked && !correct;
            return (
              <button type="button" key={index + "-" + i} disabled={answered} onClick={() => setPicked(choice)}
                className={correct ? "ta-right" : wrong ? "ta-wrong" : ""}>
                <span>{correct ? <Check size={18} /> : wrong ? <X size={18} /> : "அஆஇ"[i]}</span>
                {choice}
              </button>
            );
          })}
        </div>
      </div>
      {answered && (
        <div className="ta-row ta-result">
          <div role="status">
            {picked === answer ? "சரி!" : <>சரியான விடை <Check className="inline" size={17} aria-hidden /> குறியுடன் உள்ளது.<span className="sr-only">{answer}</span></>}
            {last && <div>{retry.length ? "மீண்டும் பயில வேண்டியவை " + retry.length : "அனைத்தும் சரி!"}</div>}
          </div>
          <button type="button" className="ta-next" onClick={advance}>
            {last ? <RotateCcw size={16} /> : <ArrowRight size={16} />}
            {last ? (retry.length ? "தவறியவற்றை முயல்க" : "மீண்டும் தொடங்குக") : "அடுத்து"}
          </button>
        </div>
      )}
    </section>
  );
}

function WritingPlan({ steps }: { steps: string[] }) {
  const [done, setDone] = useState<number[]>([]);
  return (
    <section className="ta-lab" lang="ta" aria-label="எழுத்துப் பயிற்சித் திட்டம்">
      <div className="ta-row">
        <div className="ta-heading"><ListChecks size={20} />முடித்த படிகளைக் குறிக்கவும்</div>
        <span className="ta-count" role="status">{done.length} / {steps.length}</span>
      </div>
      <progress value={done.length} max={steps.length} />
      {steps.map((step, i) => (
        <label className="ta-step" key={i}>
          <input type="checkbox" checked={done.includes(i)}
            onChange={(e) => setDone(e.target.checked ? [...done, i] : done.filter((n) => n !== i))} />
          <span>{i + 1}. {step}</span>
        </label>
      ))}
      {done.length === steps.length && <div className="ta-heading"><CheckCheck size={20} />எல்லாப் படிகளும் முடிந்தன!</div>}
    </section>
  );
}

function Draft() {
  const [text, setText] = useState("");
  const count = text.trim().split(/\s+/u).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
  return (
    <details className="ta-reveal" lang="ta">
      <summary><PencilLine size={16} className="inline-block" /> இங்கே எழுதிப் பழகுக</summary>
      <textarea rows={5} aria-label="உங்கள் விடை" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="ta-row ta-caption">
        <span>விடை சேமிக்கப்படாது.</span>
        <span className="ta-count">சொற்கள் {count}</span>
      </div>
    </details>
  );
}
