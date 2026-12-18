import type { ReactNode } from "react";
import { withMarker } from "@/components/ArabicText";

/** Text from the Tamil notes, with "➜" drawn as the site's arrow icon. */
export const tx = (text: string): ReactNode => withMarker(text) ?? text;
