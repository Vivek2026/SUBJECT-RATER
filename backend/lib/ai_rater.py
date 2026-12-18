"""AI rating engine: rubric-based evaluation of study resources + web discovery of new ones."""

import json
import logging
import os
import re
import uuid
from typing import AsyncIterator

from emergentintegrations.llm.chat import LlmChat, StreamDone, TextDelta, ToolCallStart, UserMessage

from models.resource import Alternative, CriterionScore, Rating

logger = logging.getLogger(__name__)

PROVIDER, MODEL = "anthropic", "claude-sonnet-5-5"

CRITERIA = [
    {"key": "depth", "label": "Conceptual depth", "weight": 0.25,
     "hint": "rigour, coverage of core theory, derivations, edge cases"},
    {"key": "clarity", "label": "Teaching clarity", "weight": 0.25,
     "hint": "structure, quality of explanations, visuals, pacing"},
    {"key": "practicality", "label": "Hands-on practice", "weight": 0.20,
     "hint": "assignments, labs, code, problem sets, real-world application"},
    {"key": "up_to_date", "label": "Up to date", "weight": 0.15,
     "hint": "how current the material, tools and notation are today"},
    {"key": "accessibility", "label": "Accessibility", "weight": 0.15,
     "hint": "free vs paid, transcripts, notes, ease of access and format"},
]
VERDICTS = ["Gold Standard", "Highly Recommended", "Best for Hands-on", "Theory Heavy", "Needs Supplement"]
LEVELS = ["Beginner", "Intermediate", "Advanced", "All levels"]

RUBRIC_TEXT = "\n".join(f"- {c['key']} ({int(c['weight'] * 100)}%): {c['hint']}" for c in CRITERIA)

RATING_JSON_SHAPE = (
    '{"criteria": {'
    + ", ".join(f'"{c["key"]}": {{"score": <integer 1-10>, "reason": "<1-2 specific sentences>"}}' for c in CRITERIA)
    + '}, "verdict": "<one of: ' + " | ".join(VERDICTS) + '>", '
    '"level": "<one of: ' + " | ".join(LEVELS) + '>", '
    '"summary": "<2-3 sentences: who should use it and why>", '
    '"pros": ["<short>", "<short>"], "cons": ["<short>", "<short>"]}'
)

SYSTEM_PROMPT = f"""You are an expert engineering educator who benchmarks study resources (courses, lectures, textbooks, playlists) from organisations like NPTEL, MIT OpenCourseWare, Stanford, Coursera, edX and Khan Academy.
You rate each resource strictly and honestly on this rubric, each criterion scored 1-10:
{RUBRIC_TEXT}
Be specific: reasons must mention concrete features of the resource (instructor, structure, assignments, format), not generic praise.
Use the full scale: 9-10 only for genuinely best-in-class, 5 or below for real weaknesses.
Always answer with valid JSON inside a single ```json fenced block and nothing after it."""


class RaterError(Exception):
    def __init__(self, message: str, status: int = 502):
        super().__init__(message)
        self.status = status


def _new_chat(with_search: bool = False) -> LlmChat:
    chat = LlmChat(
        api_key=os.environ["EMERGENT_LLM_KEY"],
        session_id=str(uuid.uuid4()),
        system_message=SYSTEM_PROMPT,
    ).with_model(PROVIDER, MODEL).with_params(max_tokens=8000)
    if with_search:
        chat = chat.with_tools([{"type": "web_search_20250305", "name": "web_search", "max_uses": 5}])
    return chat


def _map_error(exc: Exception) -> RaterError:
    msg = str(exc)
    low = msg.lower()
    if "budget" in low or "402" in low:
        return RaterError("The AI balance is used up. Top up the Universal Key balance in Emergent.", 402)
    if "429" in low or "concurrency" in low or "rate limit" in low:
        return RaterError("The AI is busy with another request. Try again in a moment.", 429)
    logger.exception("AI call failed")
    return RaterError("The AI could not complete the evaluation. Please try again.", 502)


