// Hand-written mirrors of backend/models/resource.py — keep in sync with the Pydantic models.

export type ResourceType = "course" | "video" | "book" | "notes" | "playlist" | "interactive";
export type ResourceSource = "seed" | "user" | "ai_discovery";
export type LearnerLevel = "Beginner" | "Intermediate" | "Advanced";

export interface CriterionScore {
  key: string;
  label: string;
  weight: number;
  score: number;
  reason: string;
}

export interface Alternative {
  title: string;
  organisation: string;
  url: string | null;
  why: string;
}

export interface Rating {
  overall: number;
  verdict: string;
  level: string;
  summary: string;
  criteria: CriterionScore[];
  pros: string[];
  cons: string[];
  alternatives: Alternative[];
  model: string;
  rated_at: string;
}

export interface ResourceCreate {
  title: string;
  url: string;
  organisation: string;
  subject: string;
  type: ResourceType;
  description: string;
}

export interface Resource extends ResourceCreate {
  id: string;
  source: ResourceSource;
  rating: Rating | null;
  learner_avg: number | null;
  learner_count: number;
  created_at: string;
}

export interface ReviewCreate {
  client_id: string;
  name: string;
  stars: number;
  comment: string;
}

export interface Review {
  id: string;
  resource_id: string;
  name: string;
  stars: number;
  comment: string;
  created_at: string;
  updated_at: string;
  is_mine: boolean;
}

export interface DiscoverRequest {
  subject: string;
  focus: string;
  level: LearnerLevel;
}

export interface DiscoveryCandidate extends ResourceCreate {
  rating: Rating;
  already_in_catalog: boolean;
}

export interface DiscoverEvent {
  status?: string;
  chars?: number;
  candidates?: DiscoveryCandidate[];
  done?: boolean;
  error?: string;
}

export interface Subject {
  slug: string;
  name: string;
  branch: string;
  description: string;
}

export interface SubjectSummary extends Subject {
  resource_count: number;
  rated_count: number;
  avg_score: number | null;
  top_resource_id: string | null;
  top_resource_title: string | null;
  top_organisation: string | null;
}

export interface OrgStanding {
  organisation: string;
  avg_score: number;
  resource_count: number;
  best_resource_id: string;
  best_resource_title: string;
  strongest_criterion: string;
}

export interface Leaderboard {
  subject: Subject | null;
  ranked: Resource[];
  organisations: OrgStanding[];
}

export interface Stats {
  resources: number;
  rated: number;
  organisations: number;
  subjects: number;
  avg_score: number | null;
}

// Mirrors backend/models/compare.py
export interface CompareRequest {
  resource_ids: string[];
  goal: string;
  level: LearnerLevel;
}

export interface ComparePick {
  resource_id: string;
  best_for: string;
  strengths: string;
  watch_out: string;
}

export interface CompareResult {
  winner_id: string;
  headline: string;
  reasoning: string;
  picks: ComparePick[];
  study_plan: string;
  goal: string;
  level: string;
  model: string;
}
