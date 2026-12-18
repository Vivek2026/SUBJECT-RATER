from typing import Literal

from pydantic import BaseModel, Field, field_validator


class CompareRequest(BaseModel):
    resource_ids: list[str] = Field(min_length=2, max_length=3)
    goal: str = Field(default="", max_length=200)
    level: Literal["Beginner", "Intermediate", "Advanced"] = "Beginner"

    @field_validator("resource_ids")
    @classmethod
    def _unique(cls, v: list[str]) -> list[str]:
        if len(set(v)) != len(v):
            raise ValueError("pick different resources")
        return v


class ComparePick(BaseModel):
    resource_id: str
    best_for: str
    strengths: str
    watch_out: str


class CompareResult(BaseModel):
    winner_id: str
    headline: str
    reasoning: str
    picks: list[ComparePick]
    study_plan: str
    goal: str
    level: str
    model: str
