"use client";

import { motion } from "framer-motion";
import type { Candidate } from "@/lib/types";
import { cn } from "@/lib/utils";

export function CandidateMark({ c, size = 48 }: { c: Candidate; size?: number }) {
  const initials = c.name.split(" ").map((p) => p[0]).join("");
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-2xl font-semibold text-[#04201c]"
      style={{ width: size, height: size, fontSize: size * 0.36, background: `linear-gradient(135deg, hsl(${c.hue} 80% 65%), hsl(${(c.hue + 35) % 360} 75% 55%))` }}
    >
      {initials}
    </span>
  );
}

export function Card({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("rounded-3xl border border-line bg-panel", className)}>{children}</div>;
}

export function TallyBars({ candidates, counts, highlight = true }: { candidates: Candidate[]; counts: Map<string, number>; highlight?: boolean }) {
  const total = [...counts.values()].reduce((a, b) => a + b, 0) || 1;
  const max = Math.max(...counts.values());
  const sorted = [...candidates].sort((a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0));
  return (
    <ul className="space-y-4">
      {sorted.map((c, i) => {
        const n = counts.get(c.id) ?? 0;
        const lead = highlight && n === max && n > 0;
        return (
          <motion.li key={c.id} layout transition={{ type: "spring", stiffness: 300, damping: 30 }}>
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-3">
                <CandidateMark c={c} size={36} />
                <span>
                  <span className="block font-medium">{c.name}</span>
                  <span className="block text-xs text-muted">{c.tagline}</span>
                </span>
              </span>
              <span className={cn("hash text-sm tabular-nums", lead ? "text-teal" : "text-muted")}>
                {n} · {Math.round((n / total) * 100)}%
              </span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-panel-2">
              <motion.div
                className="h-full rounded-full"
                style={{ background: lead ? "var(--teal)" : `hsl(${c.hue} 50% 45%)` }}
                initial={{ width: 0 }}
                animate={{ width: `${(n / total) * 100}%` }}
                transition={{ duration: 1, delay: i * 0.08, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </motion.li>
        );
      })}
    </ul>
  );
}
