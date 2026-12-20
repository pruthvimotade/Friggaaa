# Explaining OpportunityOS in an interview

## A short introduction

“I lose time connecting a hiring post to an application, a recruiter conversation and an assessment deadline. OpportunityOS gives those records a common identity. I review uncertain facts before saving them. The product works locally even if external services are unavailable.”

Walk through one real request. Start with `client/discover.tsx`, then `client/ui.tsx`, `server/app.ts`, `server/jobs.ts` and `server/db.ts`. Return through `shared/domain.ts` to `client/overview.tsx`. In a debugging session compare the browser’s Network response with the job facts, references and application key.

## Explain a score on paper

Suppose the role needs Java, SQL, React and Go. The candidate has the first three. The role and city match, but the mode does not. Experience fits. There is no publication date or pay evidence.

| Component | Calculation | Points displayed |
|---|---|---|
| Skills | 35 × 3/4 rounded to tenths | 26.3 |
| Role | 20 × 1 | 20 |
| Location and mode | 15 × 1/2 | 7.5 |
| Experience | 10 × 1 | 10 |
| Freshness and pay | Evidence absent | Excluded |

The score is round(63.8 / 80 × 100) = **80%**. Coverage is **80%** because 80 of 100 possible points are supported by evidence. A minimum CGPA of 8.5 would still disqualify a candidate at 8.38. The ranking describes fit and the verdict describes mandatory checks.

## Interview questions and answers

1. **Why MERN?** The assessment requires it. React renders interactive forms, Express implements HTTP routes, Node runs imports and MongoDB stores records with different shapes.
2. **Why MongoDB here?** A vacancy from a short post has fewer facts than a board listing. Documents accommodate both and can embed the evidence references usually read with a job.
3. **What is the cost of this design?** References across collections require application-level checks. Multi-document changes can partially succeed and need retry or reconciliation.
4. **Why TypeScript?** Strict checking catches mismatched function calls before launch. Some dynamic form and database records still use loose types, which is an area for improvement.
5. **Why Zod too?** JSON arrives at runtime. Zod checks dates, string lengths, mandatory fields, enums and URLs before a write.
6. **How does a request travel?** React Hook Form collects fields. The api helper sends JSON to /api. Vite proxies it during development. Express calls the handler and Mongoose executes the operation.
7. **What does Mongoose provide?** Schemas define stored properties, models expose reads and updates, and indexes enforce key uniqueness. Connecting also waits for model initialization.
8. **Why use TanStack Query?** It centralizes the dashboard snapshot, refresh, retry and re-fetch after saving. This keeps separate screens consistent.
9. **What happens during extraction?** Regular expressions read labels and common phrases. The parser classifies the post and returns editable rows. No import happens until the user confirms.
10. **How does one post create two jobs?** Numbered titles produce separate rows. They share a post fingerprint but the title participates in identity. Multi-role skills and pay are left for review.
11. **How are duplicate sources kept?** A matching record receives a source reference through MongoDB’s $addToSet. Cleaned URLs discard tracking parameters.
12. **What did live testing change?** The Greenhouse board reused requisition strings for different posting IDs. Preserving separate external IDs changed the observed count from 13 to 19, and replay added zero.
13. **Why avoid fuzzy auto-merges?** Two roles can share the same employer, title and city. The system flags possible matches and supports a reversible manual link.
14. **How do skill aliases work?** Case, whitespace and punctuation are normalized and aliases map to a common term. JS maps to JavaScript. Java remains separate.
15. **What does Needs review mean?** A core requirement or candidate value is missing or cannot be compared reliably. Explicit failures take precedence.
16. **Why normalize by available weight?** A missing salary should not lose points. Showing coverage helps the candidate compare a sparse high score with a well-evidenced one.
17. **What changes after editing Profile?** The dashboard recomputes scores against saved jobs. No employer requests are needed.
18. **How is freshness measured?** An explicit publication date controls the age score. Discovery and last observation have their own timestamps. Missing publication means missing freshness evidence.
19. **How does a scheduled scan start?** The worker checks due sources and upserts a job identified by source and scheduled slot. The next due time advances by the configured interval.
20. **How is work claimed safely?** A conditional findOneAndUpdate selects pending work or an expired lease and increments its attempt number atomically.
21. **What if a worker crashes?** After the lease expires another tick can reclaim it. Already-written opportunities use stable keys, so a replay can refresh them.
22. **Which failures retry?** Temporary unavailability and rate limits get bounded backoff. Blocked, malformed and oversized responses stop. Existing vacancies remain available.
23. **How are unsafe fetches avoided?** Each adapter uses a fixed HTTPS host. Board tokens are validated and search runs require separately authorized credentials, retention rights and budget. Redirects are rejected. A pasted URL stays a link for human review.
24. **How is application history maintained?** A stage update sets current values and pushes a timestamped event in the same document update. Backwards moves or reopening a terminal record require a reason.
25. **Why separate outreach from application stage?** A reply can ask for clarification while the application stays Applied. The user updates these independently.
26. **How do templates avoid fabricated claims?** The generator reads the saved candidate, actual matched skills, employer, title and chosen recipient. The user checks the candidate’s own claims and edits before copying.
27. **How are duplicate drafts handled?** Opportunity, recipient and intent define a key. Generating again returns the existing draft. Saved edits preserve previous versions.
28. **What suppresses follow-ups?** Recent activity, inactive stages, a prior reply, a blocked contact or an existing pending draft can suppress reminders. The company-wide contact rule errs on the side of caution.
29. **How is a 72-hour deadline computed?** Luxon parses the supplied received instant, adds elapsed hours and serializes UTC. 17 December at 13:20 IST is 07:50 UTC. Adding 72 hours gives 20 December at 07:50 UTC.
30. **Why leave Sunday evening blank?** The exact hour is missing. The candidate can select a time or record the event without a task.
31. **How are duplicate messages handled?** Pasted messages use a fingerprint of sender, subject, body and received instant. Gmail messages use account and message ID. A linked task reuses the event key.
32. **How is email content treated?** It is untrusted text. The parser suggests fields without executing instructions, opening links, sending mail or moving the application.
33. **What makes the tests meaningful?** Supertest exercises actual handlers and MongoDB indexes in an isolated database. Chrome verifies user-visible changes survive refresh. A separate real scan checks assumptions that fixtures can miss.
34. **How would you scale it?** Add owner-scoped indexes, server-side pagination, incremental read models and separate worker processes. Measure the query plan and latency before adding caches.
35. **What must change before public deployment?** Add authentication, authorization on every record, TLS, retention controls, backups, monitoring and audited credential handling. Stop serving the entire workspace to one unauthenticated client.

## Debugging discovery

Trace Settings through POST /sources, enqueue, tick, collect, identify and finishSnapshot. For a stale run inspect attempt, state and lease before attributing a health change to it. Compare the last complete checkpoint with recent partial runs. For a missing index request inspect searchBlock, enabled, next, quota and cooldown. Keep keys and raw responses out of logs. The manual link remains available.

## Practice debugging

Try changing Pune to Delhi in the profile and inspect a Pune match before and after. Run the failure simulation followed by the fixture and explain why other jobs stay open. Then run `npm test -- -t T08` and read the expired-lease assertion. Describe exactly which checks use simulations and which use live data.
