import NextLink from "next/link";
import type { ComponentProps } from "react";

/**
 * next/link without automatic prefetching. Every page reads the student's session, so each prefetch is a
 * full server request (a Vercel function call plus database reads). A page with 15 links would make 15 of
 * them before the student taps anything. Pages still open quickly: the loading screen shows straight away.
 * Pass prefetch={true} for a link that is almost always the next tap.
 */
export default function Link({ prefetch = false, ...props }: ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={prefetch} {...props} />;
}
