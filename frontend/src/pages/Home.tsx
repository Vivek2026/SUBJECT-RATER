import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowRight, Sparkles, Trophy } from "lucide-react";
import ResourceCard from "@/components/ResourceCard";
import { CriteriaBreakdown, ScoreNumber, VerdictBadge } from "@/components/Scores";
import { EmptyState, SkeletonCards } from "@/components/Page";
import { buttonVariants } from "@/components/ui/button";
import { RUBRIC } from "@/lib/format";
import { useResources, useStats, useSubjectNames } from "@/lib/queries";
import { cn } from "@/lib/utils";

const HERO_IMG =
  "https://images.unsplash.com/photo-1664854953181-b12e6dda8b7c?crop=entropy&cs=srgb&fm=jpg&q=70&w=1600";

const PIPELINE = [
  { step: "01", title: "Collect", body: "Starter catalog, your own links, or live web search by the AI." },
  { step: "02", title: "Evaluate", body: "Claude scores five rubric criteria 1-10 and writes a reason for each." },
  { step: "03", title: "Weight", body: "Scores are combined into one weighted overall score on the server." },
  { step: "04", title: "Rank", body: "Resources and organisations are ranked per subject on the leaderboard." },
];

export default function Home() {
  const stats = useStats();
  const top = useResources({ sort: "score" });
  const names = useSubjectNames();
  const rated = (top.isError ? [] : top.data ?? []).filter((r) => r.rating);
  const featured = rated[0];

  const statItems = [
    { label: "Resources", value: stats.data?.resources, id: "resources" },
    { label: "Organisations", value: stats.data?.organisations, id: "organisations" },
    { label: "Subjects", value: stats.data?.subjects, id: "subjects" },
    { label: "Avg AI score", value: stats.data?.avg_score?.toFixed(1), id: "avg-score" },
  ];

  return (
    <div>
      <section className="relative overflow-hidden border-b border-border">
        <img src={HERO_IMG} alt="" className="absolute inset-0 h-full w-full object-cover opacity-20" />
        <div className="absolute inset-0 bg-gradient-to-b from-[#090A0D]/85 to-[#090A0D]" />
        <div className="grid-bg absolute inset-0" />
        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-5 py-16 lg:grid-cols-12 lg:py-24">
          <motion.div className="lg:col-span-7" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <p className="mb-5 font-mono text-xs font-medium uppercase tracking-[0.18em] text-cyan-400">
              AI benchmark for engineering study resources
            </p>
            <h1 className="text-4xl font-bold leading-[1.05] text-white sm:text-5xl lg:text-6xl" data-testid="home-hero-title">
              Which course should you <span className="text-signal">actually</span> study from?
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-300">
              NPTEL, MIT OpenCourseWare, Stanford, Coursera, Khan Academy and more, rated by AI on depth, clarity,
              hands-on practice, freshness and accessibility. Every score comes with a reason.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/leaderboard" className={buttonVariants({ size: "lg" })} data-testid="home-cta-leaderboard">
                <Trophy /> See the leaderboard
              </Link>
              <Link to="/discover" className={buttonVariants({ size: "lg", variant: "outline" })} data-testid="home-cta-discover">
                <Sparkles /> Find new resources with AI
              </Link>
            </div>
            <dl className="mt-12 grid max-w-xl grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-4">
              {statItems.map((s) => (
                <div key={s.id} className="bg-[#0D1017] px-4 py-3">
                  <dt className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">{s.label}</dt>
                  <dd className="mt-1 font-mono text-2xl font-bold text-white" data-testid={`home-stat-${s.id}`}>
                    {s.value ?? "—"}
                  </dd>
                </div>
              ))}
            </dl>
          </motion.div>

          <motion.div
            className="lg:col-span-5"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.55, delay: 0.1 }}
          >
            <div className="rounded-xl border border-[#232834] bg-[#11141A]/90 shadow-2xl shadow-cyan-500/5 backdrop-blur" data-testid="home-featured-evaluation">
              <div className="flex items-center justify-between border-b border-border px-5 py-3">
                <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-cyan-400">Top-rated evaluation</span>
                <span className="flex gap-1.5">
                  <span className="size-2 rounded-full bg-slate-700" />
                  <span className="size-2 rounded-full bg-slate-700" />
                  <span className="size-2 rounded-full bg-signal" />
                </span>
              </div>
              {featured?.rating ? (
                <div className="p-5">
                  <div className="mb-4 flex items-start justify-between gap-4">
                    <div>
                      <Link to={`/resources/${featured.id}`} className="font-heading text-lg font-semibold text-white hover:text-signal" data-testid="home-featured-title">
                        {featured.title}
                      </Link>
                      <p className="text-sm text-slate-400">{featured.organisation} · {names[featured.subject]}</p>
                    </div>
                    <ScoreNumber score={featured.rating.overall} className="text-4xl" testId="home-featured-score" />
                  </div>
                  <div className="mb-4"><VerdictBadge verdict={featured.rating.verdict} /></div>
                  <div className="max-h-72 overflow-hidden [mask-image:linear-gradient(to_bottom,black_75%,transparent)]">
                    <CriteriaBreakdown criteria={featured.rating.criteria} idPrefix="home-featured" />
                  </div>
                </div>
              ) : (
                <div className="space-y-3 p-5">
                  {Array.from({ length: 5 }, (_, i) => (
                    <div key={i} className="h-10 animate-pulse rounded bg-white/5" />
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 font-mono text-xs uppercase tracking-[0.18em] text-cyan-400">Highest AI scores</p>
            <h2 className="text-3xl font-bold text-white">Top-rated resources right now</h2>
          </div>
          <Link to="/resources" className="inline-flex items-center gap-1 text-sm text-sky-400 hover:text-sky-300" data-testid="home-view-all-resources">
            View all resources <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {top.isPending ? (
            <SkeletonCards count={6} />
          ) : rated.length ? (
            rated.slice(1, 7).map((r, i) => (
              <ResourceCard key={r.id} resource={r} subjectName={names[r.subject]} rank={i + 2} index={i} />
            ))
          ) : (
            <div className="md:col-span-3">
              <EmptyState testId="home-top-empty" title="No ratings to show" body="Ratings appear here once resources are evaluated by the AI." />
            </div>
          )}
        </div>
      </section>

      <section className="border-y border-border bg-[#0B0D11]">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 py-16 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="mb-2 font-mono text-xs uppercase tracking-[0.18em] text-cyan-400">How the AI rates</p>
            <h2 className="text-3xl font-bold text-white">A five-criterion weighted rubric</h2>
            <p className="mt-4 text-slate-300">
              The model scores each criterion independently and has to justify it with concrete features of the
              resource. The overall score is computed on the server from the weights, so rankings stay consistent.
            </p>
            <ol className="mt-8 grid gap-4 sm:grid-cols-2">
              {PIPELINE.map((p) => (
                <li key={p.step} className="rounded-lg border border-border bg-card p-4" data-testid={`pipeline-step-${p.step}`}>
                  <span className="font-mono text-xs text-signal">{p.step}</span>
                  <p className="mt-1 font-heading font-semibold text-white">{p.title}</p>
                  <p className="mt-1 text-sm text-slate-400">{p.body}</p>
                </li>
              ))}
            </ol>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <ul className="divide-y divide-border rounded-lg border border-border bg-card">
              {RUBRIC.map((c) => (
                <li key={c.key} className="flex items-center gap-5 px-5 py-4" data-testid={`rubric-${c.key}`}>
                  <span className={cn("w-14 font-mono text-2xl font-bold", c.weight >= 25 ? "text-signal" : "text-slate-300")}>
                    {c.weight}%
                  </span>
                  <div>
                    <p className="font-heading font-semibold text-white">{c.label}</p>
                    <p className="text-sm text-slate-400">{c.hint}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}
