import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiDelete, apiGet, apiPost } from "@/lib/api";
import type {
  DiscoveryCandidate, Leaderboard, Resource, ResourceCreate, Stats, SubjectSummary,
} from "@/lib/types";

export interface ResourceFilters {
  subject?: string;
  organisation?: string;
  q?: string;
  sort?: "score" | "recent";
}

function qs(params: Record<string, string | undefined>): string {
  const entries = Object.entries(params).filter(([, v]) => v);
  return entries.length ? `?${new URLSearchParams(entries as [string, string][]).toString()}` : "";
}

export const useSubjects = () =>
  useQuery({ queryKey: ["subjects"], queryFn: () => apiGet<SubjectSummary[]>("/subjects") });

export const useStats = () => useQuery({ queryKey: ["stats"], queryFn: () => apiGet<Stats>("/stats") });

export const useOrganisations = () =>
  useQuery({ queryKey: ["organisations"], queryFn: () => apiGet<string[]>("/organisations") });

export const useResources = (f: ResourceFilters) =>
  useQuery({
    queryKey: ["resources", f],
    queryFn: () => apiGet<Resource[]>(`/resources${qs({ ...f })}`),
  });

export const useResource = (id: string) =>
  useQuery({ queryKey: ["resource", id], queryFn: () => apiGet<Resource>(`/resources/${id}`) });

export const useLeaderboard = (subject?: string) =>
  useQuery({
    queryKey: ["leaderboard", subject ?? "all"],
    queryFn: () => apiGet<Leaderboard>(`/leaderboard${qs({ subject })}`),
  });

export function useSubjectNames(): Record<string, string> {
  const { data } = useSubjects();
  return Object.fromEntries((data ?? []).map((s) => [s.slug, s.name]));
}

// Every write can move scores, ranks and counts, so refresh the whole catalog cache.
function useInvalidateAll() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries();
}

export function useCreateResource() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (body: ResourceCreate) => apiPost<Resource>("/resources", body),
    onSuccess: invalidate,
  });
}

export function useRateResource() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (id: string) => apiPost<Resource>(`/resources/${id}/rate`),
    onSuccess: invalidate,
  });
}

export function useDeleteResource() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (id: string) => apiDelete<void>(`/resources/${id}`),
    onSuccess: invalidate,
  });
}

export function useImportCandidate() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (c: DiscoveryCandidate) => apiPost<Resource>("/discover/import", c),
    onSuccess: invalidate,
  });
}
