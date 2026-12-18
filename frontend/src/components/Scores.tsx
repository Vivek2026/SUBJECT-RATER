import { motion } from "motion/react";
import type { CriterionScore } from "@/lib/types";
import { barTone, scoreTone, verdictClass } from "@/lib/format";
import { cn } from "@/lib/utils";

export function ScoreNumber({ score, className, testId }: { score: number; className?: string; testId?: string }) {
  return (
    <span data-testid={testId} className={cn("font-mono font-bold tabular-nums", scoreTone(score), className)}>
      {score.toFixed(1)}
    </span>
  );
}

export function VerdictBadge({ verdict, testId }: { verdict: string; testId?: string }) {
  return (
    <span
      data-testid={testId ?? "ai-reasoning-verdict-badge"}
      className={cn(
        "inline-flex items-center rounded-sm border px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.14em]",
        verdictClass(verdict),
      )}
    >
      {verdict}
    </span>
  );
}

export function ScoreBar({ score, delay = 0, thin = false }: { score: number; delay?: number; thin?: boolean }) {
  return (
    <div
      role="meter"
      aria-valuenow={score}
      aria-valuemin={0}
      aria-valuemax={10}
      className={cn("w-full overflow-hidden rounded-full bg-white/5", thin ? "h-1" : "h-1.5")}
    >
      <motion.div
        className={cn("h-full rounded-full", barTone(score))}
        initial={{ width: 0 }}
        animate={{ width: `${score * 10}%` }}
        transition={{ duration: 0.6, ease: "easeOut", delay }}
      />
    </div>
  );
}

export function MiniCriteria({ criteria, idPrefix }: { criteria: CriterionScore[]; idPrefix: string }) {
  return (
    <div className="grid grid-cols-5 gap-2">
      {criteria.map((c, i) => (
        <div key={c.key} data-testid={`${idPrefix}-criterion-${c.key}`} title={`${c.label}: ${c.score}/10`}>
          <div className="mb-1 flex items-baseline justify-between gap-1">
            <span className="truncate font-mono text-[9px] uppercase tracking-wider text-muted-foreground">
              {c.label.split(" ").pop()}
            </span>
            <span className="font-mono text-[10px] text-slate-300">{c.score.toFixed(0)}</span>
          </div>
          <ScoreBar score={c.score} delay={i * 0.05} thin />
        </div>
      ))}
    </div>
  );
}

export function CriteriaBreakdown({ criteria, idPrefix = "criterion" }: { criteria: CriterionScore[]; idPrefix?: string }) {
  return (
    <ol className="divide-y divide-border">
      {criteria.map((c, i) => (
        <li key={c.key} className="py-4 first:pt-0 last:pb-0" data-testid={`${idPrefix}-score-bar-${c.key}`}>
          <div className="mb-2 flex items-baseline justify-between gap-4">
            <div className="flex items-baseline gap-3">
              <span className="font-mono text-xs text-muted-foreground">0{i + 1}</span>
              <span className="font-heading text-[15px] font-medium text-white">{c.label}</span>
              <span className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                w {Math.round(c.weight * 100)}%
              </span>
            </div>
            <span className="font-mono text-sm">
              <ScoreNumber score={c.score} className="text-base" />
              <span className="text-muted-foreground">/10</span>
            </span>
          </div>
          <ScoreBar score={c.score} delay={i * 0.08} />
          <p className="mt-2 text-sm leading-relaxed text-slate-300" data-testid={`${idPrefix}-reason-${c.key}`}>
            {c.reason}
          </p>
        </li>
      ))}
    </ol>
  );
}
