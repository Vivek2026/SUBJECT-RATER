import { useState } from "react";
import { toast } from "sonner";
import { Loader2, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage } from "@/lib/format";
import { useReviews, useSubmitReview } from "@/lib/queries";
import type { Resource, Review } from "@/lib/types";
import { cn } from "@/lib/utils";

export function Stars({ value, size = "size-4", testId }: { value: number; size?: string; testId?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" data-testid={testId} aria-label={`${value.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const fill = Math.max(0, Math.min(1, value - (n - 1)));
        return (
          <span key={n} className={cn("relative inline-block", size)}>
            <Star className={cn("absolute inset-0 text-slate-700", size)} aria-hidden="true" />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star className={cn("fill-gold text-gold", size)} aria-hidden="true" />
            </span>
          </span>
        );
      })}
    </span>
  );
}

function StarPicker({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0);
  const labels = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];
  const shown = hover || value;
  return (
    <div className="flex items-center gap-3">
      <div className="flex gap-1" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="Your rating">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onMouseEnter={() => setHover(n)}
            onClick={() => onChange(n)}
            data-testid={`review-star-${n}`}
            className="rounded transition-transform duration-150 hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            <Star className={cn("size-7 transition-colors duration-150", n <= shown ? "fill-gold text-gold" : "text-slate-600")} />
          </button>
        ))}
      </div>
      <span className="font-mono text-xs text-slate-400" data-testid="review-star-label">{labels[shown] || "Tap to rate"}</span>
    </div>
  );
}

function ReviewForm({ resourceId, mine }: { resourceId: string; mine?: Review }) {
  const submit = useSubmitReview(resourceId);
  const [stars, setStars] = useState(mine?.stars ?? 0);
  const [name, setName] = useState(mine?.name ?? "");
  const [comment, setComment] = useState(mine?.comment ?? "");

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stars) return;
    submit.mutate(
      { stars, name, comment },
      {
        onSuccess: () => toast.success(mine ? "Your review was updated" : "Thanks for your review"),
        onError: (err) => toast.error(errorMessage(err)),
      },
    );
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-lg border border-border bg-[#0D1017] p-5" data-testid="review-form">
      <p className="font-heading font-semibold text-white">{mine ? "Update your review" : "Studied from this? Rate it"}</p>
      <StarPicker value={stars} onChange={setStars} />
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="grid gap-1.5">
          <Label htmlFor="review-name">Name (optional)</Label>
          <Input id="review-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Anonymous learner" maxLength={60} data-testid="review-name-input" />
        </div>
        <div className="grid gap-1.5 sm:col-span-2">
          <Label htmlFor="review-comment">What was it like? (optional)</Label>
          <Textarea id="review-comment" value={comment} onChange={(e) => setComment(e.target.value)} rows={2} maxLength={1000}
            placeholder="e.g. Great lectures, but the assignments assume prior Python" data-testid="review-comment-input" />
        </div>
      </div>
      <Button type="submit" disabled={!stars || submit.isPending} data-testid="review-submit-button">
        {submit.isPending && <Loader2 className="animate-spin" />} {mine ? "Update review" : "Post review"}
      </Button>
    </form>
  );
}

export default function LearnerReviews({ resource }: { resource: Resource }) {
  const { data, isPending, isError } = useReviews(resource.id);
  const reviews = isError ? [] : data ?? [];
  const mine = reviews.find((r) => r.is_mine);
  const avg = resource.learner_avg;
  const ai = resource.rating?.overall;
  const gap = avg !== null && ai !== undefined ? +(ai - avg * 2).toFixed(1) : null;
  const dist = [5, 4, 3, 2, 1].map((n) => ({ n, count: reviews.filter((r) => r.stars === n).length }));

  return (
    <section className="mt-12 border-t border-border pt-10" data-testid="learner-reviews">
      <p className="mb-1 font-mono text-xs uppercase tracking-[0.18em] text-gold">Learner reviews</p>
      <h2 className="mb-6 text-2xl font-bold text-white">What learners say, next to the AI</h2>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-4">
          <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border" data-testid="ai-vs-learners">
            <div className="bg-card p-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">AI score</p>
              <p className="mt-1 font-mono text-3xl font-bold text-signal" data-testid="compare-ai-score">{ai !== undefined ? ai.toFixed(1) : "—"}</p>
              <p className="font-mono text-[10px] text-slate-500">out of 10</p>
            </div>
            <div className="bg-card p-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Learners</p>
              <p className="mt-1 font-mono text-3xl font-bold text-gold" data-testid="compare-learner-score">{avg !== null ? avg.toFixed(1) : "—"}</p>
              <p className="font-mono text-[10px] text-slate-500">
                {resource.learner_count ? `★ out of 5 · ${resource.learner_count} review${resource.learner_count > 1 ? "s" : ""}` : "no reviews yet"}
              </p>
            </div>
          </div>
          {gap !== null && (
            <p className="text-sm text-slate-300" data-testid="compare-gap">
              {Math.abs(gap) < 0.5
                ? "Learners and the AI broadly agree on this one."
                : gap > 0
                  ? `The AI rates it ${gap.toFixed(1)} points higher than learners do (out of 10).`
                  : `Learners rate it ${Math.abs(gap).toFixed(1)} points higher than the AI does (out of 10).`}
            </p>
          )}
          {reviews.length > 0 && (
            <ul className="space-y-1.5" data-testid="review-distribution">
              {dist.map((d) => (
                <li key={d.n} className="flex items-center gap-2 font-mono text-xs text-slate-400">
                  <span className="w-3">{d.n}</span>
                  <Star className="size-3 fill-gold text-gold" aria-hidden="true" />
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/5">
                    <span className="block h-full rounded-full bg-gold transition-[width] duration-500" style={{ width: `${(d.count / reviews.length) * 100}%` }} />
                  </span>
                  <span className="w-5 text-right">{d.count}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-6 lg:col-span-8">
          <ReviewForm key={mine?.id ?? "new"} resourceId={resource.id} mine={mine} />
          {isPending ? (
            <div className="h-20 animate-pulse rounded-lg bg-card" data-testid="loading-skeleton" />
          ) : reviews.length === 0 ? (
            <p className="text-sm text-slate-400" data-testid="reviews-empty">No learner reviews yet. Be the first to share how it went.</p>
          ) : (
            <ul className="divide-y divide-border" data-testid="review-list">
              {reviews.map((r) => (
                <li key={r.id} className="py-4" data-testid={`review-item-${r.id}`}>
                  <div className="flex flex-wrap items-center gap-3">
                    <Stars value={r.stars} testId={`review-stars-${r.id}`} />
                    <span className="font-medium text-white">{r.name || "Anonymous learner"}</span>
                    {r.is_mine && <span className="rounded-sm bg-cyan-400/10 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-cyan-300">You</span>}
                    <span className="font-mono text-[11px] text-slate-500">{new Date(r.updated_at).toLocaleDateString()}</span>
                  </div>
                  {r.comment && <p className="mt-2 text-sm leading-relaxed text-slate-300">{r.comment}</p>}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