def _extract_json(text: str):
    blocks = re.findall(r"```(?:json)?\s*(.*?)```", text, re.S)
    candidates = list(reversed(blocks)) + [text]
    for chunk in candidates:
        chunk = chunk.strip()
        for opener, closer in (("[", "]"), ("{", "}")):
            start, end = chunk.find(opener), chunk.rfind(closer)
            if start != -1 and end > start:
                try:
                    return json.loads(chunk[start:end + 1])
                except json.JSONDecodeError:
                    continue
    raise RaterError("The AI returned an unreadable evaluation. Please try again.")


def _clamp(v, lo=1.0, hi=10.0) -> float:
    try:
        return max(lo, min(hi, float(v)))
    except (TypeError, ValueError):
        return 5.0


def build_rating(data: dict, with_alternatives: bool = True) -> Rating:
    raw = data.get("criteria") or {}
    if isinstance(raw, list):  # tolerate [{"key":..}] shape
        raw = {c.get("key"): c for c in raw if isinstance(c, dict)}
    criteria = []
    for c in CRITERIA:
        item = raw.get(c["key"]) or {}
        criteria.append(CriterionScore(
            key=c["key"], label=c["label"], weight=c["weight"],
            score=round(_clamp(item.get("score")), 1),
            reason=str(item.get("reason") or "No reason given.").strip(),
        ))
    overall = round(sum(c.score * c.weight for c in criteria), 1)
    verdict = data.get("verdict") if data.get("verdict") in VERDICTS else (
        "Gold Standard" if overall >= 8.8 else "Highly Recommended" if overall >= 7.5 else "Needs Supplement")
    level = data.get("level") if data.get("level") in LEVELS else "All levels"
    alternatives = []
    if with_alternatives:
        for a in (data.get("alternatives") or [])[:3]:
            if isinstance(a, dict) and a.get("title"):
                url = a.get("url")
                alternatives.append(Alternative(
                    title=str(a["title"]), organisation=str(a.get("organisation") or "Unknown"),
                    url=url if isinstance(url, str) and url.startswith("http") else None,
                    why=str(a.get("why") or ""),
                ))
    return Rating(
        overall=overall, verdict=verdict, level=level,
        summary=str(data.get("summary") or "").strip(),
        criteria=criteria,
        pros=[str(p) for p in (data.get("pros") or [])][:4],
        cons=[str(p) for p in (data.get("cons") or [])][:4],
        alternatives=alternatives, model=MODEL,
    )


async def _collect(chat: LlmChat, text: str) -> str:
    parts: list[str] = []
    async for ev in chat.stream_message(UserMessage(text=text)):
        if isinstance(ev, TextDelta):
            parts.append(ev.content)
        elif isinstance(ev, StreamDone):
            break
    return "".join(parts)


async def rate_resource(resource: dict, subject_name: str) -> Rating:
    prompt = f"""Evaluate this study resource for the engineering subject "{subject_name}".
Title: {resource['title']}
Organisation: {resource['organisation']}
Type: {resource.get('type', 'course')}
URL: {resource['url']}
Notes from the person adding it: {resource.get('description') or 'none'}

Also suggest exactly 2 alternative resources from OTHER organisations that would be more usable for some learners, with a reason.
Return JSON exactly in this shape:
{RATING_JSON_SHAPE[:-1]}, "alternatives": [{{"title": "...", "organisation": "...", "url": "<https url or null>", "why": "<when and why it is the better pick>"}}]}}"""
    try:
        text = await _collect(_new_chat(), prompt)
    except Exception as exc:  # network / proxy / budget
        raise _map_error(exc) from exc
    data = _extract_json(text)
    if not isinstance(data, dict):
        raise RaterError("The AI returned an unexpected evaluation format. Please try again.")
    return build_rating(data)


