import re

from fastapi import APIRouter, HTTPException

from lib.ai_rater import MODEL, RaterError, compare_resources
from lib.db import db
from lib.subjects import SUBJECTS_BY_SLUG
from models.compare import ComparePick, CompareRequest, CompareResult

router = APIRouter()


@router.post("/compare", response_model=CompareResult)
async def compare(body: CompareRequest):
    docs = await db.resources.find({"id": {"$in": body.resource_ids}}, {"_id": 0}).to_list(3)
    by_id = {d["id"]: d for d in docs}
    missing = [i for i in body.resource_ids if i not in by_id]
    if missing:
        raise HTTPException(status_code=404, detail="One of the selected resources no longer exists")
    ordered = [by_id[i] for i in body.resource_ids]

    comments: dict[str, list[str]] = {}
    for d in ordered:
        revs = await db.reviews.find({"resource_id": d["id"], "comment": {"$ne": ""}}, {"_id": 0, "stars": 1, "comment": 1}) \
            .sort("updated_at", -1).to_list(5)
        comments[d["id"]] = [f"{r['stars']}/5: {r['comment']}" for r in revs]

    try:
        data = await compare_resources(
            ordered, {s: v["name"] for s, v in SUBJECTS_BY_SLUG.items()}, comments, body.goal.strip(), body.level)
    except RaterError as exc:
        raise HTTPException(status_code=exc.status, detail=str(exc))

    labels = {f"R{i + 1}": d["id"] for i, d in enumerate(ordered)}
    titles = {f"R{i + 1}": d["title"] for i, d in enumerate(ordered)}

    def clean(v) -> str:  # safety net if the model still leaks the internal R1/R2/R3 labels
        return re.sub(r"\bR([1-3])\b", lambda m: titles.get(m.group(0), m.group(0)), str(v or "")).strip()
    winner_id = labels.get(str(data.get("winner", "")).strip().upper())
    if not winner_id:  # model ignored the label format: fall back to the best AI score
        winner_id = max(ordered, key=lambda d: (d.get("rating") or {}).get("overall", 0))["id"]
    raw_picks = data.get("picks") or {}
    picks = []
    for label, rid in labels.items():
        p = raw_picks.get(label) if isinstance(raw_picks, dict) else None
        p = p if isinstance(p, dict) else {}
        picks.append(ComparePick(
            resource_id=rid,
            best_for=clean(p.get("best_for")),
            strengths=clean(p.get("strengths")),
            watch_out=clean(p.get("watch_out")),
        ))
    return CompareResult(
        winner_id=winner_id,
        headline=clean(data.get("headline")),
        reasoning=clean(data.get("reasoning")),
        picks=picks,
        study_plan=clean(data.get("study_plan")),
        goal=body.goal.strip(), level=body.level, model=MODEL,
    )
