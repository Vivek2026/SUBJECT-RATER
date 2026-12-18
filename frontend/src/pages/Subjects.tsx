import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { EmptyState, PageHeader, SkeletonCards } from "@/components/Page";
import { ScoreNumber } from "@/components/Scores";
import { useSubjects } from "@/lib/queries";
import { cn } from "@/lib/utils";

export default function Subjects() {
  const { data, isPending, isError } = useSubjects();
  const subjects = isError ? [] : data ?? [];

  return (
    <div className="mx-auto max-w-7xl px-5 py-14">
      <PageHeader label="Engineering subjects" title="Pick a subject, see who teaches it best" testId="subjects-page-title">
        Each subject shows how many resources are in the catalog, the average AI score and the current top pick.
      </PageHeader>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-12">
        {isPending ? (
          <SkeletonCards count={6} />
        ) : subjects.length === 0 ? (
          <div className="lg:col-span-12">
            <EmptyState testId="subjects-empty" title="Subjects unavailable" body="The catalog could not be loaded right now." />
          </div>
        ) : (
          subjects.map((s, i) => (
            <motion.div
              key={s.slug}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: i * 0.04 }}
              className={cn(
                "flex flex-col rounded-lg border border-[#232834] bg-card p-6 transition-[border-color] duration-200 hover:border-cyan-500/40",
                i % 4 === 0 || i % 4 === 3 ? "lg:col-span-7" : "lg:col-span-5",
              )}
              data-testid={`subject-card-${s.slug}`}
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{s.branch}</p>
                  <h2 className="mt-1 text-2xl font-bold text-white">{s.name}</h2>
                </div>
                <div className="text-right">
                  {s.avg_score !== null ? (
                    <ScoreNumber score={s.avg_score} className="text-3xl" testId={`subject-avg-score-${s.slug}`} />
                  ) : (
                    <span className="font-mono text-sm text-muted-foreground">—</span>
                  )}
                  <p className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground">avg score</p>
                </div>
              </div>
              <p className="mt-3 text-sm text-slate-400">{s.description}</p>
              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-border pt-4 text-sm">
                <span className="font-mono text-slate-300" data-testid={`subject-count-${s.slug}`}>
                  {s.resource_count} resources · {s.rated_count} rated
                </span>
                {s.top_resource_title && (
                  <span className="text-slate-400">
                    Top: <Link to={`/resources/${s.top_resource_id}`} className="text-white hover:text-signal" data-testid={`subject-top-link-${s.slug}`}>{s.top_resource_title}</Link>
                    <span className="text-slate-500"> · {s.top_organisation}</span>
                  </span>
                )}
              </div>
              <div className="mt-auto flex gap-4 pt-5 text-sm">
                <Link to={`/leaderboard?subject=${s.slug}`} className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300" data-testid={`subject-leaderboard-link-${s.slug}`}>
                  Ranking <ArrowUpRight className="size-3.5" />
                </Link>
                <Link to={`/resources?subject=${s.slug}`} className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300" data-testid={`subject-resources-link-${s.slug}`}>
                  All resources <ArrowUpRight className="size-3.5" />
                </Link>
                <Link to={`/discover?subject=${s.slug}`} className="inline-flex items-center gap-1 text-sky-400 hover:text-sky-300" data-testid={`subject-discover-link-${s.slug}`}>
                  Find more with AI <ArrowUpRight className="size-3.5" />
                </Link>
              </div>
            </motion.div>
          ))
        )}
      </div>
    </div>
  );
}
