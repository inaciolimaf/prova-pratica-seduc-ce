import type { ReactNode } from "react";
import { Callout, type CalloutTone } from "./Callout";

/** A note for a caution (amber), a risk (red) or a next step (green). Same box as `Callout`: a border, a tint, an icon. */
export function Note({ tone = "amber", children }: { tone?: CalloutTone; children: ReactNode }) {
  return <Callout tone={tone}>{children}</Callout>;
}
