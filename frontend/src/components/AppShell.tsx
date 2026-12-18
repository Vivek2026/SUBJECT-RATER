import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { Menu, Plus, Radar, Sparkles } from "lucide-react";
import AddResourceDialog from "@/components/AddResourceDialog";
import CompareTray from "@/components/CompareTray";
import { Button, buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Toaster } from "@/components/ui/sonner";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "Overview", id: "overview" },
  { to: "/leaderboard", label: "Leaderboard", id: "leaderboard" },
  { to: "/subjects", label: "Subjects", id: "subjects" },
  { to: "/resources", label: "Resources", id: "resources" },
  { to: "/compare", label: "Compare", id: "compare" },
  { to: "/discover", label: "AI Discovery", id: "discover" },
];

function NavItems({ onNavigate, prefix }: { onNavigate?: () => void; prefix: string }) {
  return (
    <>
      {NAV.map((n) => (
        <NavLink
          key={n.to}
          to={n.to}
          end={n.to === "/"}
          onClick={onNavigate}
          data-testid={`${prefix}-link-${n.id}`}
          className={({ isActive }) =>
            cn(
              "rounded-md px-3 py-1.5 text-sm transition-colors duration-150",
              isActive ? "bg-white/5 text-white" : "text-slate-400 hover:text-white",
            )
          }
        >
          {n.label}
        </NavLink>
      ))}
    </>
  );
}

export default function AppShell() {
  const [addOpen, setAddOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-50 border-b border-border bg-[#090A0D]/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3">
          <Link to="/" className="flex items-center gap-2.5" data-testid="brand-home-link">
            <span className="grid size-8 place-items-center rounded-md border border-cyan-400/30 bg-cyan-400/10 animate-signal-pulse">
              <Radar className="size-4 text-signal" aria-hidden="true" />
            </span>
            <span className="font-heading text-[17px] font-bold tracking-tight text-white">
              OmniEval<span className="text-signal">.</span>eng
            </span>
          </Link>
          <nav className="hidden items-center gap-1 lg:flex" aria-label="Main">
            <NavItems prefix="nav" />
          </nav>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setAddOpen(true)} data-testid="btn-add-resource">
              <Plus /> <span className="hidden sm:inline">Add resource</span>
            </Button>
            <Link to="/discover" className={cn(buttonVariants({ size: "sm" }), "hidden sm:inline-flex")} data-testid="btn-run-ai-discovery">
              <Sparkles /> Run AI discovery
            </Link>
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger render={<Button variant="ghost" size="icon-sm" className="lg:hidden" data-testid="mobile-menu-button" />}>
                <Menu />
              </SheetTrigger>
              <SheetContent side="right" className="w-64 bg-[#0D1017] p-6">
                <SheetTitle className="font-heading">Navigate</SheetTitle>
                <nav className="mt-4 flex flex-col gap-1">
                  <NavItems prefix="mobile-nav" onNavigate={() => setMenuOpen(false)} />
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-border bg-[#0B0D11]">
        <div className="mx-auto grid max-w-7xl gap-6 px-5 py-10 md:grid-cols-3">
          <div>
            <p className="font-heading text-base font-semibold text-white">OmniEval.eng</p>
            <p className="mt-2 max-w-xs text-sm text-slate-400">
              An AI benchmark that rates engineering study resources across organisations and explains every score.
            </p>
          </div>
          <div className="font-mono text-xs leading-6 text-slate-400">
            <p className="mb-1 uppercase tracking-[0.18em] text-cyan-400">Pipeline</p>
            <p>FastAPI · MongoDB · React</p>
            <p>Claude Sonnet rubric evaluator</p>
            <p>Live web search discovery</p>
          </div>
          <div className="font-mono text-xs leading-6 text-slate-400">
            <p className="mb-1 uppercase tracking-[0.18em] text-cyan-400">Weighted rubric</p>
            <p>Depth 25 · Clarity 25 · Practice 20</p>
            <p>Up to date 15 · Accessibility 15</p>
          </div>
        </div>
      </footer>

      <AddResourceDialog open={addOpen} onOpenChange={setAddOpen} />
      <CompareTray />
      <Toaster richColors />
    </div>
  );
}
