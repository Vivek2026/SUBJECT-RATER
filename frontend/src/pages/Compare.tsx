import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "motion/react";
import { toast } from "sonner";
import { Crown, ExternalLink, Loader2, Plus, Sparkles, Star, X } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/Page";
import { ScoreNumber, VerdictBadge } from "@/components/Scores";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { compareStore, COMPARE_MAX, useCompareIds } from "@/lib/compare";
import { errorMessage, RUBRIC, TYPE_LABELS } from "@/lib/format";
import { useCompare, useResources, useSubjects, useSubjectNames } from "@/lib/queries";
import type { CompareResult, LearnerLevel, Resource } from "@/lib/types";
import { cn } from "@/lib/utils";

const LEVELS: LearnerLevel[] = ["Beginner", "Intermediate", "Advanced"];

function useInitialIdsFromUrl() {
  const [params, setParams] = useSearchParams();
  const fromUrl = params.get("ids");
  useEffect(() => {
    if (!fromUrl) return;
    compareStore.set(fromUrl.split(",").filter(Boolean));
    setParams({}, { replace: true });
  }, [fromUrl, setParams]);
}

function AddSlot({ all, selected }: { all: Resource[]; selected: string[] }) {
  const { data: subjects } = useSubjects();
  const options = all.filter((r) => !selected.includes(r.id));
  return (
    <div className="flex min-h-48 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-[#272E3D] p-5 text-center" data-testid={`compare-add-slot-${selected.length}`}>
      <Plus className="size-5 text-slate-500" aria-hidden="true" />
      <p className="text-sm text-slate-400">Add a resource</p>
      <Select value="" onValueChange={(v: string) => v && compareStore.toggle(v)}>
        <SelectTrigger className="w-full max-w-64" data-testid={`compare-add-select-${selected.length}`}>
          <SelectValue>{() => "Choose from catalog"}</SelectValue>
        </SelectTrigger>
        <SelectContent className="max-h-80">
          {(subjects ?? []).map((s) => {
            const items = options.filter((r) => r.subject === s.slug);
            if (!items.length) return null;
            return (
              <SelectGroup key={s.slug}>
                <SelectLabel>{s.name}</SelectLabel>
                {items.map((r) => (
                  <SelectItem key={r.id} value={r.id} data-testid={`compare-option-${r.id}`}>
                    {r.title} · {r.organisation}
                  </SelectItem>
                ))}
              </SelectGroup>
            );
          })}
        </SelectContent>
      </Select>
    </div>
  );
}

function bestIndexes(values: (number | null)[]): Set<number> {
  const nums = values.filter((v): v is number => v !== null);
  if (nums.length < 2) return new Set();
  const max = Math.max(...nums);
  if (nums.every((v) => v === max)) return new Set();
  return new Set(values.flatMap((v, i) => (v === max ? [i] : [])));
}

function ScoreRow({ label, values, render, testId }: {
  label: string;
  values: (number | null)[];
  render: (v: number) => React.ReactNode;
  testId: string;
}) {
  const best = bestIndexes(values);
  return (
    <tr className="border-b border-border" data-testid={testId}>
      <th scope="row" className="py-3 pr-4 text-left font-mono text-[11px] font-normal uppercase tracking-widest text-slate-400">{label}</th>
      {values.map((v, i) => (
        <td key={i} className={cn("px-3 py-3 text-center font-mono", best.has(i) ? "bg-amber-500/[0.07] text-gold" : "text-slate-200")}>
          {v === null ? <span className="text-slate-600">—</span> : render(v)}
        </td>
      ))}
    </tr>
  );
}

