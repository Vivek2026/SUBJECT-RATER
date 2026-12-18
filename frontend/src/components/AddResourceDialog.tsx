import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { Loader2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage, TYPE_LABELS } from "@/lib/format";
import { useCreateResource, useRateResource, useSubjects } from "@/lib/queries";
import type { ResourceCreate, ResourceType } from "@/lib/types";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initial?: Partial<ResourceCreate>;
}

const EMPTY: ResourceCreate = { title: "", url: "", organisation: "", subject: "", type: "course", description: "" };

export default function AddResourceDialog({ open, onOpenChange, initial }: Props) {
  const { data: subjects } = useSubjects();
  const create = useCreateResource();
  const rate = useRateResource();
  const navigate = useNavigate();
  const [form, setForm] = useState<ResourceCreate>({ ...EMPTY, ...initial });
  const [lastInitial, setLastInitial] = useState(initial);
  if (initial !== lastInitial) {
    setLastInitial(initial);
    setForm({ ...EMPTY, ...initial });
  }

  const set = <K extends keyof ResourceCreate>(k: K, v: ResourceCreate[K]) => setForm((f) => ({ ...f, [k]: v }));
  const busy = create.isPending || rate.isPending;
  const urlOk = /^https?:\/\/\S+$/.test(form.url.trim());
  const valid = form.title.trim().length >= 2 && form.organisation.trim().length >= 2 && form.subject && urlOk;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    try {
      const created = await create.mutateAsync({ ...form, url: form.url.trim() });
      try {
        const rated = await rate.mutateAsync(created.id);
        toast.success(`AI rated it ${rated.rating?.overall.toFixed(1)} / 10`);
      } catch (err) {
        toast.error(`Saved, but AI rating failed: ${errorMessage(err)}`);
      }
      onOpenChange(false);
      setForm({ ...EMPTY });
      navigate(`/resources/${created.id}`);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent className="sm:max-w-lg" data-testid="add-resource-dialog">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl">Add a study resource</DialogTitle>
          <DialogDescription>Paste a link. The AI rates it on five criteria and explains each score.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="grid gap-4" data-testid="add-resource-form">
          <div className="grid gap-1.5">
            <Label htmlFor="res-title">Title</Label>
            <Input id="res-title" value={form.title} onChange={(e) => set("title", e.target.value)}
              placeholder="e.g. 18.06 Linear Algebra" data-testid="add-resource-title-input" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="res-url">Link</Label>
            <Input id="res-url" value={form.url} onChange={(e) => set("url", e.target.value)}
              placeholder="https://…" data-testid="add-resource-url-input" aria-invalid={form.url !== "" && !urlOk} />
            {form.url !== "" && !urlOk && (
              <p className="text-xs text-destructive" data-testid="add-resource-url-error">Enter a full link starting with http:// or https://</p>
            )}
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="res-org">Organisation</Label>
            <Input id="res-org" value={form.organisation} onChange={(e) => set("organisation", e.target.value)}
              placeholder="e.g. NPTEL / IIT Bombay" data-testid="add-resource-org-input" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5">
              <Label>Subject</Label>
              <Select value={form.subject} onValueChange={(v: string) => set("subject", v)}>
                <SelectTrigger className="w-full" data-testid="add-resource-subject-select">
                  <SelectValue>{(v) => subjects?.find((s) => s.slug === v)?.name ?? "Pick a subject"}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {subjects?.map((s) => (
                    <SelectItem key={s.slug} value={s.slug} data-testid={`add-resource-subject-option-${s.slug}`}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5">
              <Label>Type</Label>
              <Select value={form.type} onValueChange={(v: string) => set("type", v as ResourceType)}>
                <SelectTrigger className="w-full" data-testid="add-resource-type-select">
                  <SelectValue>{(v) => TYPE_LABELS[v as ResourceType]}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(TYPE_LABELS) as ResourceType[]).map((t) => (
                    <SelectItem key={t} value={t} data-testid={`add-resource-type-option-${t}`}>{TYPE_LABELS[t]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="res-desc">Notes for the AI (optional)</Label>
            <Textarea id="res-desc" value={form.description} onChange={(e) => set("description", e.target.value)}
              placeholder="What it covers, who teaches it…" rows={2} data-testid="add-resource-description-input" />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={!valid || busy} data-testid="add-resource-submit-button">
              {busy ? <Loader2 className="animate-spin" /> : <Sparkles />}
              {create.isPending ? "Saving…" : rate.isPending ? "AI is evaluating…" : "Add & rate with AI"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
