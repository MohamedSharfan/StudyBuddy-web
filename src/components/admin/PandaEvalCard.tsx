"use client";

import { useState } from "react";
import { CircleAlert, Loader2, Play } from "lucide-react";

type Summary = { n: number; hit1: number; hit3: number; hit5: number; mrr: number; web: number };
type Row = { q: string; lang: string; expect: string[]; got: string[]; rank: number | null; topSimilarity: number | null; decision: string; understoodAs: string; ms: number };
type Result = { overall: Summary; byLang: Record<string, Summary>; rows: Row[] };

const pct = (x: number) => `${Math.round(x * 100)}%`;
const LANG = { en: "English", ta: "Tamil", thanglish: "Thanglish" } as Record<string, string>;

/** Same measures as the server's, over the rows of every language. */
function summarize(rows: Row[]): Summary {
  const n = rows.length || 1;
  const hit = (k: number) => rows.filter((r) => r.rank !== null && r.rank <= k).length / n;
  return {
    n: rows.length,
    hit1: hit(1),
    hit3: hit(3),
    hit5: hit(5),
    mrr: rows.reduce((s, r) => s + (r.rank ? 1 / r.rank : 0), 0) / n,
    web: rows.filter((r) => !["trusted", "full", "similarity"].includes(r.decision)).length / n,
  };
}

/**
 * Admin → AI Panda → Search check. Runs about 70 known questions (English, Tamil, Thanglish) through Panda's search
 * and shows how often the right chapter comes first / in the top 3 / top 5. One request per language, so each fits in
 * the server's time limit. Uses about 150 free AI calls.
 */
export function PandaEvalCard() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [step, setStep] = useState("");

  const run = async () => {
    setBusy(true);
    setError("");
    try {
      const rows: Row[] = [];
      const byLang: Record<string, Summary> = {};
      for (const lang of Object.keys(LANG)) {
        setStep(LANG[lang]);
        const res = await fetch("/api/panda/eval", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lang }) });
        if (!res.ok) throw new Error((await res.text()) || `Failed (${res.status})`);
        const part = (await res.json()) as Result;
        rows.push(...part.rows);
        byLang[lang] = part.overall;
        setResult({ overall: summarize(rows), byLang: { ...byLang }, rows: [...rows] });
      }
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      setStep("");
    }
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-[560px] text-[0.8125rem] text-a-muted">
          Asks Panda&apos;s search {result && !busy ? result.overall.n : "about 70"} known questions in English, Tamil and Thanglish and checks that the right chapter comes up. Run it after re-building the
          index or changing settings. Uses about 150 free AI calls and takes two or three minutes (one language at a time).
        </p>
        <button className="a-btn a-btn-secondary" onClick={run} disabled={busy}>
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />} {busy ? `Checking ${step}…` : "Run search check"}
        </button>
      </div>
      {error && (
        <p role="alert" className="flex items-center gap-2 rounded-lg bg-a-danger-soft px-3 py-2 text-[0.8125rem] text-a-danger">
          <CircleAlert size={15} /> {error}
        </p>
      )}
      {result && (
        <>
          <div className="overflow-x-auto">
            <table className="a-table">
              <thead>
                <tr>
                  <th>Questions</th>
                  <th>Right chapter 1st</th>
                  <th>In top 3</th>
                  <th>In top 5</th>
                  <th>MRR</th>
                  <th>Would use the web</th>
                </tr>
              </thead>
              <tbody>
                {[["All", result.overall] as const, ...Object.entries(result.byLang).map(([l, s]) => [LANG[l] ?? l, s] as const)].map(([name, s]) => (
                  <tr key={name}>
                    <td className="font-medium text-a-fg">
                      {name} ({s.n})
                    </td>
                    <td>{pct(s.hit1)}</td>
                    <td>{pct(s.hit3)}</td>
                    <td>{pct(s.hit5)}</td>
                    <td>{s.mrr.toFixed(2)}</td>
                    <td>{pct(s.web)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="overflow-x-auto">
            <table className="a-table">
              <thead>
                <tr>
                  <th>Question</th>
                  <th>Expected</th>
                  <th>Search found</th>
                  <th>Best match</th>
                  <th>Check</th>
                </tr>
              </thead>
              <tbody>
                {result.rows.map((r) => (
                  <tr key={r.q}>
                    <td className="max-w-[280px]">
                      <span className="text-a-fg">{r.q}</span>
                      <span className="block text-xs text-a-muted">{r.understoodAs}</span>
                    </td>
                    <td className="whitespace-nowrap">{r.expect.join(", ")}</td>
                    <td className={r.rank === 1 ? "text-a-success" : r.rank ? "text-a-warning" : "text-a-danger"}>
                      {r.got.length ? r.got.map((g, i) => (r.expect.includes(g) ? <b key={i}>{g} </b> : <span key={i}>{g} </span>)) : "nothing"}
                    </td>
                    <td className="tabular-nums">{r.topSimilarity == null ? "—" : r.topSimilarity.toFixed(2)}</td>
                    <td className="whitespace-nowrap">{r.decision}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
