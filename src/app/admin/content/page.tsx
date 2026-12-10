import fs from "node:fs/promises";
import path from "node:path";
import Link from "@/components/ui/Link";
import { ExternalLink } from "lucide-react";
import { Markdown } from "@/components/Markdown";
import { Badge, Card, fmt, PageHeader, SegmentedLinks, StatCard } from "@/components/admin/ui";
import { catalog, chapterHref, getSubject, gradeName, subjectTotals } from "@/lib/catalog";
import { DEFAULT_FREE_CHAPTERS } from "@/lib/premium";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Content" };

async function readVerifyList(subjectId: string) {
  try {
    return await fs.readFile(path.join(process.cwd(), "content", subjectId, "Questions_To_Verify.md"), "utf8");
  } catch {
    return null;
  }
}

/** Maps the student app's markdown colours onto the admin palette so notes stay readable here. */
const PROSE_VARS = {
  "--text": "var(--a-fg)",
  "--muted": "var(--a-muted)",
  "--gold": "var(--a-accent-text)",
  "--lilac": "var(--a-accent-text)",
  "--violet": "var(--a-accent)",
  "--neon": "var(--a-accent)",
  "--line": "var(--a-border)",
  "--line-strong": "var(--a-border-strong)",
  "--card-2": "var(--a-subtle)",
} as React.CSSProperties;

export default async function AdminContent({ searchParams }: { searchParams: Promise<{ subject?: string }> }) {
  const { subject: wanted } = await searchParams;
  const subject = (wanted && getSubject(wanted)) || catalog.subjects[0];
  const totals = subjectTotals(subject.id);
  const verify = await readVerifyList(subject.id);
  // Free while Premium is on (Admin → Settings → Premium package).
  const freeUpTo = (await getSettings()).freeChapters[subject.id] ?? DEFAULT_FREE_CHAPTERS;

  return (
    <>
      <PageHeader
        title="Content"
        description={
          <>
            Chapters, flashcards and questions on the site, built from <code className="text-[0.8125rem] text-a-fg">content/{subject.id}/</code>. Last built{" "}
            {new Date(catalog.generatedAt).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}.
          </>
        }
      />

      <div className="mb-4 overflow-x-auto">
        <SegmentedLinks
          label="Subject"
          current={subject.id}
          items={catalog.subjects.map((s) => ({ id: s.id, label: `${s.name} · ${s.medium}`, href: `/admin/content?subject=${s.id}` }))}
        />
      </div>

      <div className="space-y-4 sm:space-y-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
          <StatCard label="Chapters" value={fmt(totals.chapters)} />
          <StatCard label="Flashcards" value={fmt(totals.flashcards)} />
          <StatCard label="Quiz questions" value={fmt(totals.quiz)} />
          <StatCard label="Past-paper MCQs" value={fmt(totals.mcq)} />
          <StatCard label="Structured questions" value={fmt(totals.structured)} />
        </div>

        {subject.grades.map((g) => (
          <Card key={g.grade} title={gradeName(subject, g.grade)} description={`${g.chapters.length} chapters`} bodyClassName="mt-3">
            <div className="hidden overflow-x-auto border-t border-a-border md:block">
              <table className="a-table">
                <thead>
                  <tr>
                    <th className="w-12">#</th>
                    <th>Chapter</th>
                    <th className="num">Flashcards</th>
                    <th className="num">Quiz</th>
                    <th className="num">MCQs</th>
                    <th className="num">Structured</th>
                    <th className="num">Exam years</th>
                    <th className="w-10" />
                  </tr>
                </thead>
                <tbody>
                  {g.chapters.map((c) => (
                    <tr key={c.id}>
                      <td className="tabular-nums text-a-muted">{c.number}</td>
                      <td>
                        <span lang={subject.lang} className="mr-2">
                          {c.title}
                        </span>
                        {c.number <= freeUpTo && <Badge tone="accent">Free</Badge>}
                      </td>
                      <td className="num">{c.counts.flashcards}</td>
                      <td className="num">{c.counts.quiz}</td>
                      <td className="num">{c.counts.mcq}</td>
                      <td className="num">{c.counts.structured}</td>
                      <td className="num">{Object.keys(c.years).length}</td>
                      <td>
                        <Link href={chapterHref(subject.id, c.grade, c.number)} target="_blank" className="a-btn a-btn-ghost a-btn-sm a-btn-icon !h-7 !w-7" aria-label={`Open chapter ${c.number}`}>
                          <ExternalLink size={14} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-a-border border-t border-a-border md:hidden">
              {g.chapters.map((c) => (
                <li key={c.id}>
                  <Link href={chapterHref(subject.id, c.grade, c.number)} target="_blank" className="flex items-start gap-3 px-4 py-3 hover:bg-a-subtle">
                    <span className="w-5 shrink-0 tabular-nums text-sm text-a-muted">{c.number}</span>
                    <span className="min-w-0 flex-1">
                      <span lang={subject.lang} className="block break-words text-sm">
                        {c.title}
                      </span>
                      <span className="mt-0.5 block text-xs text-a-muted">
                        {c.counts.flashcards} flashcards · {c.counts.quiz} quiz · {c.counts.mcq + c.counts.structured} past-paper
                      </span>
                    </span>
                    {c.number <= freeUpTo && <Badge tone="accent">Free</Badge>}
                  </Link>
                </li>
              ))}
            </ul>
          </Card>
        ))}

        <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
          <Card title="How to update content">
            <ol className="list-decimal space-y-2 pl-5 text-[0.8125rem] text-a-muted [&_code]:break-all [&_code]:text-a-fg">
              <li>
                Edit the files in <code>content/{subject.id}/grade-XX/chapter-YY/</code>: <code>Notes.md</code>, <code>Flashcards.md</code>, <code>Quiz.md</code> and{" "}
                <code>PastPaper_Questions.md</code>.
              </li>
              <li>Commit and push to GitHub. The next deploy rebuilds the content automatically.</li>
              <li>
                To add a subject, add its folder, an entry in <code>scripts/build-content.mjs</code> and a row in the <code>subjects</code> table.
              </li>
            </ol>
          </Card>
          {verify && (
            <Card title="Questions to check with a teacher" description="Found during the past-paper analysis">
              <details>
                <summary className="cursor-pointer text-[0.8125rem] font-medium text-a-accent-text">Show the list</summary>
                <div className="mt-3 max-h-[480px] overflow-auto text-[0.8125rem]" style={PROSE_VARS}>
                  <Markdown>{verify.replace(/^#\s.*\n/, "")}</Markdown>
                </div>
              </details>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
