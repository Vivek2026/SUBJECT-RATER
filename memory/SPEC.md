# OmniEval.eng — AI ratings for engineering study resources

Portfolio project (AI engineer): rates study resources from different organisations (NPTEL, MIT OCW, Stanford, Coursera, Khan Academy…) per engineering subject with an AI rubric, explains every score, finds new resources on the web, and ranks them per subject.

## Auth
None — open demo. No accounts.

## Data model (Mongo `resources`)
Resource { id, title, url (unique), organisation, subject (slug), type (course|video|book|notes|playlist|interactive), description, source (seed|user|ai_discovery), rating: Rating|null, created_at }
Rating { overall (weighted 0-10, computed server-side), verdict (Gold Standard|Highly Recommended|Best for Hands-on|Theory Heavy|Needs Supplement), level, summary, criteria[5] {key,label,weight,score 1-10,reason}, pros[], cons[], alternatives[] {title,organisation,url,why}, model, rated_at }
Rubric weights: depth 25, clarity 25, practicality 20, up_to_date 15, accessibility 15.
Subjects are a fixed list in backend/lib/subjects.py (8 slugs: dsa, machine-learning, operating-systems, computer-networks, signals-systems, electric-circuits, thermodynamics, linear-algebra).

## API (/api)
GET /subjects (with counts, avg, top) · GET /stats · GET /organisations
GET /resources?subject&organisation&q&sort=score|recent · GET /resources/{id} (404)
POST /resources (201; 409 duplicate url; 422 bad url/subject) · POST /resources/{id}/rate (AI, ~10s) · DELETE /resources/{id} (204)
GET /leaderboard?subject= → {subject, ranked[], organisations[]}
POST /discover {subject, focus, level} → SSE: {status} … {candidates:[DiscoveryCandidate]} {done} | {error}; uses Claude web_search, 30-90s
POST /discover/import (DiscoveryCandidate) → Resource (201; 409 duplicate)

## AI
lib/ai_rater.py — Emergent Universal Key, anthropic claude-sonnet-5-5, JSON-in-fence output parsed + clamped. One in-flight request at a time.

## Learner reviews (Mongo `reviews`)
Review { id, resource_id, client_id (anonymous per-browser uuid in localStorage 'omnieval-client-id', never returned), name, stars 1-5, comment, created_at, updated_at }
Unique (resource_id, client_id): one review per browser per resource; posting again updates it.
Resource carries learner_avg (1-5 or null) + learner_count, recomputed on each review write.
GET /resources/{id}/reviews?client_id= → Review[] with is_mine (own first) · POST /resources/{id}/reviews {client_id,name,stars,comment} (upsert; 404/422)
Deleting a resource deletes its reviews. No seeded reviews (all shown are real).
UI: detail page "Learner reviews" section (AI vs learner comparison, gap text, star distribution, form, list); learner ★ on resource cards and a Learners column on the leaderboard.

## Side-by-side compare
POST /compare {resource_ids: 2-3 unique, goal (optional), level Beginner|Intermediate|Advanced} → CompareResult {winner_id, headline, reasoning, picks[{resource_id,best_for,strengths,watch_out}], study_plan, goal, level, model}. 422 <2 / >3 / duplicates; 404 unknown id. Not persisted. ~15s AI call (rubric scores + learner avg + up to 5 learner comments per resource in the prompt; resources labelled R1..R3 internally, labels scrubbed from text).
UI: "Compare" toggle on resource cards + detail page → compare tray (localStorage 'omnieval-compare', max 3, fixed bottom-center, hidden on /compare). /compare page (also accepts ?ids=a,b,c): slots with picker, side-by-side table (best per row highlighted gold), goal + level form, AI verdict (winner crown badge, reasoning, per-resource picks, study plan). Verdict cleared when selection changes.

## Seed
`cd /app/backend && python seed.py` — idempotent; inserts 19 starter resources (all 8 subjects) and AI-rates any unrated. `--no-ai` to skip rating.

## Frontend routes
/ (hero + featured eval + top rated + rubric) · /leaderboard?subject= · /subjects · /resources?subject&organisation&q&sort · /resources/:id (radar, reasons, pros/cons, alternatives → Add & rate, re-rate, delete) · /discover?subject= · /compare
Header "Add resource" dialog creates then AI-rates and navigates to detail.
