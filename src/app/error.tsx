"use client";

import { useEffect, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "@/components/ui/Link";
import { Panda } from "@/components/ui/Panda";

/** Shown when a page couldn't load (for example the database was busy for a moment). One tap tries again. */
export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();
  const [pending, start] = useTransition();

  useEffect(() => {
    console.error(error);
  }, [error]);

  const retry = () =>
    start(() => {
      router.refresh();
      reset();
    });

  return (
    <div className="min-h-dvh grid place-items-center p-6 text-center">
      <div>
        <Panda size={96} mood="think" className="mx-auto" />
        <h1 className="display text-3xl font-bold mt-5">Just a moment</h1>
        <p className="text-muted mt-2 max-w-sm mx-auto">This page didn&apos;t load. Lots of students are studying right now. Please try again.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button type="button" onClick={retry} disabled={pending} className="btn btn-gold">
            {pending ? "Trying…" : "Try again"}
          </button>
          <Link href="/home" className="btn btn-ghost">
            Go to home
          </Link>
        </div>
      </div>
    </div>
  );
}
