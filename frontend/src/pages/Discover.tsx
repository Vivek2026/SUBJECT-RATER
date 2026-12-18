import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "motion/react";
import { toast } from "sonner";
import { Check, ChevronDown, ExternalLink, Loader2, Plus, Sparkles, Square } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/Page";
import { CriteriaBreakdown, MiniCriteria, ScoreNumber, VerdictBadge } from "@/components/Scores";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { apiStream } from "@/lib/api";
import { errorMessage, TYPE_LABELS } from "@/lib/format";
import { useImportCandidate, useSubjects } from "@/lib/queries";
import type { DiscoverEvent, DiscoveryCandidate, LearnerLevel } from "@/lib/types";

const LEVELS: LearnerLevel[] = ["Beginner", "Intermediate", "Advanced"];

function CandidateCard({ c, index }: { c: DiscoveryCandidate; index: number }) {
  const imp = useImportCandidate();
  const [savedId, setSavedId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const add = () =>
    imp.mutate(c, {
      onSuccess: (res) => {
        setSavedId(res.id);
        toast.success("Added to the catalog and leaderboard");
      },
      onError: (e) => toast.error(errorMessage(e)),
    });

  return (
    <motion.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: index * 0.07 }}
      className="rounded-lg border border-[#232834] bg-card p-5"
      data-testid={`discovery-candidate-${index}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">{TYPE_LABELS[c.type]}</p>
          <h3 className="font-heading text-lg font-semibold leading-snug text-white" data-testid={`discovery-candidate-title-${index}`}>{c.title}</h3>
          <p className="text-sm text-slate-400">{c.organisation}</p>
        </div>
        <ScoreNumber score={c.rating.overall} className="text-3xl" testId={`discovery-candidate-score-${index}`} />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <VerdictBadge verdict={c.rating.verdict} testId={`discovery-candidate-verdict-${index}`} />
        <span className="font-mono text-[10px] uppercase tracking-widest text-slate-500">{c.rating.level}</span>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-slate-300">{c.rating.summary || c.description}</p>
      <div className="mt-4"><MiniCriteria criteria={c.rating.criteria} idPrefix={`discovery-candidate-${index}`} /></div>

      <button
        onClick={() => setOpen((o) => !o)}
        className="mt-4 inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-widest text-cyan-400 hover:text-cyan-300"
        data-testid={`discovery-candidate-reasons-toggle-${index}`}
        aria-expanded={open}
      >
        <ChevronDown className={`size-3.5 transition-transform duration-200 ${open ? "rotate-180" : ""}`} /> {open ? "Hide" : "Show"} reasons
      </button>
      {open && (
        <div className="mt-4 border-t border-border pt-4">
          <CriteriaBreakdown criteria={c.rating.criteria} idPrefix={`discovery-candidate-${index}`} />
        </div>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
        <a href={c.url} target="_blank" rel="noreferrer" className="inline-flex min-w-0 items-center gap-1.5 truncate font-mono text-[11px] text-sky-400 hover:text-sky-300" data-testid={`discovery-candidate-link-${index}`}>
          <ExternalLink className="size-3 shrink-0" /> <span className="truncate">{c.url.replace(/^https?:\/\//, "")}</span>
        </a>
        {savedId ? (
          <Link to={`/resources/${savedId}`} className="inline-flex items-center gap-1 text-sm text-emerald-400" data-testid={`discovery-candidate-saved-${index}`}>
            <Check className="size-4" /> Added · view
          </Link>
        ) : c.already_in_catalog ? (
          <span className="font-mono text-xs text-slate-500">Already in catalog</span>
        ) : (
          <Button size="sm" onClick={add} disabled={imp.isPending} data-testid={`discovery-candidate-add-${index}`}>
            {imp.isPending ? <Loader2 className="animate-spin" /> : <Plus />} Add to catalog
          </Button>
        )}
      </div>
    </motion.article>
  );
}

export default function Discover() {
  const [params] = useSearchParams();
  const { data: subjects } = useSubjects();
  const [subject, setSubject] = useState(params.get("subject") ?? "");
  const [focus, setFocus] = useState("");
  const [level, setLevel] = useState<LearnerLevel>("Beginner");
  const [running, setRunning] = useState(false);
  const [log, setLog] = useState<string[]>([]);
  const [candidates, setCandidates] = useState<DiscoveryCandidate[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!running) return;
    const start = Date.now();
    const t = setInterval(() => setElapsed(Math.round((Date.now() - start) / 1000)), 1000);
    return () => clearInterval(t);
  }, [running]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const subjectName = subjects?.find((s) => s.slug === subject)?.name;

  const run = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject || running) return;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setRunning(true);
    setElapsed(0);
    setError(null);
    setCandidates(null);
    setLog([`> discover --subject "${subjectName}" --level ${level}${focus ? ` --focus "${focus}"` : ""}`]);
    try {
      await apiStream<DiscoverEvent>("/discover", { subject, focus, level }, (ev) => {
        if (ev.status) setLog((l) => (l[l.length - 1] === ev.status ? l : [...l, ev.status as string]));
        if (ev.candidates) {
          setCandidates(ev.candidates);
          setLog((l) => [...l, `Rated ${ev.candidates?.length} resources`]);
        }
        if (ev.error) setError(ev.error);
      }, ctrl.signal);
    } catch (err) {
      if (!ctrl.signal.aborted) setError(errorMessage(err, "Discovery failed. Please try again."));
    } finally {
      setRunning(false);
    }
  };

  const stop = () => {
    abortRef.current?.abort();
    setRunning(false);
    setLog((l) => [...l, "Stopped"]);
  };

  return (
    <div className="mx-auto max-w-7xl px-5 py-14">
      <PageHeader label="AI web discovery" title="Let the AI find better resources" testId="discover-page-title">
        Pick a subject. The AI searches the live web for resources from different organisations, rates each one on
        the rubric with reasons, and you choose which to add to the catalog.
      </PageHeader>

      <div className="grid gap-8 lg:grid-cols-12">
        <form onSubmit={run} className="space-y-5 rounded-xl border border-[#232834] bg-card p-6 lg:col-span-4 lg:self-start" data-testid="discover-form">
          <div className="grid gap-1.5">
            <Label>Subject</Label>
            <Select value={subject} onValueChange={(v: string) => setSubject(v)}>
              <SelectTrigger className="w-full" data-testid="discover-subject-select">
                <SelectValue>{(v) => subjects?.find((s) => s.slug === v)?.name ?? "Pick a subject"}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                {subjects?.map((s) => (
                  <SelectItem key={s.slug} value={s.slug} data-testid={`discover-subject-option-${s.slug}`}>{s.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="focus">Focus topic (optional)</Label>
            <Input id="focus" value={focus} onChange={(e) => setFocus(e.target.value)} placeholder="e.g. dynamic programming, transformers" data-testid="discover-focus-input" />
          </div>
          <div className="grid gap-1.5">
            <Label>Your level</Label>
            <div className="grid grid-cols-3 gap-1 rounded-md border border-border p-1">
              {LEVELS.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLevel(l)}
                  data-testid={`discover-level-${l.toLowerCase()}`}
                  aria-pressed={level === l}
                  className={`rounded px-2 py-1.5 text-xs transition-colors duration-150 ${level === l ? "bg-cyan-400/15 text-white" : "text-slate-400 hover:text-white"}`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>
          {running ? (
            <Button type="button" variant="outline" className="w-full" onClick={stop} data-testid="discover-stop-button">
              <Square /> Stop
            </Button>
          ) : (
            <Button type="submit" className="w-full" disabled={!subject} data-testid="discover-run-button">
              <Sparkles /> Run AI discovery
            </Button>
          )}
          <p className="text-xs text-slate-500">Uses live web search. Usually takes 30-90 seconds.</p>
        </form>

        <section className="space-y-6 lg:col-span-8">
          {(running || log.length > 0) && (
            <div className="relative overflow-hidden rounded-xl border border-border bg-[#0B0D11] p-5 font-mono text-xs" data-testid="discover-terminal">
              {running && <div className="absolute inset-x-0 top-0 h-px overflow-hidden"><div className="h-px w-1/3 bg-signal animate-scan" /></div>}
              <div className="mb-3 flex items-center justify-between text-[10px] uppercase tracking-[0.18em] text-slate-500">
                <span>agent log</span>
                <span data-testid="discover-elapsed">{running ? `${elapsed}s` : "idle"}</span>
              </div>
              <ul className="space-y-1.5">
                {log.map((line, i) => (
                  <li key={i} className={i === 0 ? "text-cyan-300" : "text-slate-300"}>
                    {i > 0 && <span className="text-slate-600">› </span>}{line}
                    {running && i === log.length - 1 && <span className="ml-1 animate-caret text-signal">▍</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-4 text-sm text-red-300" data-testid="discover-error">{error}</div>
          )}

          {candidates && (
            candidates.length ? (
              <div className="grid gap-5 md:grid-cols-2" data-testid="discover-results">
                {candidates.map((c, i) => <CandidateCard key={c.url} c={c} index={i} />)}
              </div>
            ) : (
              <EmptyState testId="discover-no-results" title="No new resources found" body="Try a narrower focus topic or another level." />
            )
          )}

          {!running && !candidates && !error && log.length === 0 && (
            <EmptyState
              testId="discover-idle"
              title="Ready to search"
              body="Choose a subject and press Run. Results show up here with a score and reason for every criterion."
            />
          )}
        </section>
      </div>
    </div>
  );
}
