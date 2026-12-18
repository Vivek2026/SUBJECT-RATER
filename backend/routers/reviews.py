from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Query

from lib.db import db
from models.review import Review, ReviewCreate

router = APIRouter()


def _to_review(doc: dict, client_id: str | None) -> Review:
    return Review(**{k: v for k, v in doc.items() if k not in ("_id", "client_id")},
                  is_mine=bool(client_id) and doc.get("client_id") == client_id)


async def refresh_learner_stats(resource_id: str) -> None:
    """Recompute the learner average stored on the resource, so lists and rankings need no join."""
    agg = await db.reviews.aggregate([
        {"$match": {"resource_id": resource_id}},
        {"$group": {"_id": None, "avg": {"$avg": "$stars"}, "count": {"$sum": 1}}},
    ]).to_list(1)
    avg = round(agg[0]["avg"], 2) if agg else None
    count = agg[0]["count"] if agg else 0
    await db.resources.update_one({"id": resource_id}, {"$set": {"learner_avg": avg, "learner_count": count}})


@router.get("/resources/{resource_id}/reviews", response_model=list[Review])
async def list_reviews(resource_id: str, client_id: str | None = Query(default=None, max_length=64)):
    docs = await db.reviews.find({"resource_id": resource_id}, {"_id": 0}).sort("updated_at", -1).to_list(500)
    reviews = [_to_review(d, client_id) for d in docs]
    reviews.sort(key=lambda r: not r.is_mine)  # the viewer's own review first
    return reviews


@router.post("/resources/{resource_id}/reviews", response_model=Review)
async def upsert_review(resource_id: str, body: ReviewCreate):
    if not await db.resources.find_one({"id": resource_id}, {"_id": 1}):
        raise HTTPException(status_code=404, detail="Resource not found")
    now = datetime.now(timezone.utc)
    existing = await db.reviews.find_one({"resource_id": resource_id, "client_id": body.client_id}, {"_id": 0})
    if existing:
        update = {"name": body.name, "stars": body.stars, "comment": body.comment, "updated_at": now}
        await db.reviews.update_one({"id": existing["id"]}, {"$set": update})
        doc = {**existing, **update}
    else:
        review = Review(resource_id=resource_id, name=body.name, stars=body.stars, comment=body.comment)
        doc = {**review.model_dump(exclude={"is_mine"}), "client_id": body.client_id}
        await db.reviews.insert_one(dict(doc))
    await refresh_learner_stats(resource_id)
    return _to_review(doc, body.client_id)
