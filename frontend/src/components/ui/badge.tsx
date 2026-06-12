import * as React from "react";

import { cn } from "@/lib/utils";

type BadgeTone = "gold" | "cyan" | "green" | "rose" | "muted";

const tones: Record<BadgeTone, string> = {
  gold: "border-gold-400/40 bg-gold-500/14 text-gold-400",
  cyan: "border-signal-cyan/40 bg-signal-cyan/12 text-signal-cyan",
  green: "border-signal-lime/40 bg-signal-lime/12 text-signal-lime",
  rose: "border-signal-rose/40 bg-signal-rose/12 text-signal-rose",
  muted: "border-white/12 bg-white/8 text-white/68"
};

export function Badge({
  className,
  tone = "muted",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold",
        tones[tone],
        className
      )}
      {...props}
    />
  );
}
