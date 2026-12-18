import { Link, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, GitCompareArrows, X } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { compareStore, COMPARE_MAX, useCompareIds } from "@/lib/compare";
import { useResources } from "@/lib/queries";
import { cn } from "@/lib/utils";

export default function CompareTray() {
  const ids = useCompareIds();
  const { pathname } = useLocation();
  const { data } = useResources({});
  const picked = ids.map((id) => data?.find((r) => r.id === id)).filter(Boolean);
  const show = ids.length > 0 && pathname !== "/compare";

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: "spring", stiffness: 320, damping: 28 }}
          className="fixed bottom-5 left-1/2 z-40 w-[min(92vw,640px)] -translate-x-1/2"
          data-testid="compare-tray"
        >
          <div className="flex items-center gap-3 rounded-xl border border-cyan-400/30 bg-[#0D1017]/90 p-2.5 pl-4 shadow-2xl shadow-black/50 backdrop-blur-xl">
            <GitCompareArrows className="size-4 shrink-0 text-signal" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="font-mono text-[11px] uppercase tracking-widest text-slate-400" data-testid="compare-tray-count">
                {ids.length} / {COMPARE_MAX} selected
              </p>
              <p className="truncate text-sm text-white">{picked.map((r) => r?.title).join("  ·  ")}</p>
            </div>
            <button onClick={() => compareStore.clear()} aria-label="Clear compare" data-testid="compare-tray-clear"
              className="rounded p-1.5 text-slate-500 transition-colors hover:bg-white/5 hover:text-white">
              <X className="size-4" />
            </button>
            <Link to="/compare" data-testid="compare-tray-open" className={cn(buttonVariants({ size: "sm" }), ids.length < 2 && "pointer-events-none opacity-50")}
              aria-disabled={ids.length < 2}>
              Compare <ArrowRight />
            </Link>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
