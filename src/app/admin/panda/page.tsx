import { PandaEvalCard } from "@/components/admin/PandaEvalCard";
import { PandaSettingsForm } from "@/components/admin/PandaSettingsForm";
import { Badge, Card, EmptyState, PageHeader, StatCard, fmt, relativeTime } from "@/components/admin/ui";
import { getBetaCodes } from "@/lib/panda/access";
import { pandaDb } from "@/lib/panda/db";
import { siteAnswersToday } from "@/lib/panda/limits";
import { providerStatus } from "@/lib/panda/providers";
import { getDb } from "@/lib/session";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "AI Panda" };
export const dynamic = "force-dynamic";

type Log = {
  id: string;
  created_at: string;
  question: string;
  lang: string | null;
  rewrites: {
    standalone?: string;
    search_en?: string;
    search_ta?: string;
    subject?: string | null;
    graded?: string | null;
    locked?: string[];
    cache_of?: string | null;
    t?: Record<string, number>;
  } | null;
  chunk_ids: string[] | null;
  top_similarity: number | null;
  used_web: boolean;
  web_error: string | null;
  model: string | null;
  latency_ms: number | null;
  error: string | null;
  feedback: number | null;
  answer: string | null;
};

const AUDIENCE = { off: "Switched off", admins: "Admins only", beta: "Beta students", students: "All students" } as const;

