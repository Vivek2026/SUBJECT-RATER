import { ApiError } from "@/lib/api";
import type { ResourceType } from "@/lib/types";

export const TYPE_LABELS: Record<ResourceType, string> = {
  course: "Course",
  video: "Video lectures",
  book: "Book",
  notes: "Notes",
  playlist: "Playlist",
  interactive: "Interactive",
};

export const RUBRIC = [
  { key: "depth", label: "Conceptual depth", weight: 25, hint: "Rigour, theory coverage, derivations and edge cases." },
  { key: "clarity", label: "Teaching clarity", weight: 25, hint: "Structure, explanations, visuals and pacing." },
  { key: "practicality", label: "Hands-on practice", weight: 20, hint: "Labs, code, problem sets and real-world use." },
  { key: "up_to_date", label: "Up to date", weight: 15, hint: "How current the material, tools and notation are." },
  { key: "accessibility", label: "Accessibility", weight: 15, hint: "Free vs paid, transcripts, notes and format." },
];

export function scoreTone(score: number): string {
  if (score >= 8.5) return "text-gold";
  if (score >= 7) return "text-signal";
  if (score >= 5.5) return "text-sky-300";
  return "text-orange-400";
}

export function barTone(score: number): string {
  if (score >= 8.5) return "bg-gold";
  if (score >= 7) return "bg-signal";
  if (score >= 5.5) return "bg-sky-400";
  return "bg-orange-400";
}

export function verdictClass(verdict: string): string {
  switch (verdict) {
    case "Gold Standard":
      return "border-amber-500/40 bg-amber-500/10 text-amber-300";
    case "Highly Recommended":
      return "border-cyan-400/40 bg-cyan-400/10 text-cyan-300";
    case "Best for Hands-on":
      return "border-emerald-400/40 bg-emerald-400/10 text-emerald-300";
    case "Theory Heavy":
      return "border-violet-400/40 bg-violet-400/10 text-violet-300";
    default:
      return "border-orange-400/40 bg-orange-400/10 text-orange-300";
  }
}

export function errorMessage(err: unknown, fallback = "Something went wrong. Please try again."): string {
  if (err instanceof ApiError) {
    const detail = (err.body as { detail?: unknown } | null)?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) return "Please check the highlighted fields.";
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}
