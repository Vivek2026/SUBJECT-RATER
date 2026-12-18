import { useSearchParams } from "react-router-dom";
import { Search } from "lucide-react";
import ResourceCard from "@/components/ResourceCard";
import { EmptyState, PageHeader, SkeletonCards } from "@/components/Page";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useOrganisations, useResources, useSubjects, useSubjectNames } from "@/lib/queries";

const ALL = "all";

export default function Resources() {
  const [params, setParams] = useSearchParams();
  const subject = params.get("subject") ?? ALL;
  const organisation = params.get("organisation") ?? ALL;
  const sort = (params.get("sort") as "score" | "recent") ?? "score";
  const q = params.get("q") ?? "";

  const { data: subjects } = useSubjects();
  const { data: orgs } = useOrganisations();
  const names = useSubjectNames();
  const list = useResources({
    subject: subject === ALL ? undefined : subject,
    organisation: organisation === ALL ? undefined : organisation,
    q: q || undefined,
    sort,
  });
  const items = list.isError ? [] : list.data ?? [];

  const update = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (!value || value === ALL) next.delete(key);
    else next.set(key, value);
    setParams(next, { replace: true });
  };

  return (
    <div className="mx-auto max-w-7xl px-5 py-14">
      <PageHeader label="Resource directory" title="Every resource, every score, every reason" testId="resources-page-title">
        Filter by subject or organisation. Unrated resources can be sent to the AI with one click.
      </PageHeader>

      <div className="mb-8 flex flex-col gap-3 rounded-lg border border-border bg-[#0D1017] p-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-500" aria-hidden="true" />
          <Input
            value={q}
            onChange={(e) => update("q", e.target.value)}
            placeholder="Search title, organisation or topic"
            className="pl-9"
            data-testid="search-input-resources"
          />
        </div>
        <Select value={subject} onValueChange={(v: string) => update("subject", v)}>
          <SelectTrigger className="md:w-56" data-testid="filter-subject-select">
            <SelectValue>{(v) => (v === ALL ? "All subjects" : names[v as string] ?? v)}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All subjects</SelectItem>
            {subjects?.map((s) => (
              <SelectItem key={s.slug} value={s.slug} data-testid={`filter-subject-option-${s.slug}`}>{s.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={organisation} onValueChange={(v: string) => update("organisation", v)}>
          <SelectTrigger className="md:w-56" data-testid="filter-organisation-select">
            <SelectValue>{(v) => (v === ALL ? "All organisations" : (v as string))}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All organisations</SelectItem>
            {orgs?.map((o) => (
              <SelectItem key={o} value={o}>{o}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={sort} onValueChange={(v: string) => update("sort", v)}>
          <SelectTrigger className="md:w-40" data-testid="filter-sort-select">
            <SelectValue>{(v) => (v === "recent" ? "Newest first" : "Highest score")}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="score">Highest score</SelectItem>
            <SelectItem value="recent">Newest first</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <p className="mb-4 font-mono text-xs text-muted-foreground" data-testid="resources-count">
        {list.isPending ? "Loading…" : `${items.length} resource${items.length === 1 ? "" : "s"}`}
      </p>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {list.isPending ? (
          <SkeletonCards count={6} />
        ) : items.length ? (
          items.map((r, i) => <ResourceCard key={r.id} resource={r} subjectName={names[r.subject]} index={i} />)
        ) : (
          <div className="md:col-span-2 lg:col-span-3">
            <EmptyState testId="resources-empty" title="Nothing matches yet" body="Try another filter, add a resource yourself, or let the AI find some on the web." />
          </div>
        )}
      </div>
    </div>
  );
}
