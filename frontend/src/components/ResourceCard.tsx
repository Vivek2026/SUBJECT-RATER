import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { toast } from "sonner";
import { ExternalLink, Loader2, Sparkles, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import CompareToggle from "@/components/CompareToggle";
import { MiniCriteria, ScoreNumber, VerdictBadge } from "@/components/Scores";
import { errorMessage, TYPE_LABELS } from "@/lib/format";
import { useRateResource } from "@/lib/queries";
import type { Resource } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Props {
  resource: Resource;
  subjectName?: string;
  rank?: number;
  index?: number;
}

export default function ResourceCard({ resource: r, subjectName, rank, index = 0 }: Props) {
  const rate = useRateResource();
  const onRate = () =>
    rate.mutate(r.id, {
      onSuccess: (res) => toast.success(`Rated ${res.rating?.overall.toFixed(1)} / 10`),
      onError: (e) => toast.error(errorMessage(e)),
    });

  return (
    <motion.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: Math.min(index, 10) * 0.04 }}
      data-testid={`resource-card-${r.id}`}
      className="group relative flex flex-col gap-4 rounded-lg border border-[#232834] bg-card p-5 transition-[border-color,transform] duration-200 hover:-translate-y-0.5 hover:border-cyan-500/40"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center gap-2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            {rank !== undefined && (
              <span className={cn("font-bold", rank <= 3 ? "text-gold" : "text-slate-400")}>#{rank}</span>
            )}
            <span>{TYPE_LABELS[r.type]}</span>
            {subjectName && <span className="text-slate-500">/ {subjectName}</span>}
            {r.source === "ai_discovery" && (
              <span className="rounded-sm bg-cyan-400/10 px-1.5 py-0.5 text-cyan-300">AI found</span>
            )}
          </div>
          <Link
            to={`/resources/${r.id}`}
            data-testid={`resource-card-title-${r.id}`}
            className="font-heading text-lg font-semibold leading-snug text-white transition-colors duration-150 hover:text-signal"
          >
            {r.title}
          </Link>
          <p className="mt-1 text-sm text-slate-400" data-testid={`resource-card-org-${r.id}`}>{r.organisation}</p>
        </div>
        <div className="shrink-0 text-right">
          {r.rating ? (
            <>
              <ScoreNumber score={r.rating.overall} className="text-3xl" testId={`resource-card-score-${r.id}`} />
              <div className="font-mono text-[10px] text-muted-foreground">AI / 10</div>
            </>
          ) : (
            <span className="font-mono text-xs text-muted-foreground" data-testid={`resource-card-unrated-${r.id}`}>
              not rated
            </span>
          )}
          {r.learner_avg !== null && (
            <div className="mt-1 inline-flex items-center gap-1 font-mono text-[11px] text-gold" data-testid={`resource-card-learner-${r.id}`}
              title={`${r.learner_count} learner review${r.learner_count > 1 ? "s" : ""}`}>
              <Star className="size-3 fill-gold" aria-hidden="true" /> {r.learner_avg.toFixed(1)}
              <span className="text-slate-500">({r.learner_count})</span>
            </div>
          )}
        </div>
      </div>

      {r.rating ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <VerdictBadge verdict={r.rating.verdict} testId={`resource-card-verdict-${r.id}`} />
            <span className="font-mono text-[10px] uppercase tracking-widest text-slate-500">{r.rating.level}</span>
          </div>
          <p className="line-clamp-2 text-sm leading-relaxed text-slate-300">{r.rating.summary}</p>
          <MiniCriteria criteria={r.rating.criteria} idPrefix={`resource-card-${r.id}`} />
        </>
      ) : (
        <div className="flex items-center justify-between gap-3 rounded-md border border-dashed border-[#272E3D] p-3">
          <p className="text-sm text-slate-400">{r.description || "No AI evaluation yet."}</p>
          <Button size="sm" onClick={onRate} disabled={rate.isPending} data-testid={`resource-card-rate-button-${r.id}`}>
            {rate.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />}
            {rate.isPending ? "Rating…" : "Rate with AI"}
          </Button>
        </div>
      )}

      <div className="mt-auto flex items-center justify-between gap-3">
        <a
          href={r.url}
          target="_blank"
          rel="noreferrer"
          data-testid={`resource-card-link-${r.id}`}
          className="inline-flex min-w-0 items-center gap-1.5 truncate font-mono text-[11px] text-sky-400 transition-colors duration-150 hover:text-sky-300"
        >
          <ExternalLink className="size-3 shrink-0" aria-hidden="true" /> <span className="truncate">{new URL(r.url).hostname}</span>
        </a>
        <CompareToggle id={r.id} testId={`resource-card-compare-toggle-${r.id}`} />
      </div>
    </motion.article>
  );
}