export default async function AdminPanda() {
  const supabase = await getDb();
  const service = pandaDb();
  const [settings, logsRes, chunksRes, weekRes, answersToday, betaCodes] = await Promise.all([
    getSettings(),
    supabase
      .from("panda_logs")
      .select("id, created_at, question, lang, rewrites, chunk_ids, top_similarity, used_web, web_error, model, latency_ms, error, feedback, answer")
      .order("created_at", { ascending: false })
      .limit(60),
    service ? service.from("panda_chunks").select("id", { count: "exact", head: true }).not("embedding", "is", null) : Promise.resolve({ count: null, error: null }),
    supabase
      .from("panda_logs")
      .select("used_web, feedback", { count: "exact" })
      .gte("created_at", new Date(Date.now() - 7 * 864e5).toISOString())
      .limit(5000),
    service ? siteAnswersToday(service) : Promise.resolve(null),
    getBetaCodes(),
  ]);
  const keys = providerStatus();
  const logs = (logsRes.data ?? []) as Log[];
  const week = weekRes.data ?? [];
  const webShare = week.length ? Math.round((week.filter((r) => r.used_web).length / week.length) * 100) : 0;
  const liked = week.filter((r) => r.feedback === 1).length;
  const disliked = week.filter((r) => r.feedback === -1).length;
  const setupMissing = logsRes.error || !service || !chunksRes.count;

  return (
    <>
      <PageHeader
        title="AI Panda"
        description="Panda answers from StudyBuddy notes, flashcards and past papers first, and searches the web only when the notes don't cover a question."
      />

      {setupMissing && (
        <div className="a-card mb-6 border-a-warning p-4 text-[0.8125rem] sm:p-5">
          <p className="font-semibold text-a-fg">Finish setting up AI Panda</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-a-muted">
            {logsRes.error && <li>Run the migration <code>supabase/migrations/20261210000017_panda_rag.sql</code> in the Supabase SQL editor.</li>}
            {!service && <li>Add SUPABASE_SERVICE_ROLE_KEY to the Vercel environment variables.</li>}
            {!chunksRes.count && <li>Build the notes index: run <code>npm run panda:index</code> on your computer (see the README).</li>}
          </ol>
        </div>
      )}

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Who can use it"
          value={AUDIENCE[settings.panda.audience]}
          info="AI answers written today (since midnight Sri Lanka time), against the daily limit for the whole site. Reused answers aren't counted."
          footer={
            answersToday != null && (
              <span className="text-xs text-a-muted">
                Today: {fmt(answersToday)}
                {settings.panda.siteDailyLimit > 0 ? ` of ${fmt(settings.panda.siteDailyLimit)}` : ""} AI answers
              </span>
            )
          }
        />
        <StatCard label="Indexed note chunks" value={chunksRes.count == null ? "—" : fmt(chunksRes.count)} info="Pieces of notes, flashcards and past papers Panda can search." />
        <StatCard label="Questions (7 days)" value={fmt(weekRes.count ?? week.length)} footer={<span className="text-xs text-a-muted">{webShare}% needed the web</span>} />
        <StatCard label="Feedback (7 days)" value={`👍 ${liked} · 👎 ${disliked}`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <Card title="Settings" bodyClassName="">
          <PandaSettingsForm panda={settings.panda} betaCodes={betaCodes} />
        </Card>
        <Card title="Free services" description="Keys are set in the Vercel environment variables.">
          <ul className="space-y-2 text-[0.8125rem]">
            {(
              [
                ["Gemini", "Answers, Thanglish understanding and note search", keys.gemini],
                ["Groq", "Backup answers and voice typing", keys.groq],
                ["Tavily", "Web search (1,000 free a month)", keys.tavily],
              ] as const
            ).map(([name, what, ok]) => (
              <li key={name} className="flex items-start justify-between gap-3">
                <span>
                  <span className="font-medium text-a-fg">{name}</span>
                  <span className="block text-a-muted">{what}</span>
                </span>
                <Badge tone={ok ? "success" : "danger"}>{ok ? "Key set" : "No key"}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card title="Search check" className="mt-6" bodyClassName="">
        <PandaEvalCard />
      </Card>

      <Card title="Recent questions" description="The latest 60 questions, newest first. Open one to see how Panda read it and what it answered." className="mt-6" bodyClassName="">
        {logs.length === 0 ? (
          <EmptyState title="No questions yet">Open Panda from the button at the bottom right and ask something.</EmptyState>
        ) : (
          <ul className="divide-y divide-a-border">
            {logs.map((l) => (
              <li key={l.id}>
                <details className="group px-4 py-3 sm:px-5">
                  <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1">
                    <span className="min-w-0 flex-1 truncate text-[0.875rem] text-a-fg">{l.question}</span>
                    <span className="flex flex-wrap items-center gap-1.5 text-xs text-a-muted">
                      {l.lang && <Badge>{l.lang}</Badge>}
                      {l.error ? <Badge tone="danger">Error</Badge> : l.used_web ? <Badge tone="warning">Web</Badge> : <Badge tone="success">Notes</Badge>}
                      {l.feedback === 1 && <span>👍</span>}
                      {l.feedback === -1 && <span>👎</span>}
                      <span className="tabular-nums">{l.top_similarity == null ? "" : `best ${l.top_similarity.toFixed(2)} · `}{relativeTime(l.created_at)}</span>
                    </span>
                  </summary>
                  <div className="mt-3 space-y-2 text-[0.8125rem] text-a-muted">
                    {l.rewrites && (
                      <p>
                        <span className="font-medium text-a-fg">Understood as:</span> {l.rewrites.standalone}
                        {l.rewrites.search_en && <> · EN: {l.rewrites.search_en}</>}
                        {l.rewrites.search_ta && <> · TA: {l.rewrites.search_ta}</>}
                      </p>
                    )}
                    <p>
                      <span className="font-medium text-a-fg">Sources:</span> {l.chunk_ids?.length ? l.chunk_ids.join(", ") : "none"}
                      {l.web_error && <> · web search failed: {l.web_error}</>}
                    </p>
                    {(l.rewrites?.graded || l.rewrites?.subject || l.rewrites?.locked?.length) && (
                      <p>
                        <span className="font-medium text-a-fg">Notes check:</span> {l.rewrites?.graded ?? "—"}
                        {l.rewrites?.subject && <> · subject: {l.rewrites.subject}</>}
                        {l.rewrites?.locked?.length ? <> · locked for this student: {l.rewrites.locked.join(", ")}</> : null}
                      </p>
                    )}
                    <p>
                      <span className="font-medium text-a-fg">Model:</span> {l.model ?? "—"} · {l.latency_ms == null ? "—" : `${(l.latency_ms / 1000).toFixed(1)}s`}
                      {l.rewrites?.t && (
                        <span className="tabular-nums">
                          {" "}
                          ({Object.entries(l.rewrites.t)
                            .filter(([k]) => k !== "total")
                            .map(([k, v]) => `${k.replace("_", " ")} ${(v / 1000).toFixed(1)}s`)
                            .join(" · ")}
                          )
                        </span>
                      )}
                    </p>
                    {l.error && <p className="text-a-danger">{l.error}</p>}
                    {l.answer && <p className="whitespace-pre-wrap rounded-lg bg-a-subtle p-3 text-a-fg">{l.answer}</p>}
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
