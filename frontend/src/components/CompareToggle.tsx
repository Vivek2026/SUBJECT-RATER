import { toast } from "sonner";
import { Check, GitCompareArrows } from "lucide-react";
import { compareStore, COMPARE_MAX, useCompareIds } from "@/lib/compare";
import { cn } from "@/lib/utils";

export default function CompareToggle({ id, testId, className }: { id: string; testId: string; className?: string }) {
  const ids = useCompareIds();
  const active = ids.includes(id);
  const onClick = () => {
    if (!compareStore.toggle(id)) toast.error(`You can compare up to ${COMPARE_MAX} resources. Remove one first.`);
  };
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      data-testid={testId}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-mono text-[11px] transition-[background-color,border-color,color] duration-150",
        active ? "border-cyan-400/50 bg-cyan-400/10 text-cyan-200" : "border-border text-slate-400 hover:border-slate-600 hover:text-white",
        className,
      )}
    >
      {active ? <Check className="size-3" aria-hidden="true" /> : <GitCompareArrows className="size-3" aria-hidden="true" />}
      {active ? "In compare" : "Compare"}
    </button>
  );
}