async def compare_resources(resources: list[dict], subject_names: dict[str, str], comments: dict[str, list[str]],
                            goal: str, level: str) -> dict:
    """Ask the model to pick one of 2-3 resources for this learner. Resources are labelled R1..R3 in the prompt."""
    blocks = []
    for i, r in enumerate(resources, 1):
        rating = r.get("rating")
        scores = (", ".join(f"{c['label']} {c['score']:.0f}/10" for c in rating["criteria"])
                  + f"; overall {rating['overall']:.1f}/10; verdict {rating['verdict']}; level {rating['level']}"
                  ) if rating else "not rated yet"
        learner = (f"{r['learner_avg']:.1f}/5 from {r.get('learner_count', 0)} learners"
                   if r.get("learner_avg") is not None else "no learner reviews")
        quotes = "\n    ".join(comments.get(r["id"], [])) or "none"
        blocks.append(f"""R{i}: {r['title']} — {r['organisation']} ({r.get('type', 'course')})
  Subject: {subject_names.get(r['subject'], r['subject'])}
  URL: {r['url']}
  AI rubric: {scores}
  AI summary: {(rating or {}).get('summary', '')}
  Learners: {learner}
  Learner comments:
    {quotes}""")
    prompt = f"""A {level} learner must choose ONE of these resources to study.
Learner goal: {goal or 'build a solid understanding of the subject'}

{chr(10).join(blocks)}

Compare them directly against each other for THIS learner's level and goal (not in general). Weigh the rubric scores,
learner opinions and your own knowledge of the resources. If they cover different subjects, say so and judge fit for the goal.
The R1/R2/R3 labels are ONLY for the "winner" value and the "picks" keys. In every text field refer to resources by a short
name (e.g. "Andrew Ng's specialization", "MIT 18.06"), never as R1, R2 or R3.
Return JSON exactly in this shape:
{{"winner": "<R1 | R2 | R3>", "headline": "<one sentence verdict naming the winner>",
"reasoning": "<3-5 sentences explaining why it beats the others for this learner, with concrete differences>",
"picks": {{"R1": {{"best_for": "<who should pick this one>", "strengths": "<1 sentence>", "watch_out": "<1 sentence>"}}, ...one entry per resource}},
"study_plan": "<2-3 sentences on how to combine them, e.g. start with X then use Y for practice>"}}"""
    try:
        text = await _collect(_new_chat(), prompt)
    except Exception as exc:
        raise _map_error(exc) from exc
    data = _extract_json(text)
    if not isinstance(data, dict):
        raise RaterError("The AI returned an unexpected comparison format. Please try again.")
    return data


async def discover(subject_name: str, focus: str, level: str, exclude_urls: list[str]) -> AsyncIterator[dict]:
    """Yields {'status': ...} progress events, then a final {'items': [...]} with raw candidate dicts."""
    exclude = "\n".join(f"- {u}" for u in exclude_urls[:60]) or "- (none)"
    prompt = f"""Subject: {subject_name}
Focus: {focus or 'the whole subject'}
Learner level: {level}

Use web search to find 4 excellent, real, currently available study resources for this subject from DIFFERENT organisations
(universities, NPTEL, MIT OCW, Stanford, Coursera, edX, Khan Academy, respected YouTube channels, open textbooks...). Prefer free ones.
Only use URLs you actually saw in the search results. Do NOT return any of these URLs, they are already in our catalog:
{exclude}

Then rate each resource on the rubric. Return a JSON array of 4 objects in a ```json block, each shaped:
{{"title": "...", "organisation": "...", "url": "https://...", "type": "<course | video | book | notes | playlist | interactive>",
"description": "<one sentence on what it covers>", "rating": {RATING_JSON_SHAPE}}}"""
    chat = _new_chat(with_search=True)
    parts: list[str] = []
    searches = 0
    yield {"status": "Planning the search"}
    try:
        async for ev in chat.stream_message(UserMessage(text=prompt)):
            if isinstance(ev, ToolCallStart):
                searches += 1
                yield {"status": f"Searching the web (query {searches})"}
            elif isinstance(ev, TextDelta):
                before = len("".join(parts)) // 600
                parts.append(ev.content)
                if len("".join(parts)) // 600 > before:
                    yield {"status": "Writing evaluations", "chars": len("".join(parts))}
            elif isinstance(ev, StreamDone):
                break
    except Exception as exc:
        raise _map_error(exc) from exc
    data = _extract_json("".join(parts))
    if isinstance(data, dict):
        data = data.get("resources") or data.get("items") or [data]
    if not isinstance(data, list):
        raise RaterError("The AI returned an unexpected discovery format. Please try again.")
    yield {"items": [d for d in data if isinstance(d, dict)]}
