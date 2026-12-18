import type { ReactNode } from "react";

import type { Tone } from "../../lib/status";

/** A status pill: a dot plus the word, never colour alone (WCAG 1.4.1). Tones come from lib/status.ts. */
export default function Badge({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`badge badge--${tone}`}>{children}</span>;
}
