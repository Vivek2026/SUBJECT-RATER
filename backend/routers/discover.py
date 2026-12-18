import json
import logging

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse

from lib.ai_rater import RaterError, build_rating, discover
from lib.db import db
from lib.subjects import SUBJECTS_BY_SLUG
from models.resource import DiscoverRequest, DiscoveryCandidate, Resource

router = APIRouter()
logger = logging.getLogger(__name__)

TYPES = {"course", "video", "book", "notes", "playlist", "interactive"}


def _sse(payload: dict) -> str:
    return f"data: {json.dumps(payload, default=str)}\n\n"


@router.post("/discover")
async def run_discovery(body: DiscoverRequest):
    subject = SUBJECTS_BY_SLUG[body.subject]
    existing = await db.resources.find({"subject": body.subject}, {"_id": 0, "url": 1}).to_list(500)
    existing_urls = {d["url"] for d in existing}

    async def events():
        try:
            async for ev in discover(subject["name"], body.focus.strip(), body.level, sorted(existing_urls)):
                if "items" not in ev:
                    yield _sse(ev)
                    continue
                candidates = []
                for item in ev["items"]:
                    url = str(item.get("url") or "").strip()
                    if not url.startswith("http") or not item.get("title"):
                        continue
                    try:
                        cand = DiscoveryCandidate(
                            title=str(item["title"])[:200],
                            url=url[:500],
                            organisation=str(item.get("organisation") or "Unknown")[:120],
                            subject=body.subject,
                            type=item.get("type") if item.get("type") in TYPES else "course",
                            description=str(item.get("description") or "")[:1000],
                            rating=build_rating(item.get("rating") or {}, with_alternatives=False),
                            already_in_catalog=url in existing_urls,
                        )
                    except Exception:  # skip a malformed candidate, keep the rest
                        logger.warning("skipping malformed discovery candidate")
                        continue
                    candidates.append(cand.model_dump(mode="json"))
                yield _sse({"candidates": candidates})
            yield _sse({"done": True})
        except RaterError as exc:
            yield _sse({"error": str(exc)})
        except Exception:
            logger.exception("discovery failed")
            yield _sse({"error": "Discovery failed. Please try again."})

    return StreamingResponse(events(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


@router.post("/discover/import", response_model=Resource, status_code=201)
async def import_candidate(body: DiscoveryCandidate):
    if await db.resources.find_one({"url": body.url}, {"_id": 1}):
        raise HTTPException(status_code=409, detail="This link is already in the catalog")
    data = body.model_dump(exclude={"already_in_catalog"})
    res = Resource(**data, source="ai_discovery")
    await db.resources.insert_one(res.model_dump())
    return res
