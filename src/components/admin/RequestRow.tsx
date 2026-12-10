import Link from "@/components/ui/Link";
import { MessageCircle } from "lucide-react";
import { getSubject } from "@/lib/catalog";
import { DismissRequest } from "./DismissRequest";
import { UnlockToggle } from "./UnlockToggle";
import { Avatar, Badge, relativeTime, shortDate } from "./ui";

export type RequestItem = {
  id: number;
  user_id: string;
  subject_id: string;
  phone: string | null;
  message: string;
  status: string;
  created_at: string;
  student: { id: string; display_name: string; student_code: string; avatar_url: string | null; grade: number } | null;
};

const wa = (phone: string) => `https://wa.me/${phone.replace(/[^\d]/g, "").replace(/^0/, "94")}`;

export function RequestRow({ r }: { r: RequestItem }) {
  const subject = getSubject(r.subject_id);
  const subjectName = subject ? `${subject.name} (${subject.medium})` : r.subject_id;
  return (
    <li className="grid gap-3 px-4 py-4 sm:px-5 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto] md:items-center md:gap-5">
      <Link href={`/admin/students/${r.user_id}`} className="group flex min-w-0 items-start gap-3">
        <Avatar name={r.student?.display_name ?? "?"} url={r.student?.avatar_url} size={36} />
        <span className="min-w-0">
          <span className="flex flex-wrap items-center gap-x-2">
            <span className="truncate text-sm font-medium text-a-fg group-hover:underline">{r.student?.display_name ?? "Unknown student"}</span>
            <span className="font-mono text-xs text-a-muted">{r.student?.student_code}</span>
          </span>
          <span className="block text-xs text-a-muted">
            {r.student ? (r.student.grade >= 12 ? "A/L" : "O/L") : "–"} · <span title={shortDate(r.created_at, true)}>{relativeTime(r.created_at)}</span>
          </span>
          {r.message && <span className="mt-1.5 block break-words text-[0.8125rem] text-a-muted">“{r.message}”</span>}
        </span>
      </Link>

      <div className="flex flex-wrap items-center gap-2 pl-12 md:pl-0">
        <Badge>{subjectName}</Badge>
        {r.phone && (
          <a href={wa(r.phone)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-a-muted hover:text-a-fg" title="Open in WhatsApp">
            <MessageCircle size={13} /> {r.phone}
          </a>
        )}
      </div>

      <div className="flex items-center gap-1.5 pl-12 md:justify-end md:pl-0">
        {r.status === "pending" ? (
          <>
            <DismissRequest id={r.id} />
            <UnlockToggle userId={r.user_id} subjectId={r.subject_id} unlocked={false} subjectName={subjectName} />
          </>
        ) : (
          <Badge tone={r.status === "done" ? "success" : "neutral"}>{r.status === "done" ? "Unlocked" : "Dismissed"}</Badge>
        )}
      </div>
    </li>
  );
}
