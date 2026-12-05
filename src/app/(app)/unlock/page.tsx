import { redirect } from "next/navigation";

// Unlocking is now StudyBuddy Premium.
export default function UnlockPage() {
  redirect("/premium");
}
