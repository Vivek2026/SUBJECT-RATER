import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, Check, ExternalLink, Loader2, Plus, RefreshCw, Sparkles, Trash2, X } from "lucide-react";
import AddResourceDialog from "@/components/AddResourceDialog";
import CompareToggle from "@/components/CompareToggle";
import LearnerReviews from "@/components/LearnerReviews";
import RatingRadar from "@/components/RatingRadar";
import { EmptyState } from "@/components/Page";
import { CriteriaBreakdown, ScoreNumber, VerdictBadge } from "@/components/Scores";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { errorMessage, TYPE_LABELS } from "@/lib/format";
import { useDeleteResource, useRateResource, useResource, useSubjectNames } from "@/lib/queries";
import type { Alternative, ResourceCreate } from "@/lib/types";

export default function ResourceDetail() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { data: r, isPending, isError } = useResource(id);
  const names = useSubjectNames();
  const rate = useRateResource();
  const del = useDeleteResource();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [prefill, setPrefill] = useState<Partial<ResourceCreate> | undefined>();
  const [addOpen, setAddOpen] = useState(false);

  const onRate = () =>
    rate.mutate(id, {
      onSuccess: (res) => toast.success(`AI rated it ${res.rating?.overall.toFixed(1)} / 10`),
      onError: (e) => toast.error(errorMessage(e)),
    });

  const onDelete = () =>
    del.mutate(id, {
      onSuccess: () => {
        toast.success("Resource removed");
        navigate("/resources");
      },
      onError: (e) => toast.error(errorMessage(e)),
    });

  const addAlternative = (a: Alternative) => {
    setPrefill({ title: a.title, organisation: a.organisation, url: a.url ?? "", subject: r?.subject, description: a.why });
    setAddOpen(true);
  };

  return (
    <div className="mx-auto max-w-7xl px-5 py-10">
      <Link to="/resources" className="mb-8 inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white" data-testid="detail-back-link">
        <ArrowLeft className="size-4" /> All resources
      </Link>

      {isPending ? (
        <div className="h-96 animate-pulse rounded-lg border border-border bg-card" data-testid="loading-skeleton" />
      ) : isError || !r ? (
        <EmptyState testId="detail-not-found" title="Resource not available" body="It may have been removed, or the catalog cannot be reached right now." />
      ) : (
        <>
          <header className="mb-10 flex flex-col gap-6 border-b border-border pb-8 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="mb-3 font-mono text-xs uppercase tracking-[0.18em] text-cyan-400">
                {names[r.subject] ?? r.subject} · {TYPE_LABELS[r.type]}
                {r.source === "ai_discovery" && " · Found by AI"}
              </p>
              <h1 className="text-3xl font-bold leading-tight text-white md:text-5xl" data-testid="detail-title">{r.title}</h1>
              <p className="mt-3 text-lg text-slate-300" data-testid="detail-organisation">{r.organisation}</p>
              {r.description && <p className="mt-2 text-sm text-slate-400">{r.description}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              <a href={r.url} target="_blank" rel="noreferrer" data-testid="detail-open-link"
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-sm text-sky-400 transition-colors duration-150 hover:bg-white/5">
                <ExternalLink className="size-3.5" /> Open resource
              </a>
              <CompareToggle id={r.id} testId="detail-compare-toggle" className="h-8 px-3 text-xs" />
              <Button variant="outline" size="default" onClick={onRate} disabled={rate.isPending} data-testid="btn-trigger-ai-evaluation">
                {rate.isPending ? <Loader2 className="animate-spin" /> : r.rating ? <RefreshCw /> : <Sparkles />}
                {rate.isPending ? "AI is evaluating…" : r.rating ? "Re-rate with AI" : "Rate with AI"}
              </Button>
              <Button variant="ghost" onClick={() => setConfirmOpen(true)} data-testid="detail-delete-button" aria-label="Delete resource">
                <Trash2 className="text-slate-400" />
              </Button>
            </div>
          </header>

          {!r.rating ? (
            <EmptyState
              testId="detail-unrated"
              title="Not rated yet"
              body="Ask the AI to score this resource on depth, clarity, hands-on practice, freshness and accessibility."
              action={
                <Button onClick={onRate} disabled={rate.isPending} data-testid="detail-rate-empty-button">
                  {rate.isPending ? <Loader2 className="animate-spin" /> : <Sparkles />} {rate.isPending ? "AI is evaluating…" : "Rate with AI"}
                </Button>
              }
            />
          ) : (
            <div className="grid gap-8 lg:grid-cols-12">
              <aside className="space-y-6 lg:col-span-5">
                <div className="rounded-xl border border-[#232834] bg-card p-6" data-testid="detail-overall-panel">
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Overall AI score</p>
                  <div className="mt-2 flex items-end gap-2">
                    <ScoreNumber score={r.rating.overall} className="text-7xl leading-none" testId="detail-overall-score" />
                    <span className="mb-2 font-mono text-slate-500">/ 10</span>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <VerdictBadge verdict={r.rating.verdict} testId="detail-verdict-badge" />
                    <span className="rounded-sm border border-border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em] text-slate-300" data-testid="detail-level">
                      {r.rating.level}
                    </span>
                  </div>
                  <p className="mt-5 leading-relaxed text-slate-200" data-testid="detail-summary">{r.rating.summary}</p>
                  <RatingRadar criteria={r.rating.criteria} />
                  <p className="font-mono text-[10px] text-slate-500">
                    {r.rating.model} · {new Date(r.rating.rated_at).toLocaleString()}
                  </p>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  <div className="rounded-lg border border-emerald-500/20 bg-emerald-500/[0.04] p-5" data-testid="detail-pros">
                    <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.18em] text-emerald-300">Strengths</p>
                    <ul className="space-y-2 text-sm text-slate-300">
                      {r.rating.pros.map((p) => (
                        <li key={p} className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0 text-emerald-400" />{p}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-lg border border-orange-500/20 bg-orange-500/[0.04] p-5" data-testid="detail-cons">
                    <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.18em] text-orange-300">Weaknesses</p>
                    <ul className="space-y-2 text-sm text-slate-300">
                      {r.rating.cons.map((p) => (
                        <li key={p} className="flex gap-2"><X className="mt-0.5 size-4 shrink-0 text-orange-400" />{p}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </aside>

              <section className="space-y-8 lg:col-span-7">
                <div className="rounded-xl border border-[#232834] bg-card p-6">
                  <p className="mb-5 font-mono text-xs uppercase tracking-[0.18em] text-cyan-400">Score by criterion, with reasons</p>
                  <CriteriaBreakdown criteria={r.rating.criteria} />
                </div>

                {r.rating.alternatives.length > 0 && (
                  <div data-testid="detail-alternatives">
                    <p className="mb-1 font-mono text-xs uppercase tracking-[0.18em] text-gold">More usable alternatives</p>
                    <p className="mb-4 text-sm text-slate-400">Suggested by the AI for learners this resource may not suit.</p>
                    <div className="grid gap-4 md:grid-cols-2">
                      {r.rating.alternatives.map((a, i) => (
                        <div key={a.title} className="flex flex-col rounded-lg border border-amber-500/20 bg-[#221C0E]/40 p-5" data-testid={`detail-alternative-${i}`}>
                          <p className="font-heading font-semibold text-white">{a.title}</p>
                          <p className="text-sm text-amber-200/80">{a.organisation}</p>
                          <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-300">{a.why}</p>
                          <div className="mt-4 flex flex-wrap items-center gap-3">
                            {a.url && (
                              <a href={a.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-mono text-xs text-sky-400 hover:text-sky-300" data-testid={`detail-alternative-link-${i}`}>
                                <ExternalLink className="size-3" /> Open
                              </a>
                            )}
                            <Button size="xs" variant="outline" onClick={() => addAlternative(a)} data-testid={`detail-alternative-add-${i}`}>
                              <Plus /> Add & rate
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            </div>
          )}
          <LearnerReviews resource={r} />
        </>
      )}

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent data-testid="delete-confirm-dialog">
          <DialogHeader>
            <DialogTitle>Remove this resource?</DialogTitle>
            <DialogDescription>It and its AI evaluation will be removed from the catalog and leaderboard.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" data-testid="delete-cancel-button" />}>Cancel</DialogClose>
            <Button variant="destructive" onClick={onDelete} disabled={del.isPending} data-testid="delete-confirm-button">
              {del.isPending && <Loader2 className="animate-spin" />} Remove
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AddResourceDialog open={addOpen} onOpenChange={setAddOpen} initial={prefill} />
    </div>
  );
}
