import re
from collections import defaultdict
from typing import Literal, Optional

from fastapi import APIRouter, HTTPException, Query, Response

from lib.ai_rater import RaterError, rate_resource
from lib.db import db
from lib.subjects import SUBJECTS, SUBJECTS_BY_SLUG
from models.resource import (
    Leaderboard, OrgStanding, Resource, ResourceCreate, Stats, Subject, SubjectSummary,
)

router = APIRouter()


def _strip(doc: dict) -> dict:
    doc.pop("_id", None)
    return doc


async def _all_resources(query: Optional[dict] = None) -> list[Resource]:
    docs = await db.resources.find(query or {}, {"_id": 0}).to_list(2000)
    return [Resource(**d) for d in docs]


def _score(r: Resource) -> float:
    return r.rating.overall if r.rating else -1.0


@router.get("/subjects", response_model=list[SubjectSummary])
async def list_subjects():
    resources = await _all_resources()
    out = []
    for s in SUBJECTS:
        items = [r for r in resources if r.subject == s["slug"]]
        rated = sorted([r for r in items if r.rating], key=_score, reverse=True)
        top = rated[0] if rated else None
        out.append(SubjectSummary(
            **s, resource_count=len(items), rated_count=len(rated),
            avg_score=round(sum(_score(r) for r in rated) / len(rated), 1) if rated else None,
            top_resource_id=top.id if top else None,
            top_resource_title=top.title if top else None,
            top_organisation=top.organisation if top else None,
        ))
    return out


@router.get("/stats", response_model=Stats)
async def stats():
    resources = await _all_resources()
    rated = [r for r in resources if r.rating]
    return Stats(
        resources=len(resources), rated=len(rated),
        organisations=len({r.organisation.lower() for r in resources}),
        subjects=len(SUBJECTS),
        avg_score=round(sum(_score(r) for r in rated) / len(rated), 1) if rated else None,
    )


@router.get("/resources", response_model=list[Resource])
async def list_resources(
    subject: Optional[str] = None,
    organisation: Optional[str] = None,
    q: Optional[str] = Query(default=None, max_length=100),
    sort: Literal["score", "recent"] = "score",
):
    query: dict = {}
    if subject:
        query["subject"] = subject
    if organisation:
        query["organisation"] = organisation
    if q:
        pattern = re.escape(q.strip())
        query["$or"] = [{"title": {"$regex": pattern, "$options": "i"}},
                        {"organisation": {"$regex": pattern, "$options": "i"}},
                        {"description": {"$regex": pattern, "$options": "i"}}]
    items = await _all_resources(query)
    if sort == "score":
        items.sort(key=_score, reverse=True)
    else:
        items.sort(key=lambda r: r.created_at, reverse=True)
    return items


@router.get("/organisations", response_model=list[str])
async def list_organisations():
    orgs = await db.resources.distinct("organisation")
    return sorted(orgs, key=str.lower)


@router.get("/resources/{resource_id}", response_model=Resource)
async def get_resource(resource_id: str):
    doc = await db.resources.find_one({"id": resource_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Resource not found")
    return Resource(**doc)


@router.post("/resources", response_model=Resource, status_code=201)
async def create_resource(body: ResourceCreate):
    if await db.resources.find_one({"url": body.url}, {"_id": 1}):
        raise HTTPException(status_code=409, detail="This link is already in the catalog")
    res = Resource(**body.model_dump(), source="user")
    await db.resources.insert_one(res.model_dump())
    return res


@router.post("/resources/{resource_id}/rate", response_model=Resource)
async def rate(resource_id: str):
    doc = await db.resources.find_one({"id": resource_id}, {"_id": 0})
    if not doc:
        raise HTTPException(status_code=404, detail="Resource not found")
    try:
        rating = await rate_resource(doc, SUBJECTS_BY_SLUG[doc["subject"]]["name"])
    except RaterError as exc:
        raise HTTPException(status_code=exc.status, detail=str(exc))
    await db.resources.update_one({"id": resource_id}, {"$set": {"rating": rating.model_dump()}})
    doc["rating"] = rating.model_dump()
    return Resource(**doc)


@router.delete("/resources/{resource_id}", status_code=204)
async def delete_resource(resource_id: str):
    result = await db.resources.delete_one({"id": resource_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Resource not found")
    await db.reviews.delete_many({"resource_id": resource_id})  # its reviews go with it
    return Response(status_code=204)


@router.get("/leaderboard", response_model=Leaderboard)
async def leaderboard(subject: Optional[str] = None):
    if subject and subject not in SUBJECTS_BY_SLUG:
        raise HTTPException(status_code=404, detail="Unknown subject")
    query = {"rating": {"$ne": None}}
    if subject:
        query["subject"] = subject
    ranked = sorted(await _all_resources(query), key=_score, reverse=True)

    by_org: dict[str, list[Resource]] = defaultdict(list)
    for r in ranked:
        by_org[r.organisation].append(r)
    standings = []
    for org, items in by_org.items():
        crit_avg: dict[str, list[float]] = defaultdict(list)
        for r in items:
            for c in r.rating.criteria:  # type: ignore[union-attr]
                crit_avg[c.label].append(c.score)
        strongest = max(crit_avg.items(), key=lambda kv: sum(kv[1]) / len(kv[1]))[0]
        standings.append(OrgStanding(
            organisation=org,
            avg_score=round(sum(_score(r) for r in items) / len(items), 2),
            resource_count=len(items),
            best_resource_id=items[0].id, best_resource_title=items[0].title,
            strongest_criterion=strongest,
        ))
    standings.sort(key=lambda s: s.avg_score, reverse=True)
    return Leaderboard(
        subject=Subject(**SUBJECTS_BY_SLUG[subject]) if subject else None,
        ranked=ranked, organisations=standings,
    )