export default function Compare() {
  useInitialIdsFromUrl();
  const ids = useCompareIds();
  const list = useResources({});
  const names = useSubjectNames();
  const all = list.isError ? [] : list.data ?? [];
  const selected = ids.map((id) => all.find((r) => r.id === id)).filter((r): r is Resource => !!r);
  const [goal, setGoal] = useState("");
  const [level, setLevel] = useState<LearnerLevel>("Beginner");
  const compare = useCompare();
  const [result, setResult] = useState<{ key: string; data: CompareResult } | null>(null);
  const key = selected.map((r) => r.id).join(",");
  const verdict = result && result.key === key ? result.data : null;
  const mixedSubjects = new Set(selected.map((r) => r.subject)).size > 1;

  const run = () =>
    compare.mutate(
      { resource_ids: selected.map((r) => r.id), goal, level },
      {
        onSuccess: (data) => setResult({ key, data }),
        onError: (e) => toast.error(errorMessage(e)),
      },
    );

  return (
    <div className="mx-auto max-w-7xl px-5 py-14">
      <PageHeader label="Side-by-side compare" title="Which one should you study?" testId="compare-page-title">
        Put up to {COMPARE_MAX} resources next to each other. Best score in each row is highlighted, and the AI picks
        one for your level and goal and explains why.
      </PageHeader>

      {list.isPending ? (
        <div className="h-64 animate-pulse rounded-lg border border-border bg-card" data-testid="loading-skeleton" />
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-3">
            {selected.map((r, i) => {
              const isWinner = verdict?.winner_id === r.id;
              return (
                <motion.div
                  key={r.id}
                  layout
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    "relative flex flex-col rounded-lg border bg-card p-5 transition-[border-color,box-shadow] duration-300",
                    isWinner ? "border-amber-400/60 shadow-lg shadow-amber-500/10" : "border-[#232834]",
                  )}
                  data-testid={`compare-slot-${i}`}
                >
                  {isWinner && (
                    <span className="absolute -top-3 left-5 inline-flex items-center gap-1 rounded-sm bg-gold px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest text-[#1E1303]" data-testid="compare-winner-badge">
                      <Crown className="size-3" /> AI pick
                    </span>
                  )}
                  <button onClick={() => compareStore.remove(r.id)} aria-label={`Remove ${r.title}`} data-testid={`compare-remove-${i}`}
                    className="absolute top-3 right-3 rounded p-1 text-slate-500 transition-colors hover:bg-white/5 hover:text-white">
                    <X className="size-4" />
                  </button>
                  <p className="pr-6 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                    {names[r.subject]} · {TYPE_LABELS[r.type]}
                  </p>
                  <Link to={`/resources/${r.id}`} className="mt-1 pr-6 font-heading text-lg font-semibold leading-snug text-white hover:text-signal" data-testid={`compare-slot-title-${i}`}>
                    {r.title}
                  </Link>
                  <p className="text-sm text-slate-400">{r.organisation}</p>
                  <div className="mt-4 flex items-end justify-between gap-3">
                    {r.rating ? <VerdictBadge verdict={r.rating.verdict} testId={`compare-slot-verdict-${i}`} /> : <span className="font-mono text-xs text-slate-500">not rated</span>}
                    {r.rating && <ScoreNumber score={r.rating.overall} className="text-4xl leading-none" testId={`compare-slot-score-${i}`} />}
                  </div>
                  <a href={r.url} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-1 font-mono text-[11px] text-sky-400 hover:text-sky-300">
                    <ExternalLink className="size-3" /> {new URL(r.url).hostname}
                  </a>
                </motion.div>
              );
            })}
            {selected.length < COMPARE_MAX && <AddSlot all={all} selected={selected.map((r) => r.id)} />}
          </div>

          {selected.length < 2 ? (
            <div className="mt-8">
              <EmptyState
                testId="compare-need-more"
                title={selected.length ? "Add one more to compare" : "Pick resources to compare"}
                body="Use the picker above, or press Compare on any resource card or detail page."
                action={<Link to="/resources" className="text-sm text-sky-400 hover:text-sky-300" data-testid="compare-browse-link">Browse resources</Link>}
              />
            </div>
          ) : (
            <>
              <div className="mt-8 overflow-x-auto rounded-xl border border-border bg-card p-5">
                <table className="w-full min-w-[560px] table-fixed text-sm" data-testid="compare-table">
                  <colgroup>
                    <col className="w-44" />
                    {selected.map((r) => <col key={r.id} />)}
                  </colgroup>
                  <tbody>
                    <ScoreRow label="AI overall" testId="compare-row-overall" values={selected.map((r) => r.rating?.overall ?? null)}
                      render={(v) => <span className="text-lg font-bold">{v.toFixed(1)}</span>} />
                    {RUBRIC.map((c) => (
                      <ScoreRow key={c.key} label={c.label} testId={`compare-row-${c.key}`}
                        values={selected.map((r) => r.rating?.criteria.find((x) => x.key === c.key)?.score ?? null)}
                        render={(v) => `${v.toFixed(0)}/10`} />
                    ))}
                    <ScoreRow label="Learners" testId="compare-row-learners" values={selected.map((r) => r.learner_avg)}
                      render={(v) => <span className="inline-flex items-center gap-1"><Star className="size-3 fill-current" />{v.toFixed(1)}</span>} />
                    <tr data-testid="compare-row-level">
                      <th scope="row" className="py-3 pr-4 text-left font-mono text-[11px] font-normal uppercase tracking-widest text-slate-400">Suits level</th>
                      {selected.map((r) => <td key={r.id} className="px-3 py-3 text-center text-slate-300">{r.rating?.level ?? "—"}</td>)}
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="mt-8 grid gap-8 lg:grid-cols-12">
                <div className="space-y-5 rounded-xl border border-[#232834] bg-card p-6 lg:col-span-4 lg:self-start" data-testid="compare-form">
                  <div className="grid gap-1.5">
                    <Label htmlFor="compare-goal">Your goal (optional)</Label>
                    <Input id="compare-goal" value={goal} onChange={(e) => setGoal(e.target.value)} maxLength={200}
                      placeholder="e.g. crack GATE, build ML projects, revise for exams" data-testid="compare-goal-input" />
                  </div>
                  <div className="grid gap-1.5">
                    <Label>Your level</Label>
                    <div className="grid grid-cols-3 gap-1 rounded-md border border-border p-1">
                      {LEVELS.map((l) => (
                        <button key={l} type="button" onClick={() => setLevel(l)} aria-pressed={level === l} data-testid={`compare-level-${l.toLowerCase()}`}
                          className={cn("rounded px-2 py-1.5 text-xs transition-colors duration-150", level === l ? "bg-cyan-400/15 text-white" : "text-slate-400 hover:text-white")}>
                          {l}
                        </button>
                      ))}
                    </div>
                  </div>
                  {mixedSubjects && <p className="text-xs text-amber-300/80" data-testid="compare-mixed-warning">These cover different subjects. The AI will judge which fits your goal best.</p>}
                  <Button className="w-full" onClick={run} disabled={compare.isPending} data-testid="compare-run-button">
                    {compare.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />}
                    {compare.isPending ? "AI is comparing…" : verdict ? "Ask again" : "Get AI verdict"}
                  </Button>
                  <p className="text-xs text-slate-500">Uses the AI scores, learner reviews and the model's own knowledge. Takes about 15 seconds.</p>
                </div>

                <div className="lg:col-span-8">
                  {compare.isPending ? (
                    <div className="space-y-3 rounded-xl border border-border bg-card p-6" data-testid="compare-verdict-loading">
                      {Array.from({ length: 4 }, (_, i) => <div key={i} className="h-5 animate-pulse rounded bg-white/5" style={{ width: `${90 - i * 12}%` }} />)}
                    </div>
                  ) : verdict ? (
                    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6" data-testid="compare-verdict">
                      <div className="rounded-xl border border-amber-500/30 bg-[#221C0E]/50 p-6">
                        <p className="mb-2 inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.18em] text-gold">
                          <Crown className="size-3.5" /> AI verdict
                        </p>
                        <h2 className="text-2xl font-bold leading-snug text-white" data-testid="compare-verdict-headline">{verdict.headline}</h2>
                        <p className="mt-3 leading-relaxed text-slate-200" data-testid="compare-verdict-reasoning">{verdict.reasoning}</p>
                      </div>
                      <div className="grid gap-4 md:grid-cols-3">
                        {verdict.picks.map((p, i) => {
                          const r = selected.find((x) => x.id === p.resource_id);
                          return (
                            <div key={p.resource_id} className={cn("rounded-lg border bg-card p-4", p.resource_id === verdict.winner_id ? "border-amber-400/40" : "border-border")} data-testid={`compare-pick-${i}`}>
                              <p className="font-heading font-semibold text-white">{r?.title}</p>
                              <p className="mt-2 font-mono text-[10px] uppercase tracking-widest text-cyan-400">Best for</p>
                              <p className="text-sm text-slate-300">{p.best_for}</p>
                              <p className="mt-2 font-mono text-[10px] uppercase tracking-widest text-emerald-300">Strength</p>
                              <p className="text-sm text-slate-300">{p.strengths}</p>
                              <p className="mt-2 font-mono text-[10px] uppercase tracking-widest text-orange-300">Watch out</p>
                              <p className="text-sm text-slate-300">{p.watch_out}</p>
                            </div>
                          );
                        })}
                      </div>
                      {verdict.study_plan && (
                        <div className="rounded-lg border border-cyan-400/20 bg-cyan-400/[0.04] p-5" data-testid="compare-study-plan">
                          <p className="mb-1 font-mono text-xs uppercase tracking-[0.18em] text-cyan-400">How to combine them</p>
                          <p className="leading-relaxed text-slate-200">{verdict.study_plan}</p>
                        </div>
                      )}
                    </motion.div>
                  ) : (
                    <EmptyState testId="compare-verdict-idle" title="Ready for a verdict" body="Set your goal and level, then ask the AI which one to study and why." />
                  )}
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
