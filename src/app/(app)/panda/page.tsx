import { redirect } from "next/navigation";

// AI Panda now opens from the floating button on every page; old links open it on the home page.
export default function PandaPage() {
  redirect("/home?panda=1");
}
