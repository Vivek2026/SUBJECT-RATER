import uuid
from datetime import datetime, timezone
from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator

from lib.subjects import SUBJECTS_BY_SLUG

ResourceType = Literal["course", "video", "book", "notes", "playlist", "interactive"]
ResourceSource = Literal["seed", "user", "ai_discovery"]


def _utc(v: datetime) -> datetime:
    return v.replace(tzinfo=timezone.utc) if v.tzinfo is None else v


class CriterionScore(BaseModel):
    key: str
    label: str
    weight: float
    score: float
    reason: str


class Alternative(BaseModel):
    title: str
    organisation: str
    url: Optional[str] = None
    why: str


class Rating(BaseModel):
    overall: float  # weighted 0-10
    verdict: str
    level: str
    summary: str
    criteria: list[CriterionScore]
    pros: list[str] = []
    cons: list[str] = []
    alternatives: list[Alternative] = []
    model: str
    rated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    @field_validator("rated_at")
    @classmethod
    def _aware(cls, v: datetime) -> datetime:
        return _utc(v)


class ResourceCreate(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    url: str = Field(pattern=r"^https?://\S+$", max_length=500)
    organisation: str = Field(min_length=2, max_length=120)
    subject: str
    type: ResourceType = "course"
    description: str = Field(default="", max_length=1000)

    @field_validator("subject")
    @classmethod
    def _known_subject(cls, v: str) -> str:
        if v not in SUBJECTS_BY_SLUG:
            raise ValueError("unknown subject")
        return v

    @field_validator("title", "organisation", "url")
    @classmethod
    def _strip(cls, v: str) -> str:
        return v.strip()


class Resource(ResourceCreate):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    source: ResourceSource = "user"
    rating: Optional[Rating] = None
    learner_avg: Optional[float] = None  # 1-5 stars, recomputed on every review write
    learner_count: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    @field_validator("created_at")
    @classmethod
    def _aware(cls, v: datetime) -> datetime:
        return _utc(v)


class DiscoverRequest(BaseModel):
    subject: str
    focus: str = Field(default="", max_length=200)
    level: Literal["Beginner", "Intermediate", "Advanced"] = "Beginner"

    @field_validator("subject")
    @classmethod
    def _known_subject(cls, v: str) -> str:
        if v not in SUBJECTS_BY_SLUG:
            raise ValueError("unknown subject")
        return v


class DiscoveryCandidate(ResourceCreate):
    rating: Rating
    already_in_catalog: bool = False


class Subject(BaseModel):
    slug: str
    name: str
    branch: str
    description: str


class SubjectSummary(Subject):
    resource_count: int
    rated_count: int
    avg_score: Optional[float] = None
    top_resource_id: Optional[str] = None
    top_resource_title: Optional[str] = None
    top_organisation: Optional[str] = None


class OrgStanding(BaseModel):
    organisation: str
    avg_score: float
    resource_count: int
    best_resource_id: str
    best_resource_title: str
    strongest_criterion: str


class Leaderboard(BaseModel):
    subject: Optional[Subject] = None
    ranked: list[Resource]
    organisations: list[OrgStanding]


class Stats(BaseModel):
    resources: int
    rated: int
    organisations: int
    subjects: int
    avg_score: Optional[float] = None
