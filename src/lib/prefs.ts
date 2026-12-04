import "server-only";
import { cookies } from "next/headers";
import { subjectsFor, type SubjectSummary } from "./catalog";
import { DEFAULT_PATHWAY, MEDIUM_COOKIE, PATHWAY_COOKIE, mediumFromCode } from "./config";

/** The medium the student picked on the start screen (remembered in a cookie), or null. */
export async function getMedium() {
  const store = await cookies();
  return mediumFromCode(store.get(MEDIUM_COOKIE)?.value);
}

/** O/L subjects in the chosen medium (every medium if none chosen yet). */
export async function studySubjects(): Promise<SubjectSummary[]> {
  const medium = await getMedium();
  return subjectsFor({ education_level: "O/L", medium: medium?.name });
}

/** Where "study" goes: the student's subject, or the subject list when there's more than one. */
export async function studyHref() {
  const medium = await getMedium();
  if (!medium) return "/";
  const subjects = await studySubjects();
  return subjects.length === 1 ? `/subjects/${subjects[0].id}` : "/subjects";
}

/** The Mathematics pathway the student picked (Foundation by default), checked against the subject's pathways. */
export async function getPathway(subject: Pick<SubjectSummary, "pathways">) {
  const ids = subject.pathways?.map((p) => p.id) ?? [];
  if (!ids.length) return null;
  const store = await cookies();
  const saved = store.get(PATHWAY_COOKIE)?.value;
  const id = saved && ids.includes(saved) ? saved : ids.includes(DEFAULT_PATHWAY) ? DEFAULT_PATHWAY : ids[0];
  return subject.pathways!.find((p) => p.id === id)!;
}
