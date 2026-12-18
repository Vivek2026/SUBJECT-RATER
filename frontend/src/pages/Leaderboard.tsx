import { Link, useSearchParams } from "react-router-dom";
import { motion } from "motion/react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Crown } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/Page";
import { ScoreNumber, VerdictBadge } from "@/components/Scores";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { RUBRIC, scoreTone } from "@/lib/format";
import { useLeaderboard, useSubjects, useSubjectNames } from "@/lib/queries";
import { cn } from "@/lib/utils";

export default function Leaderboard() {
  const [params, setParams] = useSearchParams();
  const subject = params.get("subject") ?? undefined;
  const { data: subjects } = useSubjects();
  const names = useSubjectNames();
  const board = useLeaderboard(subject);
  const ranked = board.isError ? [] : board.data?.ranked ?? [];
  const orgs = board.isError ? [] : board.data?.organisations ?? [];
  const chartData = orgs.slice(0, 8).map((o) => ({ name: o.organisation, score: o.avg_score }));

  const pick = (slug?: string) => setParams(slug ? { subject: slug } : {}, { replace: true });
  const tabs = [{ slug: undefined as string | undefined, name: "All subjects" }, ...(subjects ?? []).map((s) => ({ slug: s.slug as string | undefined, name: s.name }))];

  return (
    <div className="mx-auto max-w-7xl px-5 py-14">
      <PageHeader label="Leaderboard" title="Ranked by AI, explained by AI" testId="leaderboard-page-title">
        Resources ranked by their weighted AI score, and organisations ranked by the average of their resources.
      </PageHeader>

      <div className="-mx-5 mb-8 overflow-x-auto px-5">
        <div className="flex w-max gap-2" role="tablist">
          {tabs.map((t) => {
            const active = t.slug === subject;
            return (
              <button
                key={t.slug ?? "all"}
                role="tab"
                aria-selected={active}
                onClick={() => pick(t.slug)}
                data-testid={`leaderboard-tab-${t.slug ?? "all"}`}
                className={cn(
                  "rounded-md border px-3.5 py-1.5 text-sm transition-[background-color,border-color,color] duration-150",
                  active ? "border-cyan-400/50 bg-cyan-400/10 text-white" : "border-border text-slate-400 hover:border-slate-600 hover:text-white",
                )}
              >
                {t.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <section className="lg:col-span-8">
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            <Table data-testid="leaderboard-table">
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-12 font-mono text-[10px] uppercase tracking-widest">Rank</TableHead>
                  <TableHead className="font-mono text-[10px] uppercase tracking-widest">Resource</TableHead>
                  {RUBRIC.map((c) => (
                    <TableHead key={c.key} className="hidden text-center font-mono text-[10px] uppercase tracking-widest md:table-cell" title={c.label}>
                      {c.label.split(" ").pop()}
                    </TableHead>
                  ))}
                  <TableHead className="hidden text-center font-mono text-[10px] uppercase tracking-widest sm:table-cell">Learners</TableHead>
                  <TableHead className="text-right font-mono text-[10px] uppercase tracking-widest">AI score</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {board.isPending ? (
                  Array.from({ length: 6 }, (_, i) => (
                    <TableRow key={i}><TableCell colSpan={9}><div className="h-8 animate-pulse rounded bg-white/5" /></TableCell></TableRow>
                  ))
                ) : ranked.length === 0 ? (
                  <TableRow><TableCell colSpan={9}>
                    <EmptyState testId="leaderboard-empty" title="No rated resources here yet" body="Add a resource or run AI discovery for this subject to start the ranking." />
                  </TableCell></TableRow>
                ) : (
                  ranked.map((r, i) => (
                    <motion.tr
                      key={r.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: Math.min(i, 12) * 0.03 }}
                      className={cn("border-b border-border transition-colors hover:bg-white/[0.03]", i === 0 && "bg-[#221C0E]/50")}
                      data-testid={`leaderboard-rank-row-${i + 1}`}
                    >
                      <TableCell className={cn("font-mono text-lg font-bold", i < 3 ? "text-gold" : "text-slate-500")}>
                        {i === 0 ? <Crown className="size-5 text-gold" aria-label="1" /> : i + 1}
                      </TableCell>
                      <TableCell className="max-w-[280px] whitespace-normal">
                        <Link to={`/resources/${r.id}`} className="font-medium text-white hover:text-signal" data-testid={`leaderboard-resource-link-${r.id}`}>
                          {r.title}
                        </Link>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                          <span>{r.organisation}</span>
                          {!subject && <span className="text-slate-600">· {names[r.subject]}</span>}
                        </div>
                        {i < 3 && r.rating && <div className="mt-1.5"><VerdictBadge verdict={r.rating.verdict} testId={`leaderboard-verdict-${i + 1}`} /></div>}
                      </TableCell>
                      {r.rating?.criteria.map((c) => (
                        <TableCell key={c.key} className={cn("hidden text-center font-mono text-sm md:table-cell", scoreTone(c.score))} title={c.reason}>
                          {c.score.toFixed(0)}
                        </TableCell>
                      ))}
                      <TableCell className="hidden text-center font-mono text-sm sm:table-cell" data-testid={`leaderboard-learner-${i + 1}`}>
                        {r.learner_avg !== null ? (
                          <span className="text-gold" title={`${r.learner_count} review${r.learner_count > 1 ? "s" : ""}`}>
                            ★ {r.learner_avg.toFixed(1)} <span className="text-[10px] text-slate-500">({r.learner_count})</span>
                          </span>
                        ) : (
                          <span className="text-slate-600">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {r.rating && <ScoreNumber score={r.rating.overall} className="text-xl" testId={`leaderboard-score-${i + 1}`} />}
                      </TableCell>
                    </motion.tr>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          <p className="mt-3 font-mono text-[11px] text-slate-500">Hover a criterion score to read the AI's reason.</p>
        </section>

        <aside className="space-y-6 lg:col-span-4">
          <div className="rounded-xl border border-border bg-card p-5" data-testid="org-standings">
            <p className="mb-4 font-mono text-xs uppercase tracking-[0.18em] text-cyan-400">Organisation standings</p>
            {chartData.length > 0 && (
              <div className="mb-4 h-48" data-testid="org-standings-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} layout="vertical" margin={{ left: 0, right: 8 }}>
                    <XAxis type="number" domain={[0, 10]} hide />
                    <YAxis type="category" dataKey="name" width={110} tick={{ fill: "#94A3B8", fontSize: 10 }} tickFormatter={(v: string) => (v.length > 16 ? `${v.slice(0, 15)}…` : v)} />
                    <Tooltip
                      cursor={{ fill: "rgba(255,255,255,0.03)" }}
                      contentStyle={{ background: "#11141A", border: "1px solid #232834", borderRadius: 6, fontSize: 12 }}
                      formatter={(value: number) => [value.toFixed(2), "avg score"]}
                    />
                    <Bar dataKey="score" fill="#00E5FF" radius={[0, 3, 3, 0]} barSize={10} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
            <ol className="divide-y divide-border">
              {orgs.map((o, i) => (
                <li key={o.organisation} className="py-3" data-testid={`org-standing-${i + 1}`}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="flex items-baseline gap-2">
                      <span className={cn("font-mono text-xs", i < 3 ? "text-gold" : "text-slate-500")}>{i + 1}</span>
                      <span className="font-medium text-white">{o.organisation}</span>
                    </span>
                    <ScoreNumber score={o.avg_score} className="text-sm" />
                  </div>
                  <p className="mt-1 pl-5 text-xs text-slate-400">
                    {o.resource_count} rated · strongest in <span className="text-slate-200">{o.strongest_criterion}</span>
                  </p>
                  <Link to={`/resources/${o.best_resource_id}`} className="mt-0.5 block truncate pl-5 text-xs text-sky-400 hover:text-sky-300">
                    Best: {o.best_resource_title}
                  </Link>
                </li>
              ))}
              {!board.isPending && orgs.length === 0 && <li className="py-3 text-sm text-slate-400">No organisations ranked yet.</li>}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}
