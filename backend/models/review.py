import uuid
from datetime import datetime, timezone

from pydantic import BaseModel, Field, field_validator


class ReviewCreate(BaseModel):
    client_id: str = Field(min_length=8, max_length=64)  # anonymous per-browser id: one review per browser per resource
    name: str = Field(default="", max_length=60)
    stars: int = Field(ge=1, le=5)
    comment: str = Field(default="", max_length=1000)

    @field_validator("name", "comment")
    @classmethod
    def _strip(cls, v: str) -> str:
        return v.strip()


class Review(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    resource_id: str
    name: str
    stars: int
    comment: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    is_mine: bool = False

    @field_validator("created_at", "updated_at")
    @classmethod
    def _aware(cls, v: datetime) -> datetime:
        return v.replace(tzinfo=timezone.utc) if v.tzinfo is None else v
